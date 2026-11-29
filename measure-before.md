# measure-before.md — 第 0 步重量測與基準狀態紀錄

- 量測時間：2026-11-23T16:02:12.338Z
- 量測工具：`tools/galgame-measure.mjs --tag before`
- 除錯疊線圖：`tools/galgame-verify/measure-before-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | 1536×864 | 13.31% | 12.73% | 67.55% | 63.15% / 31.37% / 71.68% / 46.99% | 48.99% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 1536×864 | 13.66% | 13.66% | 45.14% | 39.58% / 47.69% / 50.78% / 69.56% | 71.56% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1536×864 | 12.96% | 12.96% | 52.41% | 48.7% / 40.39% / 55.92% / 55.44% | 57.44% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1536×864 | 0% | 0% | 53.68% | 50.72% / 20.6% / 56.97% / 33.68% | 35.68% |

- **四時段原生臉中心 `x%` 跨度漂移**：`22.41` 個百分點（最小值 45.14% ～ 最大值 67.55%）。

## 2. 第 0 步基準測試紀錄

| 測試項目 | 執行指令 | 實測結果 |
|---|---|---|
| 故事核心測試 | `node --test app/tests/story/*.test.js` | **166 / 168 PASS**（僅既有歷史基線 2 項失敗：`#79 P1-03/D15`、`#139 v5 Step 1`） |
| 自訂立繪與桌面橋接 | `node --test tests/custom-portrait.test.cjs app/tests/agent-desktop-bridge.test.cjs` | **12 / 12 PASS**（`custom-portrait` 5/5 ＋ `agent-desktop-bridge` 7/7） |
| 雙語字典檢查 | `node tools/i18n-check.mjs` | **545 / 545 PASS**（`missingCount: 0`） |
| `完整原始碼-G43-v2.1` 雜湊基線 | PowerShell 遞迴 265 檔 SHA256 總雜湊 | `CA81772399FF5E17F9FD3D83DFAFF19153E58A688D240DA3BA323B490C13BB0C` |

## 3. `app/www/art-plan.css` 選擇器與屬性定位結果

| 定位類別 | 內容片段（以選擇器與屬性名定位） |
|---|---|
| .story-default-art !important 鎖定規則 | `#app #tab-story .story-default-art {` |
| object-fit / object-position (!important) | `object-fit: cover !important;` |
| object-fit / object-position (!important) | `object-position: 100% 0% !important;` |
| .story-default-art !important 鎖定規則 | `#app #tab-story .story-default-art[data-art="default"] {` |
| object-fit / object-position (!important) | `object-position: 100% 0% !important;` |
| .story-default-art !important 鎖定規則 | `#app #tab-story .story-default-art[data-art="soft-morning"] {` |
| object-fit / object-position (!important) | `object-position: 64% 0% !important;` |
| .story-default-art !important 鎖定規則 | `#app #tab-story .story-default-art[data-art="evening-reading"] {` |
| object-fit / object-position (!important) | `object-position: 67% 0% !important;` |
| .story-default-art !important 鎖定規則 | `#app #tab-story .story-default-art[data-art="night"],` |
| .story-default-art !important 鎖定規則 | `#app #tab-story .story-default-art[data-art="rainy-night"] {` |
| object-fit / object-position (!important) | `object-position: 63% 0% !important;` |
| object-fit / object-position (!important) | `object-fit: cover !important;` |
| .story-default-art !important 鎖定規則 | `#app #tab-story.story-empty .story-default-art {` |
| object-fit / object-position (!important) | `object-fit: cover !important;` |
| .story-default-art !important 鎖定規則 | `#app #tab-story.text-only .story-default-art,` |
| .story-default-art !important 鎖定規則 | `#app #tab-story.story-empty .story-default-art[data-art="soft-morning"],` |
| .story-default-art !important 鎖定規則 | `#app #tab-story.story-empty .story-default-art[data-art="evening-reading"],` |
| .story-default-art !important 鎖定規則 | `#app #tab-story.story-empty .story-default-art[data-art="night"],` |
| .story-default-art !important 鎖定規則 | `#app #tab-story.story-empty .story-default-art[data-art="default"] {` |
| object-fit / object-position (!important) | `object-position: 100% 0% !important;` |
| .story-default-art !important 鎖定規則 | `#app #tab-story .story-default-art,` |
| transform / animation (!important) | `animation: none !important;` |
| transform / animation (!important) | `transform: none !important;` |
