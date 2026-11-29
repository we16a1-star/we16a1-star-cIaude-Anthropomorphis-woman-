# tools/galgame-verify/_align-art.ps1
# 無接縫構圖對齊：無雙影、無對折硬線、底部採淺景深漸變自然延伸（無硬截斷實心色塊）
Add-Type -AssemblyName System.Drawing

$root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$assetsDir = Join-Path $root 'app\www\assets'
$backupDir = Join-Path $assetsDir 'backup-old\pre-galgame-20261123'

$csCleanAlign = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class GalgameCleanArt2 {
  static double Smooth(double e0, double e1, double x) {
    double t = Math.Max(0.0, Math.Min(1.0, (x - e0) / (e1 - e0)));
    return t * t * (3.0 - 2.0 * t);
  }

  static void SaveJpg(Bitmap bmp, string outPath) {
    ImageCodecInfo jpg = null;
    foreach (var c in ImageCodecInfo.GetImageEncoders()) {
      if (c.FormatID == ImageFormat.Jpeg.Guid) { jpg = c; break; }
    }
    if (jpg != null) {
      var ep = new EncoderParameters(1);
      ep.Param[0] = new EncoderParameter(Encoder.Quality, 93L);
      bmp.Save(outPath, jpg, ep);
    } else {
      bmp.Save(outPath, ImageFormat.Jpeg);
    }
  }

  static Bitmap BoxBlur(Bitmap input, int rad) {
    int w = input.Width, h = input.Height;
    int sw = Math.Max(64, w / 2), sh = Math.Max(64, h / 2);
    var small = new Bitmap(sw, sh, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(small)) {
      g.InterpolationMode = InterpolationMode.HighQualityBilinear;
      g.DrawImage(input, 0, 0, sw, sh);
    }
    int r2 = Math.Max(1, rad / 2);
    var rectS = new Rectangle(0, 0, sw, sh);
    var tmp = new Bitmap(sw, sh, PixelFormat.Format32bppArgb);
    var d1 = small.LockBits(rectS, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    var d2 = tmp.LockBits(rectS, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
    int st = d1.Stride;
    byte[] src = new byte[st * sh], mid = new byte[st * sh], dst = new byte[st * sh];
    Marshal.Copy(d1.Scan0, src, 0, src.Length);
    for (int y = 0; y < sh; y++) {
      int row = y * st;
      for (int x = 0; x < sw; x++) {
        int sR = 0, sG = 0, sB = 0, c = 0;
        for (int kx = Math.Max(0, x - r2); kx <= Math.Min(sw - 1, x + r2); kx++) {
          int o = row + kx * 4; sB += src[o]; sG += src[o + 1]; sR += src[o + 2]; c++;
        }
        int wo = row + x * 4;
        mid[wo] = (byte)(sB / c); mid[wo + 1] = (byte)(sG / c); mid[wo + 2] = (byte)(sR / c); mid[wo + 3] = 255;
      }
    }
    for (int y = 0; y < sh; y++) {
      int row = y * st;
      for (int x = 0; x < sw; x++) {
        int sR = 0, sG = 0, sB = 0, c = 0;
        for (int ky = Math.Max(0, y - r2); ky <= Math.Min(sh - 1, y + r2); ky++) {
          int o = ky * st + x * 4; sB += mid[o]; sG += mid[o + 1]; sR += mid[o + 2]; c++;
        }
        int wo = row + x * 4;
        dst[wo] = (byte)(sB / c); dst[wo + 1] = (byte)(sG / c); dst[wo + 2] = (byte)(sR / c); dst[wo + 3] = 255;
      }
    }
    Marshal.Copy(dst, 0, d2.Scan0, dst.Length);
    small.UnlockBits(d1); tmp.UnlockBits(d2); small.Dispose();
    var res = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(res)) {
      g.InterpolationMode = InterpolationMode.HighQualityBicubic;
      g.DrawImage(tmp, 0, 0, w, h);
    }
    tmp.Dispose();
    return res;
  }

  // 1. 夜間無魔法版（絕無重複蠟燭、絕無頭頂橘暈）
  public static void AlignNight(string bakPath, string outPath) {
    using (var srcRaw = (Bitmap)Image.FromFile(bakPath)) {
      int w = srcRaw.Width, h = srcRaw.Height;
      var src = new Bitmap(w, h, PixelFormat.Format32bppArgb);
      using (var gs = Graphics.FromImage(src)) gs.DrawImage(srcRaw, 0, 0, w, h);

      double scale = 0.89;
      double dx = w * 0.125;
      double dy = h * 0.116;
      double dw = w * scale;
      double dh = h * scale;

      var rect = new Rectangle(0, 0, w, h);
      var dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
      using (var gd = Graphics.FromImage(dst)) {
        gd.InterpolationMode = InterpolationMode.HighQualityBicubic;
        gd.PixelOffsetMode = PixelOffsetMode.HighQuality;
        gd.Clear(Color.FromArgb(255, 8, 11, 18));
        gd.DrawImage(src, new RectangleF((float)dx, (float)dy, (float)dw, (float)dh), new RectangleF(0, 0, w, h), GraphicsUnit.Pixel);
      }

      var dSrc = src.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      byte[] sb = new byte[dSrc.Stride * h];
      Marshal.Copy(dSrc.Scan0, sb, 0, sb.Length);
      int st = dSrc.Stride;

      var dDst = dst.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
      byte[] db = new byte[dDst.Stride * h];
      Marshal.Copy(dDst.Scan0, db, 0, db.Length);

      // 安全純左側暗牆與藍窗柱樣本 (避開蠟燭，原圖 x = 2..34)
      int safeLeftW = 32;
      double protX1 = dx + dw * 0.36;
      double protX2 = dx + dw * 0.68;

      for (int y = 0; y < h; y++) {
        int iy = Math.Max(0, Math.Min(h - 1, (int)Math.Round((y - dy) / scale)));
        for (int x = 0; x < w; x++) {
          int doff = y * st + x * 4;
          bool inLeftExt = x < dx + 28;
          bool inTopExt = y < dy + 24;
          if (!inLeftExt && !inTopExt) continue;

          double extB = 0, extG = 0, extR = 0;
          if (y >= dy) {
            double dist = Math.Max(0, dx - x) / scale;
            int sx = (int)(dist % (safeLeftW * 2));
            if (sx >= safeLeftW) sx = safeLeftW * 2 - 1 - sx;
            sx = Math.Max(0, Math.Min(safeLeftW - 1, sx));
            int soff = iy * st + sx * 4;
            double darken = 1.0 - 0.36 * Smooth(0, dx, dx - x);
            extB = sb[soff] * darken;
            extG = sb[soff + 1] * darken;
            extR = sb[soff + 2] * darken;
          } else {
            int sampleY = Math.Max(2, Math.Min(h - 1, (int)Math.Round((dy - y) / scale) + 2));
            int sxMain;
            if (x < dx) {
              double dist = (dx - x) / scale;
              int s = (int)(dist % (safeLeftW * 2));
              if (s >= safeLeftW) s = safeLeftW * 2 - 1 - s;
              sxMain = Math.Max(0, Math.Min(safeLeftW - 1, s));
            } else {
              sxMain = Math.Max(0, Math.Min(w - 1, (int)Math.Round((x - dx) / scale)));
            }

            if (x >= protX1 && x <= protX2) {
              int sxL = Math.Max(0, Math.Min(w - 1, (int)Math.Round((protX1 - dx) / scale)));
              int sxR = Math.Max(0, Math.Min(w - 1, (int)Math.Round((protX2 - dx) / scale)));
              double t = Smooth(protX1, protX2, x);
              int oL = sampleY * st + sxL * 4;
              int oR = sampleY * st + sxR * 4;
              extB = sb[oL] * (1.0 - t) + sb[oR] * t;
              extG = sb[oL + 1] * (1.0 - t) + sb[oR + 1] * t;
              extR = sb[oL + 2] * (1.0 - t) + sb[oR + 2] * t;
            } else {
              int soff = sampleY * st + sxMain * 4;
              extB = sb[soff]; extG = sb[soff + 1]; extR = sb[soff + 2];
            }
            double topShade = 1.0 - 0.24 * Smooth(dy, 0, y);
            extB *= topShade; extG *= topShade; extR *= topShade;
          }

          double wx = x < dx + 28 ? Smooth(dx - 2, dx + 28, x) : 1.0;
          double wy = y < dy + 24 ? Smooth(dy - 2, dy + 24, y) : 1.0;
          if (y < dy) { wx = 1.0; wy = 0.0; }
          else if (x >= protX1 && x <= protX2 && y < dy + 20) { wy = Smooth(dy, dy + 16, y); }
          double wMain = wx * wy;
          db[doff]     = (byte)Math.Max(0, Math.Min(255, Math.Round(extB * (1.0 - wMain) + db[doff]     * wMain)));
          db[doff + 1] = (byte)Math.Max(0, Math.Min(255, Math.Round(extG * (1.0 - wMain) + db[doff + 1] * wMain)));
          db[doff + 2] = (byte)Math.Max(0, Math.Min(255, Math.Round(extR * (1.0 - wMain) + db[doff + 2] * wMain)));
          db[doff + 3] = 255;
        }
      }
      Marshal.Copy(db, 0, dDst.Scan0, db.Length);
      src.UnlockBits(dSrc);
      dst.UnlockBits(dDst);
      src.Dispose();

      // 對夜間延伸外緣套一層輕度景深霧感，確保絕無切線感
      using (var blur = BoxBlur(dst, 18)) {
        var dD2 = dst.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        var dB2 = blur.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] fb = new byte[dD2.Stride * h], bb = new byte[dB2.Stride * h];
        Marshal.Copy(dD2.Scan0, fb, 0, fb.Length);
        Marshal.Copy(dB2.Scan0, bb, 0, bb.Length);
        for (int y = 0; y < h; y++) {
          for (int x = 0; x < w; x++) {
            double sharpX = x < dx + 24 ? Smooth(dx - 8, dx + 24, x) : 1.0;
            double sharpY = y < dy + 18 ? Smooth(dy - 8, dy + 18, y) : 1.0;
            double sw = sharpX * sharpY;
            if (sw >= 0.999) continue;
            int off = y * dD2.Stride + x * 4;
            for (int c = 0; c < 3; c++) {
              fb[off + c] = (byte)Math.Round(bb[off + c] * (1.0 - sw) + fb[off + c] * sw);
            }
          }
        }
        Marshal.Copy(fb, 0, dD2.Scan0, fb.Length);
        dst.UnlockBits(dD2); blur.UnlockBits(dB2);
      }

      SaveJpg(dst, outPath);
      dst.Dispose();
    }
  }

  // 2. 傍晚閱讀版：僅做小幅安全右移＋輕微縮放 (scale=0.945, dx=0.118, dy=-0.022)
  //    左側採原圖最邊緣柱牆 (0%..1.6% 避開渾天儀！) 做柔和暗暖牆柱擴展，底部僅缺 7.7% 採用垂直柔焦景深漸暗自然接續
  public static void AlignEveningReading(string bakPath, string outPath) {
    using (var srcRaw = (Bitmap)Image.FromFile(bakPath)) {
      int w = srcRaw.Width, h = srcRaw.Height;
      var src = new Bitmap(w, h, PixelFormat.Format32bppArgb);
      using (var gs = Graphics.FromImage(src)) gs.DrawImage(srcRaw, 0, 0, w, h);

      double scale = 0.945;
      double dx = w * 0.118;
      double dy = h * -0.014;
      double dw = w * scale;
      double dh = h * scale;
      double by = dy + dh; // ~0.931*h -> 下方約 59px

      var dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
      using (var gd = Graphics.FromImage(dst)) {
        gd.InterpolationMode = InterpolationMode.HighQualityBicubic;
        gd.PixelOffsetMode = PixelOffsetMode.HighQuality;
        gd.Clear(Color.FromArgb(255, 24, 16, 11));
        gd.DrawImage(src, new RectangleF((float)dx, (float)dy, (float)dw, (float)dh), new RectangleF(0, 0, w, h), GraphicsUnit.Pixel);
      }

      var rect = new Rectangle(0, 0, w, h);
      var dSrc = src.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      var dDst = dst.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
      int st = dSrc.Stride;
      byte[] sb = new byte[st * h], db = new byte[st * h];
      Marshal.Copy(dSrc.Scan0, sb, 0, sb.Length);
      Marshal.Copy(dDst.Scan0, db, 0, db.Length);

      // 安全純左邊牆柱 (0..22px，絕不掃到渾天儀球體！)
      int safeW = 22;
      for (int y = 0; y < h; y++) {
        int iy = Math.Max(0, Math.Min(h - 1, (int)Math.Round((y - dy) / scale)));
        int botSampleY = Math.Min(h - 1, iy);
        for (int x = 0; x < w; x++) {
          int off = y * st + x * 4;
          if (x < dx) {
            // 對折從 dx 左緣最安全 22px 平滑延伸並逐漸柔和壓暗，不會有任何重影渾天儀！
            double dist = (dx - x) / scale;
            int sx = (int)(dist % (safeW * 2));
            if (sx >= safeW) sx = safeW * 2 - 1 - sx;
            sx = Math.Max(0, Math.Min(safeW - 1, sx));
            int soff = botSampleY * st + sx * 4;
            double shade = 1.0 - 0.35 * Smooth(0, dx, dx - x);
            db[off]     = (byte)Math.Round(sb[soff]     * shade);
            db[off + 1] = (byte)Math.Round(sb[soff + 1] * shade);
            db[off + 2] = (byte)Math.Round(sb[soff + 2] * shade);
            db[off + 3] = 255;
          }
        }
      }

      // 底部 <7.7% 垂直取最底列往下漸進延伸＋順滑壓暗
      int lastValidRow = Math.Min(h - 2, (int)Math.Floor(by) - 2);
      for (int y = lastValidRow; y < h; y++) {
        double dt = Smooth(lastValidRow - 12, h, y);
        for (int x = 0; x < w; x++) {
          int sampleY = Math.Max(0, lastValidRow - ((y - lastValidRow) / 3));
          int soff = sampleY * st + x * 4;
          int off = y * st + x * 4;
          double dark = 1.0 - 0.55 * dt;
          for (int c = 0; c < 3; c++) {
            double v = db[off + c] * (1.0 - dt) + (db[soff + c] * dark) * dt;
            db[off + c] = (byte)Math.Max(0, Math.Min(255, Math.Round(v)));
          }
          db[off + 3] = 255;
        }
      }

      Marshal.Copy(db, 0, dDst.Scan0, db.Length);
      src.UnlockBits(dSrc); dst.UnlockBits(dDst); src.Dispose();

      // 左側延伸帶＋底部延伸帶做高柔順大景深模糊過渡
      using (var blur = BoxBlur(dst, 26)) {
        var dD2 = dst.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        var dB2 = blur.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] fb = new byte[dD2.Stride * h], bb = new byte[dB2.Stride * h];
        Marshal.Copy(dD2.Scan0, fb, 0, fb.Length); Marshal.Copy(dB2.Scan0, bb, 0, bb.Length);
        for (int y = 0; y < h; y++) {
          double wy = y > (by - 40) ? Smooth(by + 4, by - 44, y) : 1.0;
          for (int x = 0; x < w; x++) {
            double wx = x < dx + 38 ? Smooth(dx - 8, dx + 38, x) : 1.0;
            double sw = wx * wy;
            if (sw >= 0.999) continue;
            int off = y * dD2.Stride + x * 4;
            for (int c = 0; c < 3; c++) fb[off + c] = (byte)Math.Round(bb[off + c] * (1.0 - sw) + fb[off + c] * sw);
          }
        }
        Marshal.Copy(fb, 0, dD2.Scan0, fb.Length);
        dst.UnlockBits(dD2); blur.UnlockBits(dB2);
      }

      SaveJpg(dst, outPath);
      dst.Dispose();
    }
  }

  // 3. 晨光版 (scale=0.78, dx=0.252, dy=-0.002)：
  //    - dx + scale = 1.032 >= 1.0，右側書櫃完整鋪滿邊界（絕無右側黑條）
  //    - 左側採乾淨左窗格 (x=18..148) 柔和接續並依距離漸增景深柔焦，保留斜射晨光窗框質感
  //    - 底部僅 bottom 22% (y=0.778 往下，主要位於對話框背後) 採淺景深漸暗自然延伸
  public static void AlignSoftMorning(string bakPath, string outPath) {
    using (var srcRaw = (Bitmap)Image.FromFile(bakPath)) {
      int w = srcRaw.Width, h = srcRaw.Height;
      var src = new Bitmap(w, h, PixelFormat.Format32bppArgb);
      using (var gs = Graphics.FromImage(src)) gs.DrawImage(srcRaw, 0, 0, w, h);

      double scale = 0.73;
      double dx = w * 0.275;
      double dy = h * 0.002;
      double dw = w * scale;
      double dh = h * scale;
      double by = dy + dh; // ~0.732*h -> dx + scale = 1.005 無右側黑邊，底部剛好銜接對話框上緣

      var dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
      using (var gd = Graphics.FromImage(dst)) {
        gd.InterpolationMode = InterpolationMode.HighQualityBicubic;
        gd.PixelOffsetMode = PixelOffsetMode.HighQuality;
        gd.Clear(Color.FromArgb(255, 36, 23, 15));
        gd.DrawImage(src, new RectangleF((float)dx, (float)dy, (float)dw, (float)dh), new RectangleF(0, 0, w, h), GraphicsUnit.Pixel);
      }

      var rect = new Rectangle(0, 0, w, h);
      var dSrc = src.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
      var dDst = dst.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
      int st = dSrc.Stride;
      byte[] sb = new byte[st * h], db = new byte[st * h];
      Marshal.Copy(dSrc.Scan0, sb, 0, sb.Length);
      Marshal.Copy(dDst.Scan0, db, 0, db.Length);

      // 安全純淨晨光窗格條帶：原圖 x = 18 .. 148px (避開最左暗框邊與後面人物橘髮)，底部避開左下書角
      int sxMin = 18, sxMax = 148, span = sxMax - sxMin;
      int iyMaxLeft = (int)(h * 0.87);
      for (int y = 0; y < h; y++) {
        int iy = Math.Max(0, Math.Min(iyMaxLeft, (int)Math.Round((y - dy) / scale)));
        for (int x = 0; x < (int)Math.Ceiling(dx) + 2; x++) {
          double dist = Math.Max(0, dx - x) / scale;
          int idx = (int)(dist % (span * 2));
          if (idx >= span) idx = span * 2 - 1 - idx;
          int sx = sxMin + Math.Max(0, Math.Min(span - 1, idx));
          int soff = iy * st + sx * 4;
          int doff = y * st + x * 4;
          double leftVignette = 1.0 - 0.14 * Smooth(dx * 0.45, 0, x);
          db[doff]     = (byte)Math.Round(sb[soff]     * leftVignette);
          db[doff + 1] = (byte)Math.Round(sb[soff + 1] * leftVignette);
          db[doff + 2] = (byte)Math.Round(sb[soff + 2] * leftVignette);
          db[doff + 3] = 255;
        }
      }

      // 底部：從 by - 3 往下自然延伸＋柔和壓暗，配合下方對話框區融為一體
      int rowAnchor = Math.Min(h - 2, (int)Math.Floor(by) - 3);
      for (int y = rowAnchor; y < h; y++) {
        double distFromBottom = (y - rowAnchor) / (double)(h - rowAnchor);
        double shade = 1.0 - 0.55 * Smooth(0.0, 1.0, distFromBottom);
        for (int x = 0; x < w; x++) {
          int backY = Math.Max(0, rowAnchor - (int)Math.Round((y - rowAnchor) * 0.25));
          int soff = backY * st + x * 4;
          int off = y * st + x * 4;
          double deskB = 18, deskG = 26, deskR = 40;
          double tDark = Smooth(0.15, 0.95, distFromBottom) * 0.48;
          for (int c = 0; c < 3; c++) {
            double baseC = db[soff + c] * shade;
            double deskC = (c == 0 ? deskB : (c == 1 ? deskG : deskR));
            db[off + c] = (byte)Math.Max(0, Math.Min(255, Math.Round(baseC * (1.0 - tDark) + deskC * tDark)));
          }
          db[off + 3] = 255;
        }
      }

      Marshal.Copy(db, 0, dDst.Scan0, db.Length);
      src.UnlockBits(dSrc); dst.UnlockBits(dDst); src.Dispose();

      // 輕柔散景過渡（左側僅做漸進淺景深，保留高窗光感；底部過渡平順不突兀）
      using (var blur = BoxBlur(dst, 20)) {
        var dD2 = dst.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        var dB2 = blur.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        byte[] fb = new byte[dD2.Stride * h], bb = new byte[dB2.Stride * h];
        Marshal.Copy(dD2.Scan0, fb, 0, fb.Length); Marshal.Copy(dB2.Scan0, bb, 0, bb.Length);
        for (int y = 0; y < h; y++) {
          double wy = y > (by - 40) ? Smooth(by + 12, by - 40, y) : 1.0;
          for (int x = 0; x < w; x++) {
            double wx = x < dx + 32 ? Smooth(dx * 0.25, dx + 32, x) * 0.65 + 0.35 : 1.0;
            if (x >= dx - 20 && x <= dx + 26) wx = Math.Min(wx, 0.35 + 0.65 * Math.Abs(x - (dx + 3)) / 23.0);
            double sw = wx * wy;
            if (sw >= 0.999) continue;
            int off = y * dD2.Stride + x * 4;
            for (int c = 0; c < 3; c++) fb[off + c] = (byte)Math.Round(bb[off + c] * (1.0 - sw) + fb[off + c] * sw);
          }
        }
        Marshal.Copy(fb, 0, dD2.Scan0, fb.Length);
        dst.UnlockBits(dD2); blur.UnlockBits(dB2);
      }

      SaveJpg(dst, outPath);
      dst.Dispose();
    }
  }
}
'@

Add-Type -TypeDefinition $csCleanAlign -ReferencedAssemblies System.Drawing

[GalgameCleanArt2]::AlignNight(
  (Join-Path $backupDir 'g43-cg-magic-light.jpg'),
  (Join-Path $assetsDir 'g43-cg-magic-light.jpg')
)
Write-Output 'Done night v2'

[GalgameCleanArt2]::AlignEveningReading(
  (Join-Path $backupDir 'g43-story-reading.jpg'),
  (Join-Path $assetsDir 'g43-story-reading.jpg')
)
Write-Output 'Done evening-reading v2'

[GalgameCleanArt2]::AlignSoftMorning(
  (Join-Path $backupDir 'g43-story-soft-morning.jpg'),
  (Join-Path $assetsDir 'g43-story-soft-morning.jpg')
)
Write-Output 'Done soft-morning v2'
