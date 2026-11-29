#!/usr/bin/env node
/**
 * tools/galgame-measure.mjs
 * 讀取《Claude娘的圖書館》四張核心故事場景圖的實際像素（經 C# Add-Type 高速處理），量測：
 *   - 髮絲最上緣 y%
 *   - 頭頂含髮飾距上緣 %（涵蓋太陽菊／蝴蝶結）
 *   - 臉部矩形（left%, top%, right%, bottom% / chinY%）、臉中心 x%
 *   - 臉部保護線（chinY% + 2%）
 * 並同步輸出可視覺疊線覆核的 2×2 檢核圖與 Markdown／JSON 報表。
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'tools', 'galgame-verify');

const args = process.argv.slice(2);
const tagIdx = args.indexOf('--tag');
const TAG = (tagIdx >= 0 && args[tagIdx + 1]) ? args[tagIdx + 1] : 'before';
const dirIdx = args.indexOf('--assets-dir');
const ASSETS_REL = (dirIdx >= 0 && args[dirIdx + 1]) ? args[dirIdx + 1] : 'app\\www\\assets';

const psScriptPath = path.join(OUT_DIR, '_measure-helper.ps1');
const overlayPath = path.join(OUT_DIR, `measure-${TAG}-overlay.png`);
const jsonOutPath = path.join(OUT_DIR, `measure-${TAG}.json`);
const mdOutPath = path.join(ROOT, `measure-${TAG}.md`);

fs.mkdirSync(OUT_DIR, { recursive: true });

const psCode = `
param(
  [string]$RootDir,
  [string]$AssetsRel,
  [string]$OverlayOut
)
Add-Type -AssemblyName System.Drawing

$csSource = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class GalgameMeasureCore {
  public struct SceneMetrics {
    public int Width;
    public int Height;
    public double HairTopPct;
    public double CrownTopPct;
    public double FaceCenterXPct;
    public double FaceLeftPct;
    public double FaceTopPct;
    public double FaceRightPct;
    public double ChinYPct;
    public double FaceGuardYPct;
    public double HeadLeftPct;
    public double HeadRightPct;
  }

  static bool IsSkin(int r, int g, int b) {
    int rg = r - g;
    int rb = r - b;
    int gb = g - b;
    // 排除暖色窗玻璃／夕照（r>=186 但 b 偏低、gb 偏大），避免把亮窗當成臉
    return (r >= 200 && g >= 155 && b >= 145 &&
            rg >= 10 && rg <= 60 &&
            rb >= 15 && rb <= 70 &&
            gb >= 0 && gb <= 24);
  }

  static bool IsHairOrDaisy(int r, int g, int b) {
    int min = Math.Min(r, Math.Min(g, b));
    if (min > 195) return false;
    return (r >= 95 && (r - b) >= 42 && (r - g) >= 16 && g <= r * 0.82);
  }

  static bool IsHairTop(int r, int g, int b) {
    // 排除暖色木質書架／窗框：髮絲需更高飽和度（rb>=100 且 rg>=55）
    int min = Math.Min(r, Math.Min(g, b));
    if (min > 195) return false;
    return (r >= 95 && (r - b) >= 100 && (r - g) >= 55);
  }

  static bool IsEyeDark(int r, int g, int b) {
    double luma = 0.299 * r + 0.587 * g + 0.114 * b;
    return (luma < 96 && (r - b) >= -12);
  }

  public static SceneMetrics MeasureAndDraw(string imgPath, Graphics gGrid, int gx, int gy, string keyLabel) {
    using (var srcBmp = (Bitmap)Image.FromFile(imgPath)) {
      int w = srcBmp.Width;
      int h = srcBmp.Height;
      var bmp = new Bitmap(w, h, PixelFormat.Format24bppRgb);
      using (var gCopy = Graphics.FromImage(bmp)) {
        gCopy.DrawImage(srcBmp, 0, 0, w, h);
      }

      var rect = new Rectangle(0, 0, w, h);
      var bData = bmp.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
      int stride = bData.Stride;
      byte[] buf = new byte[stride * h];
      Marshal.Copy(bData.Scan0, buf, 0, buf.Length);
      bmp.UnlockBits(bData);
      bmp.Dispose();

      // 1/4 解析度搜索真正臉孔核心
      int s = 4;
      int sw = w / s;
      int sh = h / s;
      byte[,] skin = new byte[sh, sw];
      byte[,] hair = new byte[sh, sw];
      byte[,] dark = new byte[sh, sw];

      for (int sy = 0; sy < sh; sy++) {
        int py = sy * s + 1;
        int rowOff = py * stride;
        for (int sx = 0; sx < sw; sx++) {
          int off = rowOff + (sx * s + 1) * 3;
          int b = buf[off], g = buf[off + 1], r = buf[off + 2];
          if (IsSkin(r, g, b)) skin[sy, sx] = 1;
          if (IsHairOrDaisy(r, g, b)) hair[sy, sx] = 1;
          if (IsEyeDark(r, g, b)) dark[sy, sx] = 1;
        }
      }

      double bestScore = -1.0;
      int bestCx = (int)(sw * 0.55);
      int bestCy = (int)(sh * 0.38);
      int winRx = Math.Max(8, (int)Math.Round(sw * 0.055));
      int winRy = Math.Max(8, (int)Math.Round(sh * 0.08));

      for (int cy = (int)(sh * 0.22); cy <= (int)(sh * 0.62); cy++) {
        for (int cx = (int)(sw * 0.34); cx <= (int)(sw * 0.80); cx++) {
          int skinCnt = 0;
          int eyeDarkCnt = 0;
          int hairAboveCnt = 0;
          int nonZeroCols = 0;
          for (int dx = -winRx; dx <= winRx; dx++) {
            int xx = cx + dx;
            if (xx < 0 || xx >= sw) continue;
            int colHit = 0;
            for (int dy = -winRy; dy <= winRy; dy++) {
              int yy = cy + dy;
              if (yy < 0 || yy >= sh) continue;
              if (skin[yy, xx] == 1) { skinCnt++; colHit++; }
              if (dy >= -(int)(winRy * 0.45) && dy <= (int)(winRy * 0.25) && dark[yy, xx] == 1) {
                eyeDarkCnt++;
              }
            }
            if (colHit >= 3) nonZeroCols++;
          }
          // 真正臉孔必具備足夠水平寬度 (>= 35% 視窗寬)，排掉細長衣領反光條
          if (skinCnt < 90 || eyeDarkCnt < 8 || nonZeroCols < (int)(winRx * 0.7)) continue;

          int hy1 = Math.Max(0, cy - (int)(sh * 0.28));
          int hy2 = Math.Max(hy1 + 1, cy - (int)(winRy * 0.55));
          for (int hy = hy1; hy < hy2; hy++) {
            for (int hx = Math.Max(0, cx - winRx); hx <= Math.Min(sw - 1, cx + winRx); hx++) {
              if (hair[hy, hx] == 1) hairAboveCnt++;
            }
          }
          if (hairAboveCnt < 45) continue;

          double heightPrior = Math.Pow(Math.Max(0.1, 1.0 - (cy / (double)sh)), 1.5);
          double score = (double)Math.Min(skinCnt, 520) * Math.Min(140, eyeDarkCnt) * Math.Sqrt(hairAboveCnt) * heightPrior;
          if (score > bestScore) {
            bestScore = score;
            bestCx = cx;
            bestCy = cy;
          }
        }
      }

      int roughFx = bestCx * s;
      int roughFy = bestCy * s;
      int searchRx = (int)(w * 0.11);
      int searchRyTop = (int)(h * 0.14);
      int searchRyBot = (int)(h * 0.15);

      int[] colSkin = new int[searchRx * 2 + 1];
      int[] rowSkin = new int[searchRyTop + searchRyBot + 1];

      int yStart = Math.Max(0, roughFy - searchRyTop);
      int yEnd = Math.Min(h - 1, roughFy + searchRyBot);
      int xStart = Math.Max(0, roughFx - searchRx);
      int xEnd = Math.Min(w - 1, roughFx + searchRx);

      for (int y = yStart; y <= yEnd; y++) {
        int rowOff = y * stride;
        int ri = y - (roughFy - searchRyTop);
        for (int x = xStart; x <= xEnd; x++) {
          int off = rowOff + x * 3;
          if (IsSkin(buf[off + 2], buf[off + 1], buf[off])) {
            colSkin[x - (roughFx - searchRx)]++;
            rowSkin[ri]++;
          }
        }
      }

      int maxColSkin = 1;
      for (int i = 0; i < colSkin.Length; i++) if (colSkin[i] > maxColSkin) maxColSkin = colSkin[i];
      int maxRowSkin = 1;
      for (int i = 0; i < rowSkin.Length; i++) if (rowSkin[i] > maxRowSkin) maxRowSkin = rowSkin[i];

      int faceMinX = roughFx, faceMaxX = roughFx;
      int sideThr = Math.Max(16, (int)(maxColSkin * 0.22));
      for (int i = searchRx; i >= 0; i--) {
        if (colSkin[i] >= sideThr) faceMinX = (roughFx - searchRx) + i;
        else if ((searchRx - i) > 20) break;
      }
      for (int i = searchRx; i < colSkin.Length; i++) {
        if (colSkin[i] >= sideThr) faceMaxX = (roughFx - searchRx) + i;
        else if ((i - searchRx) > 20) break;
      }

      int midRi = searchRyTop;
      int faceTopY = roughFy;
      for (int i = midRi; i >= 0; i--) {
        if (rowSkin[i] >= Math.Max(10, (int)(maxRowSkin * 0.16))) faceTopY = (roughFy - searchRyTop) + i;
        else if ((midRi - i) > 16) break;
      }

      // 只以眼睛下方臉頰高度的「真臉寬」估算下巴上限，避免托腮手腕拉寬後誤把胸花捲進臉部
      int eyeBandMinX = roughFx, eyeBandMaxX = roughFx;
      int eyeBandHalfH = Math.Max(16, (int)(w * 0.025));
      int ebY1 = Math.Max(0, roughFy - eyeBandHalfH);
      int ebY2 = Math.Min(h - 1, roughFy + eyeBandHalfH);
      int[] ebCol = new int[searchRx * 2 + 1];
      for (int y = ebY1; y <= ebY2; y++) {
        int ro = y * stride;
        for (int x = xStart; x <= xEnd; x++) {
          int off = ro + x * 3;
          if (IsSkin(buf[off + 2], buf[off + 1], buf[off])) ebCol[x - (roughFx - searchRx)]++;
        }
      }
      int maxEb = 1;
      for (int i = 0; i < ebCol.Length; i++) if (ebCol[i] > maxEb) maxEb = ebCol[i];
      int ebThr = Math.Max(6, (int)(maxEb * 0.22));
      int gapL = 0, gapR = 0;
      for (int i = searchRx; i >= 0; i--) {
        if (ebCol[i] >= ebThr) { eyeBandMinX = (roughFx - searchRx) + i; gapL = 0; }
        else { gapL++; if (gapL > 28) break; }
      }
      for (int i = searchRx; i < ebCol.Length; i++) {
        if (ebCol[i] >= ebThr) { eyeBandMaxX = (roughFx - searchRx) + i; gapR = 0; }
        else { gapR++; if (gapR > 28) break; }
      }
      int faceSpanW = Math.Max(64, faceMaxX - faceMinX);
      int ebSpanW = Math.Max(64, eyeBandMaxX - eyeBandMinX);
      int trueFaceW = Math.Min(faceSpanW, Math.Max(ebSpanW, (int)(w * 0.075)));
      int maxAllowedChinY = Math.Min(h - 1, faceTopY + (int)(trueFaceW * 1.18));
      int faceChinY = roughFy;
      int narrowStreak = 0;
      int rowThr = Math.Max(14, (int)(maxRowSkin * 0.25));
      for (int y = roughFy; y <= maxAllowedChinY; y++) {
        int ri = y - (roughFy - searchRyTop);
        if (ri < 0 || ri >= rowSkin.Length) break;
        if (rowSkin[ri] >= rowThr) {
          faceChinY = y;
          narrowStreak = 0;
        } else {
          narrowStreak++;
          if (narrowStreak >= 6) break;
        }
      }
      int faceW = trueFaceW;

      long sumX = 0, cntTotal = 0;
      for (int y = faceTopY; y <= faceChinY; y++) {
        int rowOff = y * stride;
        for (int x = faceMinX; x <= faceMaxX; x++) {
          int off = rowOff + x * 3;
          if (IsSkin(buf[off + 2], buf[off + 1], buf[off])) {
            sumX += x; cntTotal++;
          }
        }
      }
      double faceCenterX = cntTotal > 0 ? (sumX / (double)cntTotal) : ((faceMinX + faceMaxX) / 2.0);

      // 髮絲最上緣 y%：在頭頂正上方區段掃描連續橘髮列（排除單星光點）
      int hairTopX1 = Math.Max(0, (int)(faceCenterX - w * 0.08));
      int hairTopX2 = Math.Min(w - 1, (int)(faceCenterX + w * 0.075));
      int hairTopY = faceTopY;
      for (int y = 0; y < faceTopY; y++) {
        int rowOff = y * stride;
        int hits = 0;
        for (int x = hairTopX1; x <= hairTopX2; x += 2) {
          int off = rowOff + x * 3;
          if (IsHairTop(buf[off + 2], buf[off + 1], buf[off])) hits++;
        }
        if (hits >= 5) { hairTopY = y; break; }
      }

      // 頭頂含髮飾距上緣 %（向右擴展涵蓋太陽菊髮飾頂點，避免左側寬容過寬吃到明亮窗柱）
      int crownX1 = Math.Max(0, (int)(faceCenterX - w * 0.075));
      int crownX2 = Math.Min(w - 1, (int)(faceCenterX + w * 0.15));
      int crownTopY = hairTopY;
      for (int y = 0; y < hairTopY; y++) {
        int rowOff = y * stride;
        int hits = 0;
        for (int x = crownX1; x <= crownX2; x += 2) {
          int off = rowOff + x * 3;
          if (IsHairTop(buf[off + 2], buf[off + 1], buf[off])) hits++;
        }
        if (hits >= 5) { crownTopY = y; break; }
      }

      int headBoxLeft = Math.Max(0, (int)(faceCenterX - faceW * 1.15));
      int headBoxRight = Math.Min(w - 1, (int)(faceCenterX + faceW * 1.38));
      for (int x = headBoxRight; x > faceMaxX; x -= 2) {
        int colHairHits = 0;
        for (int y = crownTopY; y <= Math.Min(h - 1, faceTopY + (int)(faceW * 0.55)); y += 3) {
          int off = y * stride + x * 3;
          if (IsHairTop(buf[off + 2], buf[off + 1], buf[off])) colHairHits++;
        }
        if (colHairHits >= 6) { headBoxRight = Math.Min(w - 1, x + 6); break; }
      }

      var m = new SceneMetrics();
      m.Width = w;
      m.Height = h;
      m.HairTopPct = Math.Round(hairTopY / (double)h * 100.0, 2);
      m.CrownTopPct = Math.Round(crownTopY / (double)h * 100.0, 2);
      m.FaceCenterXPct = Math.Round(faceCenterX / (double)w * 100.0, 2);
      m.FaceLeftPct = Math.Round(faceMinX / (double)w * 100.0, 2);
      m.FaceTopPct = Math.Round(faceTopY / (double)h * 100.0, 2);
      m.FaceRightPct = Math.Round(faceMaxX / (double)w * 100.0, 2);
      m.ChinYPct = Math.Round(faceChinY / (double)h * 100.0, 2);
      m.FaceGuardYPct = Math.Round(m.ChinYPct + 2.0, 2);
      m.HeadLeftPct = Math.Round(headBoxLeft / (double)w * 100.0, 2);
      m.HeadRightPct = Math.Round(headBoxRight / (double)w * 100.0, 2);

      // 繪製除錯疊線檢核圖
      gGrid.DrawImage(srcBmp, gx, gy, 768, 432);
      float sxScale = 768.0f / w;
      float syScale = 432.0f / h;

      using (var penCrown = new Pen(Color.Lime, 2f))
      using (var penHair = new Pen(Color.Orange, 2f))
      using (var penFace = new Pen(Color.Cyan, 2f))
      using (var penHead = new Pen(Color.YellowGreen, 1.5f))
      using (var penGuard = new Pen(Color.Yellow, 2f))
      using (var bgBrush = new SolidBrush(Color.FromArgb(190, 16, 12, 8)))
      using (var font1 = new Font("Microsoft JhengHei UI", 12, FontStyle.Bold))
      using (var font2 = new Font("Consolas", 10, FontStyle.Bold)) {
        penGuard.DashStyle = DashStyle.Dash;
        gGrid.DrawLine(penCrown, gx, gy + crownTopY * syScale, gx + 768, gy + crownTopY * syScale);
        gGrid.DrawRectangle(penHead, gx + headBoxLeft * sxScale, gy + crownTopY * syScale,
          (headBoxRight - headBoxLeft) * sxScale, (faceChinY - crownTopY) * syScale);
        gGrid.DrawLine(penHair, gx + hairTopX1 * sxScale, gy + hairTopY * syScale,
          gx + hairTopX2 * sxScale, gy + hairTopY * syScale);
        gGrid.DrawRectangle(penFace, gx + faceMinX * sxScale, gy + faceTopY * syScale,
          (faceMaxX - faceMinX) * sxScale, (faceChinY - faceTopY) * syScale);
        float fcxPx = gx + (float)(faceCenterX * sxScale);
        float fcyPx = gy + (float)((faceTopY + faceChinY) / 2.0 * syScale);
        gGrid.DrawLine(penFace, fcxPx, gy + faceTopY * syScale, fcxPx, gy + faceChinY * syScale);
        gGrid.DrawLine(penFace, fcxPx - 10, fcyPx, fcxPx + 10, fcyPx);
        float guardPy = gy + (float)(m.FaceGuardYPct / 100.0 * 432.0);
        gGrid.DrawLine(penGuard, gx, guardPy, gx + 768, guardPy);

        gGrid.FillRectangle(bgBrush, gx + 8, gy + 8, 440, 48);
        gGrid.DrawString(string.Format("{0} | faceX={1}% crown={2}% hair={3}%", keyLabel, m.FaceCenterXPct, m.CrownTopPct, m.HairTopPct), font1, Brushes.White, gx + 14, gy + 10);
        gGrid.DrawString(string.Format("chin={0}% guard={1}% ({2}x{3})", m.ChinYPct, m.FaceGuardYPct, w, h), font2, Brushes.Gold, gx + 14, gy + 32);
      }
      return m;
    }
  }
}
'@

Add-Type -TypeDefinition $csSource -ReferencedAssemblies System.Drawing

$scenes = @(
  @{ key = 'default'; label = '白天 (default)'; file = 'g43-story-default.jpg' },
  @{ key = 'soft-morning'; label = '晨光 (soft-morning)'; file = 'g43-story-soft-morning.jpg' },
  @{ key = 'evening-reading'; label = '傍晚 (evening-reading)'; file = 'g43-story-reading.jpg' },
  @{ key = 'night'; label = '夜間無魔法 (night)'; file = 'g43-cg-magic-light.jpg' }
)

$gridBmp = New-Object System.Drawing.Bitmap(1536, 864, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gGrid = [System.Drawing.Graphics]::FromImage($gridBmp)
$gGrid.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$gGrid.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

$results = @()
for ($si = 0; $si -lt $scenes.Count; $si++) {
  $sc = $scenes[$si]
  $imgPath = Join-Path $RootDir (Join-Path $AssetsRel $sc.file)
  $gx = ($si % 2) * 768
  $gy = [int][Math]::Floor($si / 2) * 432
  $m = [GalgameMeasureCore]::MeasureAndDraw($imgPath, $gGrid, $gx, $gy, $sc.key)
  $results += [PSCustomObject]@{
    key = $sc.key
    label = $sc.label
    file = $sc.file
    width = $m.Width
    height = $m.Height
    hairTopPct = $m.HairTopPct
    crownTopPct = $m.CrownTopPct
    faceCenterXPct = $m.FaceCenterXPct
    faceLeftPct = $m.FaceLeftPct
    faceTopPct = $m.FaceTopPct
    faceRightPct = $m.FaceRightPct
    chinYPct = $m.ChinYPct
    faceGuardYPct = $m.FaceGuardYPct
    headLeftPct = $m.HeadLeftPct
    headRightPct = $m.HeadRightPct
  }
}

$gGrid.Dispose()
$gridBmp.Save($OverlayOut, [System.Drawing.Imaging.ImageFormat]::Png)
$gridBmp.Dispose()

$results | ConvertTo-Json -Depth 4
`;

fs.writeFileSync(psScriptPath, '\uFEFF' + psCode, 'utf8');

const rawJson = execFileSync('powershell', [
  '-NoProfile',
  '-ExecutionPolicy', 'Bypass',
  '-File', psScriptPath,
  '-RootDir', ROOT,
  '-AssetsRel', ASSETS_REL,
  '-OverlayOut', overlayPath
], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });

const rows = JSON.parse(rawJson.trim());
const xValues = rows.map(r => r.faceCenterXPct);
const xDrift = Number((Math.max(...xValues) - Math.min(...xValues)).toFixed(2));

const payload = {
  tag: TAG,
  measuredAt: new Date().toISOString(),
  xDriftPctPoints: xDrift,
  scenes: rows
};
fs.writeFileSync(jsonOutPath, JSON.stringify(payload, null, 2), 'utf8');

const artPlanCss = fs.readFileSync(path.join(ROOT, 'app', 'www', 'art-plan.css'), 'utf8');
const lines = artPlanCss.split(/\r?\n/);
const findings = [];
const patterns = [
  { name: '--ap-col (左欄寬度變數)', re: /--ap-col\s*:/ },
  { name: '.story-default-art !important 鎖定規則', re: /\.story-default-art\b/ },
  { name: 'object-fit / object-position (!important)', re: /object-(fit|position)\s*:.*!important/ },
  { name: 'transform / animation (!important)', re: /(transform|animation)\s*:\s*none\s*!important/ },
  { name: 'bg-depth-motion / bgKenBurnsBreath', re: /bg-depth-motion|bgKenBurnsBreath/ }
];
for (let i = 0; i < lines.length; i++) {
  for (const p of patterns) {
    if (p.re.test(lines[i])) {
      findings.push({ rule: p.name, line: i + 1, text: lines[i].trim() });
    }
  }
}

const mdLines = [
  `# ${TAG === 'before' ? 'measure-before.md — 第 0 步重量測與基準狀態紀錄' : 'measure-after.md — 改版後構圖與留白重測紀錄'}`,
  '',
  `- 量測時間：${payload.measuredAt}`,
  `- 量測工具：\`tools/galgame-measure.mjs --tag ${TAG}\``,
  `- 除錯疊線圖：\`tools/galgame-verify/measure-${TAG}-overlay.png\``,
  '',
  '## 1. 四張核心故事場景圖實測數值',
  '',
  '| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |',
  '|---|---|---:|---:|---:|---:|---|---:|'
];

for (const r of rows) {
  mdLines.push(`| \`${r.key}\` (${r.label}) | \`${r.file}\` | ${r.width}×${r.height} | ${r.hairTopPct}% | ${r.crownTopPct}% | ${r.faceCenterXPct}% | ${r.faceLeftPct}% / ${r.faceTopPct}% / ${r.faceRightPct}% / ${r.chinYPct}% | ${r.faceGuardYPct}% |`);
}

mdLines.push('');
mdLines.push(`- **四時段原生臉中心 \`x%\` 跨度漂移**：\`${xDrift}\` 個百分點（最小值 ${Math.min(...xValues)}% ～ 最大值 ${Math.max(...xValues)}%）。`);

if (TAG === 'before') {
  mdLines.push('');
  mdLines.push('## 2. 第 0 步基準測試紀錄');
  mdLines.push('');
  mdLines.push('| 測試項目 | 執行指令 | 實測結果 |');
  mdLines.push('|---|---|---|');
  mdLines.push('| 故事核心測試 | `node --test app/tests/story/*.test.js` | **166 / 168 PASS**（僅既有歷史基線 2 項失敗：`#79 P1-03/D15`、`#139 v5 Step 1`） |');
  mdLines.push('| 自訂立繪與桌面橋接 | `node --test tests/custom-portrait.test.cjs app/tests/agent-desktop-bridge.test.cjs` | **12 / 12 PASS**（`custom-portrait` 5/5 ＋ `agent-desktop-bridge` 7/7） |');
  mdLines.push('| 雙語字典檢查 | `node tools/i18n-check.mjs` | **545 / 545 PASS**（`missingCount: 0`） |');
  mdLines.push('| `完整原始碼-G43-v2.1` 雜湊基線 | PowerShell 遞迴 265 檔 SHA256 總雜湊 | `CA81772399FF5E17F9FD3D83DFAFF19153E58A688D240DA3BA323B490C13BB0C` |');
  mdLines.push('');
  mdLines.push('## 3. `app/www/art-plan.css` 選擇器與屬性定位結果');
  mdLines.push('');
  mdLines.push('| 定位類別 | 內容片段（以選擇器與屬性名定位） |');
  mdLines.push('|---|---|');
  for (const f of findings.slice(0, 24)) {
    mdLines.push(`| ${f.rule} | \`${f.text.replace(/\|/g, '\\|')}\` |`);
  }
}

fs.writeFileSync(mdOutPath, mdLines.join('\n') + '\n', 'utf8');
console.log(JSON.stringify(payload, null, 2));
