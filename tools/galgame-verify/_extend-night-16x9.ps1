# tools/galgame-verify/_extend-night-16x9.ps1
# 路徑 B 專用：從 backup-old/g43-cg-magic-light.jpg (1536x864) 純向外無縫延展為 exact 16:9 (1824x1026)
# padLeft=288、padTop=120、padBottom=42、padRight=0，零裁切角色與燭光書本。
param(
  [int]$PadLeft = 288,
  [int]$PadTop = 120,
  [int]$PadBottom = 42,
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

$csExtend16x9 = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class Night16x9Extender {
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
    int sw = Math.Max(32, w / div), sh = Math.Max(16, h / div);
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

  public static string Extend16x9(string inPath, string outPath, int padLeft, int padTop, int padBottom, long quality) {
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

      // ── 1. 垂直向上延展 (+padTop) ─────────────────────────────────────────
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

      var topStrip = new Bitmap(w, padTop, PixelFormat.Format32bppArgb);
      var tData = topStrip.LockBits(new Rectangle(0, 0, w, padTop), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      byte[] tb = new byte[tData.Stride * padTop];
      for (int y = 0; y < padTop; y++) {
        double up = (padTop - 1 - y) / (double)padTop;
        for (int x = 0; x < w; x++) {
          int sx = x < (int)(w * 0.36) ? Math.Max(0, Math.Min(w - 1, (int)Math.Round(x - up * 3.0))) : x;
          double shade = 1.0 - (0.36 * Smooth(0.05, 1.0, up));
          int hash = ((x * 73856093) ^ (y * 19349663)) & 7;
          double grain = (hash - 3.5) * 0.45;
          int wo = y * tData.Stride + x * 4;
          tb[wo]     = (byte)Math.Max(0, Math.Min(255, Math.Round(topB[sx] * shade + grain)));
          tb[wo + 1] = (byte)Math.Max(0, Math.Min(255, Math.Round(topG[sx] * shade + grain)));
          tb[wo + 2] = (byte)Math.Max(0, Math.Min(255, Math.Round(topR[sx] * shade + grain)));
          tb[wo + 3] = 255;
        }
      }
      Marshal.Copy(tb, 0, tData.Scan0, tb.Length);
      topStrip.UnlockBits(tData);

      using (var softTop = GentleBlur(topStrip, 3)) {
        var b1 = topStrip.LockBits(new Rectangle(0, 0, w, padTop), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        var b2 = softTop.LockBits(new Rectangle(0, 0, w, padTop), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] a1 = new byte[b1.Stride * padTop], a2 = new byte[b2.Stride * padTop];
        Marshal.Copy(b1.Scan0, a1, 0, a1.Length);
        Marshal.Copy(b2.Scan0, a2, 0, a2.Length);
        for (int y = 0; y < padTop; y++) {
          double up = (padTop - 1 - y) / (double)padTop;
          double blurMix = Smooth(0.0, 0.45, up) * 0.72;
          double distSeam = padTop - 1 - y;
          double seamA = distSeam < 28 ? Math.Pow(1.0 - distSeam / 28.0, 2.0) : 0.0;
          for (int x = 0; x < w; x++) {
            int o = y * b1.Stride + x * 4;
            int o0 = skipTop * st + x * 4;
            bool hitHead = (x >= minX - 10 && x <= maxX + 36) && IsHeadOrRibbon(sb[o0 + 2], sb[o0 + 1], sb[o0]);
            for (int c = 0; c < 3; c++) {
              double v = a1[o + c] * (1.0 - blurMix) + a2[o + c] * blurMix;
              if (seamA > 0 && !hitHead) v = v * (1.0 - seamA) + sb[o0 + c] * seamA;
              a1[o + c] = (byte)Math.Max(0, Math.Min(255, Math.Round(v)));
            }
          }
        }
        Marshal.Copy(a1, 0, b1.Scan0, a1.Length);
        topStrip.UnlockBits(b1); softTop.UnlockBits(b2);
      }

      // ── 2. 垂直向下延展 (+padBottom)：暗木書桌與微暖陰影延續 ─────────────
      var botStrip = new Bitmap(w, padBottom, PixelFormat.Format32bppArgb);
      var btData = botStrip.LockBits(new Rectangle(0, 0, w, padBottom), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      byte[] bb = new byte[btData.Stride * padBottom];
      for (int y = 0; y < padBottom; y++) {
        double dn = y / (double)Math.Max(1, padBottom - 1); // 0(seam) .. 1(bottom)
        double shade = 1.0 - 0.38 * Smooth(0.05, 1.0, dn);
        for (int x = 0; x < w; x++) {
          double cb = 0, cg = 0, cr = 0;
          for (int kk = 0; kk < 6; kk++) {
            int sy = h - 1 - kk;
            int so = sy * st + x * 4;
            cb += sb[so]; cg += sb[so + 1]; cr += sb[so + 2];
          }
          cb /= 6.0; cg /= 6.0; cr /= 6.0;
          int wo = y * btData.Stride + x * 4;
          bb[wo]     = (byte)Math.Max(0, Math.Min(255, Math.Round(cb * shade)));
          bb[wo + 1] = (byte)Math.Max(0, Math.Min(255, Math.Round(cg * shade)));
          bb[wo + 2] = (byte)Math.Max(0, Math.Min(255, Math.Round(cr * shade)));
          bb[wo + 3] = 255;
        }
      }
      Marshal.Copy(bb, 0, btData.Scan0, bb.Length);
      botStrip.UnlockBits(btData);

      using (var softBot = GentleBlur(botStrip, 3)) {
        var b1 = botStrip.LockBits(new Rectangle(0, 0, w, padBottom), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        var b2 = softBot.LockBits(new Rectangle(0, 0, w, padBottom), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] a1 = new byte[b1.Stride * padBottom], a2 = new byte[b2.Stride * padBottom];
        Marshal.Copy(b1.Scan0, a1, 0, a1.Length);
        Marshal.Copy(b2.Scan0, a2, 0, a2.Length);
        for (int y = 0; y < padBottom; y++) {
          double dn = y / (double)Math.Max(1, padBottom - 1);
          double blurMix = Smooth(0.0, 0.45, dn) * 0.78;
          double seamA = y < 12 ? Math.Pow(1.0 - y / 12.0, 2.0) : 0.0;
          int obRow = (h - 1) * st;
          for (int x = 0; x < w; x++) {
            int o = y * b1.Stride + x * 4;
            int o0 = obRow + x * 4;
            for (int c = 0; c < 3; c++) {
              double v = a1[o + c] * (1.0 - blurMix) + a2[o + c] * blurMix;
              if (seamA > 0) v = v * (1.0 - seamA) + sb[o0 + c] * seamA;
              a1[o + c] = (byte)Math.Max(0, Math.Min(255, Math.Round(v)));
            }
          }
        }
        Marshal.Copy(a1, 0, b1.Scan0, a1.Length);
        botStrip.UnlockBits(b1); softBot.UnlockBits(b2);
      }

      // 合成完整垂直畫布 midBmp (w x outH)
      int outH = padTop + h + padBottom;
      var midBmp = new Bitmap(w, outH, PixelFormat.Format32bppArgb);
      using (var gMid = Graphics.FromImage(midBmp)) {
        gMid.InterpolationMode = InterpolationMode.HighQualityBicubic;
        gMid.DrawImage(topStrip, 0, 0, w, padTop);
        gMid.DrawImage(src, new Rectangle(0, padTop, w, h - skipTop), new Rectangle(0, skipTop, w, h - skipTop), GraphicsUnit.Pixel);
        gMid.DrawImage(botStrip, 0, padTop + h, w, padBottom);
      }
      topStrip.Dispose();
      botStrip.Dispose();

      // ── 3. 向左無縫延伸 (+padLeft -> outW x outH = 1824x1026 exact 16:9) ──
      var mData = midBmp.LockBits(new Rectangle(0, 0, w, outH), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      int mst = mData.Stride;
      byte[] mb = new byte[mst * outH];
      Marshal.Copy(mData.Scan0, mb, 0, mb.Length);
      midBmp.UnlockBits(mData);

      var leftStrip = new Bitmap(padLeft, outH, PixelFormat.Format32bppArgb);
      var lData = leftStrip.LockBits(new Rectangle(0, 0, padLeft, outH), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      byte[] lbArr = new byte[lData.Stride * outH];

      // 燭台頂端約在原圖 y≈50%（垂直合成後 y≈padTop+430），上方為藍夜窗框，下方採左緣 x=1..8 水平延伸以防複製燭台
      int candleSafeY0 = padTop + (int)(h * 0.46);
      int candleSafeY1 = padTop + (int)(h * 0.56);

      for (int y = 0; y < outH; y++) {
        // 計算左緣 x=1..8 的水平夾取基準色
        double eb = 0, eg = 0, er = 0;
        for (int kx = 1; kx <= 6; kx++) {
          int so = y * mst + kx * 4;
          eb += mb[so]; eg += mb[so + 1]; er += mb[so + 2];
        }
        eb /= 6.0; eg /= 6.0; er /= 6.0;

        // 上半部窗景帶的水平柔和反射權重（y < candleSafeY0 為 1，漸變至 y > candleSafeY1 為 0）
        double windowZoneW = 1.0 - Smooth(candleSafeY0, candleSafeY1, y);

        for (int x = 0; x < padLeft; x++) {
          double distLeft = (padLeft - 1 - x) / (double)padLeft; // 0(seam) .. 1(far left)
          // 上半部可安全水平鏡像左側高窗 [2..padLeft] 延伸窗櫺，並向左漸暗收束為暗石壁
          int mirrorX = Math.Max(2, Math.Min(w - 1, (padLeft - 1 - x)));
          int mo = y * mst + mirrorX * 4;
          double wb = mb[mo], wg = mb[mo + 1], wr = mb[mo + 2];

          double mixB = wb * windowZoneW + eb * (1.0 - windowZoneW);
          double mixG = wg * windowZoneW + eg * (1.0 - windowZoneW);
          double mixR = wr * windowZoneW + er * (1.0 - windowZoneW);

          // 左外側加入暗夜書庫石柱暗角收束，同時緊鄰接縫 24px 貼合原圖左緣色調
          double edgeHold = 1.0 - Smooth(0.0, 0.14, distLeft);
          double baseB = mixB * (1.0 - edgeHold) + eb * edgeHold;
          double baseG = mixG * (1.0 - edgeHold) + eg * edgeHold;
          double baseR = mixR * (1.0 - edgeHold) + er * edgeHold;

          double leftVig = 1.0 - 0.52 * Smooth(0.08, 1.0, distLeft);
          int hash = ((x * 73856093) ^ (y * 19349663)) & 7;
          double grain = (hash - 3.5) * 0.4;

          int wo = y * lData.Stride + x * 4;
          lbArr[wo]     = (byte)Math.Max(0, Math.Min(255, Math.Round(baseB * leftVig + grain)));
          lbArr[wo + 1] = (byte)Math.Max(0, Math.Min(255, Math.Round(baseG * leftVig + grain)));
          lbArr[wo + 2] = (byte)Math.Max(0, Math.Min(255, Math.Round(baseR * leftVig + grain)));
          lbArr[wo + 3] = 255;
        }
      }
      Marshal.Copy(lbArr, 0, lData.Scan0, lbArr.Length);
      leftStrip.UnlockBits(lData);

      using (var softLeft = GentleBlur(leftStrip, 3)) {
        var b1 = leftStrip.LockBits(new Rectangle(0, 0, padLeft, outH), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        var b2 = softLeft.LockBits(new Rectangle(0, 0, padLeft, outH), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] a1 = new byte[b1.Stride * outH], a2 = new byte[b2.Stride * outH];
        Marshal.Copy(b1.Scan0, a1, 0, a1.Length);
        Marshal.Copy(b2.Scan0, a2, 0, a2.Length);
        for (int y = 0; y < outH; y++) {
          int o0 = y * mst + 4; // 原圖 x=1 列
          for (int x = 0; x < padLeft; x++) {
            double distLeft = (padLeft - 1 - x) / (double)padLeft;
            double blurMix = Smooth(0.0, 0.38, distLeft) * 0.72;
            int seamPx = padLeft - 1 - x;
            double seamA = seamPx < 16 ? Math.Pow(1.0 - seamPx / 16.0, 2.0) : 0.0;
            int o = y * b1.Stride + x * 4;
            for (int c = 0; c < 3; c++) {
              double v = a1[o + c] * (1.0 - blurMix) + a2[o + c] * blurMix;
              if (seamA > 0) v = v * (1.0 - seamA) + mb[o0 + c] * seamA;
              a1[o + c] = (byte)Math.Max(0, Math.Min(255, Math.Round(v)));
            }
          }
        }
        Marshal.Copy(a1, 0, b1.Scan0, a1.Length);
        leftStrip.UnlockBits(b1); softLeft.UnlockBits(b2);
      }

      int outW = padLeft + w;
      var finalBmp = new Bitmap(outW, outH, PixelFormat.Format32bppArgb);
      using (var gFin = Graphics.FromImage(finalBmp)) {
        gFin.InterpolationMode = InterpolationMode.HighQualityBicubic;
        gFin.DrawImage(leftStrip, 0, 0, padLeft, outH);
        gFin.DrawImage(midBmp, padLeft, 0, w, outH);
      }
      leftStrip.Dispose();
      midBmp.Dispose();

      ImageCodecInfo jpg = null;
      foreach (var c in ImageCodecInfo.GetImageEncoders()) {
        if (c.MimeType == "image/jpeg") { jpg = c; break; }
      }
      var ep = new EncoderParameters(1);
      ep.Param[0] = new EncoderParameter(Encoder.Quality, quality);
      finalBmp.Save(outPath, jpg, ep);
      ep.Dispose();
      finalBmp.Dispose();
      src.Dispose();
      return string.Format("{0}x{1} -> {2}x{3} (L+{4}, T+{5}, B+{6})", w, h, outW, outH, padLeft, padTop, padBottom);
    }
  }
}
'@

Add-Type -TypeDefinition $csExtend16x9 -ReferencedAssemblies System.Drawing
$info = [Night16x9Extender]::Extend16x9($bakPath, $outPath, $PadLeft, $PadTop, $PadBottom, [long]$JpegQuality)
Write-Output "EXTEND_NIGHT_16X9_OK: $info"
