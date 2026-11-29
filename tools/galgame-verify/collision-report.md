# Galgame 版面 36 組 Chrome 實機碰撞與構圖驗收報告

- 檢核時間：2026-11-29T08:28:04.826Z
- 總計測試情境：**36 組**（4 解析度 × 4 場景 × 2 模式 ＋ 4 開始畫面，全部附帶實機 PNG 截圖於 `tools/galgame-verify/shots/`）
- 總失敗數：**15**
- Console Error / Page Error：**0 / 0**

## 1. 各解析度四時段臉部中心 X 漂移與對話框尺寸

| 解析度 | 四時段 faceX 跨度漂移 (規範 ≤ 8 pp) | 對話框寬 × 高 (規範 148–186px) | `800×600` 選擇模式實際可見列數 |
|---|---:|---|---|
| 1264x781 | 8.8 pp | 920×162px (底距 16px) | 4列 / 4列 / 4列 / 4列 |
| 1024x768 | 7.97 pp | 860.2×152px (底距 16px) | 3列 / 3列 / 3列 / 3列 |
| 1920x1080 | 12.51 pp | 920×180px (底距 20px) | 4列 / 4列 / 4列 / 4列 |
| 800x600 | 7.97 pp | 672×148px (底距 16px) | default:2列(2項) / soft-morning:2列(2項) / evening-reading:2列(2項) / night:2列(2項) |

## 2. 36 組情境逐一檢測明細

| 截圖 | 解析度 | 場景 | 模式 | faceX% | crown% | HUD高 / 25–78%淨空 | .pa-face↔名牌 | 碰撞 |
|---|---|---|---|---:|---:|---|---:|---|
| `dialogue_1264x781_default.png` | 1264×781 | default | dialogue | 64.34% | 13.69% | 34.8px / 淨空 | 0px² | 0 |
| `choices_1264x781_default.png` | 1264×781 | default | choices | 64.34% | 13.69% | 34.8px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":297,"faceGuardY":405.2}] |
| `dialogue_1264x781_soft-morning.png` | 1264×781 | soft-morning | dialogue | 55.54% | 17.2% | 34.8px / 淨空 | 0px² | 0 |
| `choices_1264x781_soft-morning.png` | 1264×781 | soft-morning | choices | 55.55% | 17.23% | 34.8px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":297,"faceGuardY":313.2}] |
| `dialogue_1264x781_evening-reading.png` | 1264×781 | evening-reading | dialogue | 55.57% | 17.27% | 34.8px / 淨空 | 0px² | 0 |
| `choices_1264x781_evening-reading.png` | 1264×781 | evening-reading | choices | 55.58% | 17.32% | 34.8px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":297,"faceGuardY":314.8}] |
| `dialogue_1264x781_night.png` | 1264×781 | night | dialogue | 61.95% | 13.27% | 34.8px / 淨空 | 0px² | 0 |
| `choices_1264x781_night.png` | 1264×781 | night | choices | 61.97% | 13.29% | 34.8px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":297,"faceGuardY":430.1}] |
| `title_1264x781_default.png` | 1264×781 | default | title | 64.22% | 13.58% | 34.8px / 淨空 | 0px² | 0 |
| `dialogue_1024x768_default.png` | 1024×768 | default | dialogue | 64.69% | 13.69% | 34px / 淨空 | 0px² | 0 |
| `choices_1024x768_default.png` | 1024×768 | default | choices | 64.69% | 13.69% | 34px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":294,"faceGuardY":398.4}] |
| `dialogue_1024x768_soft-morning.png` | 1024×768 | soft-morning | dialogue | 56.72% | 17.19% | 34px / 淨空 | 0px² | 0 |
| `choices_1024x768_soft-morning.png` | 1024×768 | soft-morning | choices | 56.73% | 17.2% | 34px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":294,"faceGuardY":307.6}] |
| `dialogue_1024x768_evening-reading.png` | 1024×768 | evening-reading | dialogue | 56.74% | 17.22% | 34px / 淨空 | 0px² | 0 |
| `choices_1024x768_evening-reading.png` | 1024×768 | evening-reading | choices | 56.75% | 17.25% | 34px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":294,"faceGuardY":308.4}] |
| `dialogue_1024x768_night.png` | 1024×768 | night | dialogue | 64.44% | 13.2% | 34px / 淨空 | 0px² | 0 |
| `choices_1024x768_night.png` | 1024×768 | night | choices | 64.46% | 13.22% | 34px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":294,"faceGuardY":420.9}] |
| `title_1024x768_soft-morning.png` | 1024×768 | soft-morning | title | 56.67% | 17.04% | 34px / 淨空 | 0px² | 0 |
| `dialogue_1920x1080_default.png` | 1920×1080 | default | dialogue | 67.57% | 13.69% | 34px / 淨空 | 0px² | 0 |
| `choices_1920x1080_default.png` | 1920×1080 | default | choices | 67.59% | 13.7% | 34px / 淨空 | 0px² | 0 |
| `dialogue_1920x1080_soft-morning.png` | 1920×1080 | soft-morning | dialogue | 55.06% | 17.24% | 34px / 淨空 | 0px² | 0 |
| `choices_1920x1080_soft-morning.png` | 1920×1080 | soft-morning | choices | 55.08% | 17.31% | 34px / 淨空 | 0px² | 0 |
| `dialogue_1920x1080_evening-reading.png` | 1920×1080 | evening-reading | dialogue | 55.1% | 17.38% | 34px / 淨空 | 0px² | 0 |
| `choices_1920x1080_evening-reading.png` | 1920×1080 | evening-reading | choices | 55.11% | 17.41% | 34px / 淨空 | 0px² | 0 |
| `dialogue_1920x1080_night.png` | 1920×1080 | night | dialogue | 60.91% | 13.3% | 34px / 淨空 | 0px² | 0 |
| `choices_1920x1080_night.png` | 1920×1080 | night | choices | 60.9% | 13.28% | 34px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":574,"faceGuardY":594.5}] |
| `title_1920x1080_evening-reading.png` | 1920×1080 | evening-reading | title | 55% | 17.04% | 34px / 淨空 | 0px² | 0 |
| `dialogue_800x600_default.png` | 800×600 | default | dialogue | 64.69% | 13.69% | 32px / 淨空 | 0px² | 0 |
| `choices_800x600_default.png` | 800×600 | default | choices | 64.69% | 13.69% | 32px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":218.1,"faceGuardY":311.3}] |
| `dialogue_800x600_soft-morning.png` | 800×600 | soft-morning | dialogue | 56.72% | 17.19% | 32px / 淨空 | 0px² | 0 |
| `choices_800x600_soft-morning.png` | 800×600 | soft-morning | choices | 56.73% | 17.19% | 32px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":218.1,"faceGuardY":240.2}] |
| `dialogue_800x600_evening-reading.png` | 800×600 | evening-reading | dialogue | 56.73% | 17.21% | 32px / 淨空 | 0px² | 0 |
| `choices_800x600_evening-reading.png` | 800×600 | evening-reading | choices | 56.74% | 17.23% | 32px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":218.1,"faceGuardY":240.6}] |
| `dialogue_800x600_night.png` | 800×600 | night | dialogue | 64.42% | 13.18% | 32px / 淨空 | 0px² | 0 |
| `choices_800x600_night.png` | 800×600 | night | choices | 64.44% | 13.2% | 32px / 淨空 | 0px² | [{"element":"choices","guardArea":0,"crownArea":0,"topY":218.1,"faceGuardY":328.2}] |
| `title_800x600_night.png` | 800×600 | night | title | 60.24% | 13.02% | 32px / 淨空 | 0px² | 0 |

## 3. 特殊狀態與失敗詳情

- 額外狀態驗證（`.wait-interlude.is-visible` / `.vn-bgm-jukebox` 高度限縮 / `.text-only`）：`{"waitRes":{"ok":false,"capWidth":920,"capBottom":761,"dlgOpacity":"6.53341e-10","dlgVis":"visible"},"jukeboxRes":{"top":527,"bottom":595,"dialogueTop":603,"faceGuardY":457.7,"withinFaceGuard":true,"aboveDialogue":true},"classRes":{"customPortraitBadgeRuleIntact":true,"cpShown":true,"textOnlyStageHidden":true}}`
- **失敗清單**：
  - choices_1264x781_default.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":297,"faceGuardY":405.2}]
  - choices_1264x781_soft-morning.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":297,"faceGuardY":313.2}]
  - choices_1264x781_evening-reading.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":297,"faceGuardY":314.8}]
  - choices_1264x781_night.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":297,"faceGuardY":430.1}]
  - choices_1024x768_default.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":294,"faceGuardY":398.4}]
  - choices_1024x768_soft-morning.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":294,"faceGuardY":307.6}]
  - choices_1024x768_evening-reading.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":294,"faceGuardY":308.4}]
  - choices_1024x768_night.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":294,"faceGuardY":420.9}]
  - choices_1920x1080_night.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":574,"faceGuardY":594.5}]
  - choices_800x600_default.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":218.1,"faceGuardY":311.3}]
  - choices_800x600_soft-morning.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":218.1,"faceGuardY":240.2}]
  - choices_800x600_evening-reading.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":218.1,"faceGuardY":240.6}]
  - choices_800x600_night.png: 臉部/保護線碰撞 [{"element":"choices","guardArea":0,"crownArea":0,"topY":218.1,"faceGuardY":328.2}]
  - 1264x781: 四時段 x 漂移=8.8pp > 8pp
  - 1920x1080: 四時段 x 漂移=12.51pp > 8pp
