# tools/galgame-verify/_extend-night-top.ps1
# 僅對夜間圖 g43-cg-magic-light.jpg 執行「純向上延伸畫布 (+108px -> 1536x972)」補頭頂留白，
# 採用「頂緣直紋向上自然延展＋輕度柔焦＋暗穹頂漸層」，避開垂直鏡像造成書架／窗框反折，
# 並在人物頭頂（橘髮＋黑蝴蝶結）區間以左右純暗夜壁面自然融合，零裁底、零橘影、零硬接縫。
param(
  [int]$PadPx = 108,
  [int]$JpegQuality = 94
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$assetsDir = Join-Path $root 'app\www\assets'
$bakPath = Join-Path $assetsDir 'backup-old\g43-cg-magic-light.jpg'
$outPath = Join-Path $assetsDir 'g43-cg-magic-light.jpg'

if (-not (Test-Path -LiteralPath $bakPath)) {
  throw "找不到夜間原始備份圖: $bakPath"
}

$csExtend = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class NightTopExtender {
  static double Smooth(double e0, double e1, double x) {
    if (Math.Abs(e1 - e0) < 1e-6) return x >= e1 ? 1.0 : 0.0;
    double t = Math.Max(0.0, Math.Min(1.0, (x - e0) / (e1 - e0)));
    return t * t * (3.0 - 2.0 * t);
  }

  static bool IsHeadOrRibbon(int r, int g, int b) {
    bool warmHair = (r >= 80 && (r - b) >= 32 && (r - g) >= 14);
    double luma = 0.299 * r + 0.587 * g + 0.114 * b;
    bool darkRibbon = (luma < 44 && b <= r + 14);
    return warmHair || darkRibbon;
  }

  static Bitmap GentleBlur(Bitmap input, int div) {
    int w = input.Width, h = input.Height;
    int sw = Math.Max(64, w / div), sh = Math.Max(16, h / div);
    var small = new Bitmap(sw, sh, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(small)) {
      g.InterpolationMode = InterpolationMode.HighQualityBilinear;
      g.DrawImage(input, 0, 0, sw, sh);
    }
    var res = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(res)) {
      g.InterpolationMode = InterpolationMode.HighQualityBicubic;
      g.DrawImage(small, 0, 0, w, h);
    }
    small.Dispose();
    return res;
  }

  public static string ExtendTop(string inPath, string outPath, int padPx, long quality) {
    using (var srcRaw = (Bitmap)Image.FromFile(inPath)) {
      int w = srcRaw.Width;
      int h = srcRaw.Height;
      var src = new Bitmap(w, h, PixelFormat.Format32bppArgb);
      using (var gs = Graphics.FromImage(src)) gs.DrawImage(srcRaw, 0, 0, w, h);

      var sData = src.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      int st = sData.Stride;
      byte[] sb = new byte[st * h];
      Marshal.Copy(sData.Scan0, sb, 0, sb.Length);
      src.UnlockBits(sData);

      double l0 = 0, l2 = 0;
      for (int x = 0; x < w; x += 4) {
        int o0 = x * 4, o2 = 2 * st + x * 4;
        l0 += 0.299 * sb[o0 + 2] + 0.587 * sb[o0 + 1] + 0.114 * sb[o0];
        l2 += 0.299 * sb[o2 + 2] + 0.587 * sb[o2 + 1] + 0.114 * sb[o2];
      }
      int skipTop = (l0 > l2 + w * 2) ? 2 : 0;

      // 偵測原圖頂部 0..36px 內人物髮絲與右側髮飾區間
      int minX = w, maxX = -1;
      for (int y = skipTop; y < Math.Min(h, 36 + skipTop); y++) {
        for (int x = (int)(w * 0.40); x <= (int)(w * 0.72); x++) {
          int o = y * st + x * 4;
          if (sb[o + 2] >= 84 && (sb[o + 2] - sb[o]) >= 34 && (sb[o + 2] - sb[o + 1]) >= 14) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
      }
      if (maxX <= minX) { minX = (int)(w * 0.44); maxX = (int)(w * 0.65); }
      int hairX0 = Math.Max((int)(w * 0.36), minX - 24);
      int hairX1 = Math.Min((int)(w * 0.74), maxX + 42);

      // 預先取原圖最頂端安全多列 (skipTop .. skipTop+18) 平均，避免反折斜線或倒影
      double[] topB = new double[w], topG = new double[w], topR = new double[w];
      int topSpan = 16;
      for (int x = 0; x < w; x++) {
        double b = 0, g = 0, r = 0;
        for (int yy = 0; yy < topSpan; yy++) {
          int sy = skipTop + yy;
          int o = sy * st + x * 4;
          double wt = 1.0 - yy / (double)topSpan * 0.5;
          b += sb[o] * wt; g += sb[o + 1] * wt; r += sb[o + 2] * wt;
        }
        double norm = topSpan * 0.75;
        topB[x] = b / norm; topG[x] = g / norm; topR[x] = r / norm;
      }

      // 人物頂部水平區間改採左右純暗背景平滑插值，完全抹除頭頂像素
      int l0x = Math.Max(0, hairX0 - 44), l1x = Math.Max(l0x + 1, hairX0 - 8);
      int r0x = Math.Min(w - 1, hairX1 + 8), r1x = Math.Min(w, hairX1 + 44);
      double lb = 0, lg = 0, lr = 0; int ln = 0;
      for (int x = l0x; x < l1x; x++) { lb += topB[x]; lg += topG[x]; lr += topR[x]; ln++; }
      double rb = 0, rg = 0, rr = 0; int rn = 0;
      for (int x = r0x; x < r1x; x++) { rb += topB[x]; rg += topG[x]; rr += topR[x]; rn++; }
      lb /= Math.Max(1, ln); lg /= Math.Max(1, ln); lr /= Math.Max(1, ln);
      rb /= Math.Max(1, rn); rg /= Math.Max(1, rn); rr /= Math.Max(1, rn);

      for (int x = hairX0 - 28; x <= hairX1 + 28; x++) {
        if (x < 0 || x >= w) continue;
        double s = Smooth(hairX0, hairX1, x);
        double ib = lb * (1.0 - s) + rb * s;
        double ig = lg * (1.0 - s) + rg * s;
        double ir = lr * (1.0 - s) + rr * s;
        double wBlend = 1.0;
        if (x < hairX0) wBlend = Smooth(hairX0 - 28, hairX0, x);
        else if (x > hairX1) wBlend = 1.0 - Smooth(hairX1, hairX1 + 28, x);
        topB[x] = topB[x] * (1.0 - wBlend) + ib * wBlend;
        topG[x] = topG[x] * (1.0 - wBlend) + ig * wBlend;
        topR[x] = topR[x] * (1.0 - wBlend) + ir * wBlend;
      }

      // 建立自然暗夜穹頂延伸帶：極輕微向上外推 + 微景深柔和化 + 頂部暗角過渡
      var strip = new Bitmap(w, padPx, PixelFormat.Format32bppArgb);
      var stData = strip.LockBits(new Rectangle(0, 0, w, padPx), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      byte[] tb = new byte[stData.Stride * padPx];
      for (int y = 0; y < padPx; y++) {
        double up = (padPx - 1 - y) / (double)padPx; // 0(seam) .. 1(top)
        // 右側書架處越往上稍微暗成夜庫陰影；左側高窗維持微透夜藍
        for (int x = 0; x < w; x++) {
          int sx = x;
          // 極微幅向上收束透視（<= 6px），讓高窗框自然往頂部延伸而不突兀
          if (x < (int)(w * 0.36)) sx = Math.Max(0, Math.Min(w - 1, (int)Math.Round(x - up * 3.0)));
          double shade = 1.0 - (0.34 * Smooth(0.05, 1.0, up));
          // 加入微量固定雜訊感消弭純色條帶
          int hash = ((x * 73856093) ^ (y * 19349663)) & 7;
          double grain = (hash - 3.5) * 0.45;
          int wo = y * stData.Stride + x * 4;
          tb[wo]     = (byte)Math.Max(0, Math.Min(255, Math.Round(topB[sx] * shade + grain)));
          tb[wo + 1] = (byte)Math.Max(0, Math.Min(255, Math.Round(topG[sx] * shade + grain)));
          tb[wo + 2] = (byte)Math.Max(0, Math.Min(255, Math.Round(topR[sx] * shade + grain)));
          tb[wo + 3] = 255;
        }
      }
      Marshal.Copy(tb, 0, stData.Scan0, tb.Length);
      strip.UnlockBits(stData);

      // 輕度柔和（div=3）維持窗框結構同時去除條帶感，再讓靠近接縫處 36px 逐步回復 1:1 銳度
      using (var softStrip = GentleBlur(strip, 3)) {
        var b1 = strip.LockBits(new Rectangle(0, 0, w, padPx), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        var b2 = softStrip.LockBits(new Rectangle(0, 0, w, padPx), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] a1 = new byte[b1.Stride * padPx], a2 = new byte[b2.Stride * padPx];
        Marshal.Copy(b1.Scan0, a1, 0, a1.Length);
        Marshal.Copy(b2.Scan0, a2, 0, a2.Length);

        for (int y = 0; y < padPx; y++) {
          double up = (padPx - 1 - y) / (double)padPx;
          double blurMix = Smooth(0.0, 0.45, up) * 0.72;
          double distSeam = padPx - 1 - y;
          double seamA = distSeam < 28 ? Math.Pow(1.0 - distSeam / 28.0, 2.0) : 0.0;
          for (int x = 0; x < w; x++) {
            int o = y * b1.Stride + x * 4;
            int o0 = skipTop * st + x * 4;
            bool hitHead = (x >= minX - 10 && x <= maxX + 36) && IsHeadOrRibbon(sb[o0 + 2], sb[o0 + 1], sb[o0]);
            for (int c = 0; c < 3; c++) {
              double v = a1[o + c] * (1.0 - blurMix) + a2[o + c] * blurMix;
              if (seamA > 0 && !hitHead) {
                v = v * (1.0 - seamA) + sb[o0 + c] * seamA;
              }
              a1[o + c] = (byte)Math.Max(0, Math.Min(255, Math.Round(v)));
            }
          }
        }
        Marshal.Copy(a1, 0, b1.Scan0, a1.Length);
        strip.UnlockBits(b1); softStrip.UnlockBits(b2);
      }

      int outH = h + padPx;
      var outBmp = new Bitmap(w, outH, PixelFormat.Format32bppArgb);
      using (var gOut = Graphics.FromImage(outBmp)) {
        gOut.InterpolationMode = InterpolationMode.HighQualityBicubic;
        gOut.DrawImage(strip, 0, 0, w, padPx);
        gOut.DrawImage(src, new Rectangle(0, padPx, w, h - skipTop), new Rectangle(0, skipTop, w, h - skipTop), GraphicsUnit.Pixel);
      }

      // 接縫微順化（僅非髮飾區域）
      var oData = outBmp.LockBits(new Rectangle(0, 0, w, outH), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
      byte[] ob = new byte[oData.Stride * outH];
      Marshal.Copy(oData.Scan0, ob, 0, ob.Length);
      int ost = oData.Stride;
      for (int x = 0; x < w; x++) {
        int chk = padPx * ost + x * 4;
        bool nearHead = (x >= minX - 12 && x <= maxX + 38) && IsHeadOrRibbon(ob[chk + 2], ob[chk + 1], ob[chk]);
        if (nearHead) continue;
        int u1 = (padPx - 2) * ost + x * 4;
        int m1 = (padPx - 1) * ost + x * 4;
        int m2 = padPx * ost + x * 4;
        int d1 = (padPx + 1) * ost + x * 4;
        for (int c = 0; c < 3; c++) {
          double v1 = ob[u1 + c] * 0.25 + ob[m1 + c] * 0.5 + ob[m2 + c] * 0.25;
          double v2 = ob[m1 + c] * 0.25 + ob[m2 + c] * 0.5 + ob[d1 + c] * 0.25;
          ob[m1 + c] = (byte)Math.Round(v1);
          ob[m2 + c] = (byte)Math.Round(v2);
        }
      }
      Marshal.Copy(ob, 0, oData.Scan0, ob.Length);
      outBmp.UnlockBits(oData);

      ImageCodecInfo jpg = null;
      foreach (var c in ImageCodecInfo.GetImageEncoders()) {
        if (c.MimeType == "image/jpeg") { jpg = c; break; }
      }
      var ep = new EncoderParameters(1);
      ep.Param[0] = new EncoderParameter(Encoder.Quality, quality);
      outBmp.Save(outPath, jpg, ep);
      ep.Dispose();
      outBmp.Dispose();
      strip.Dispose();
      src.Dispose();
      return string.Format("{0}x{1} -> {2}x{3} pad={4} hair=[{5}..{6}]", w, h, w, outH, padPx, hairX0, hairX1);
    }
  }
}
'@

Add-Type -TypeDefinition $csExtend -ReferencedAssemblies System.Drawing
$info = [NightTopExtender]::ExtendTop($bakPath, $outPath, $PadPx, [long]$JpegQuality)
Write-Output "EXTEND_NIGHT_V2_OK: $info"
