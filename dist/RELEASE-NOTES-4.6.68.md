# RELEASE NOTES — v4.6.68

## 本次變更（包含 v4.6.67 與 v4.6.68，相對 v4.6.66）

- **26 張新美術素材全面實裝與輕量 WebP 最佳化**：
  - **GPT娘 Astra 模型聯動＋故事內自由換裝**：導入 `gpt_dragon_astra.webp`（外圍 BFS 透明去背）與 `gpt-dragon-astra.jpg`。當對話模型選用 `GPT-6 Astra` 等含 `astra` 名稱模型時自動切換為星夜星環禮服並同步生圖外觀鎖定；亦可於故事選單「場景與插圖 → 故事內即時換裝（`#storyWardrobeBox`）」或典藏畫廊免開真實 Astra 模型一鍵自由換裝（自動／Astra 星環禮服／白龍標準裝／浮空小藍雲／心動愛心）。
  - **7 張透明去背立繪／互動差分與 2 張全場景 CG**：收錄 GPT娘浮空小藍雲、GPT娘心動愛心、Claude娘摸頭微笑／書桌托腮／翹腳嘟嘴、Gemini娘星光偶像坐姿，以及 Claude娘櫻花校園、3D 紙雕華服兩張全場景 CG，於故事內與畫廊皆可一鍵套用。
  - **17 張三視圖與換裝設定稿**：收錄 Claude／GPT／DeepSeek 新版橫版完整設定圖與 8 位女主共 14 套新換裝三視圖至典藏畫廊「三視圖與換裝設定稿」（`4.15 MB` 全 WebP），原稿同步備份於 `tools/art-drafts/ref-sheets/`。
- **角色自適應遊戲介面風格與選角按鈕清理**：
  - `app/www/heroine-art.js`、`app/www/claude-editorial.css`：新增 `HEROINE_UI_THEMES` 與 `resolveHeroineUiTheme()`，切換 7 位非 Claude 女主、GPT Astra 或自訂主題色角色時，故事 HUD、對話框、名牌、選項卡、快捷列與選單覆蓋層自動切換對應色盤與光暈風格（預設 Claude娘維持暖金書庫原風格）。
  - `app/www/vn-immersion.js`、`app/www/art-gallery-ui.js`、`app/tests/story/ui-cleanup.test.js`：移除全畫面選角大廳與客串替換按鈕上的皇冠（`👑`）圖標，並補齊回歸測試。
- **最新模型與網頁雙端功能（含 v4.6.67）**：
  - Gemini 對話精選升級為 Gemini 4 系列（`gemini-4-hydrogen` / `neon` / `argon` / `carbon`），Gemini 生圖升級為 `gemini-nano-banana-3`、`gemini-nano-banana-2.1`、`gemini-3-pro-image`、`gemini-3.1-flash-lite-image`（移除已下線 `imagen-4.0-*` 與 `gemini-2.5-flash-image`）；NovelAI 補齊 `nai-diffusion-5-full-medium` 與 `params_version: 3`。
  - `app/server/server.js` 補齊 `express.static(www)` 獨立網頁靜態託管與 `/api` 404 JSON；`app/electron-main.cjs` 與 `app/ai-web-preload.cjs` 同步至 `Chrome 158`（`158.0.8127.108`）。

## 驗證

- 完整 ESM 自動測試：**257/257 PASS**（含 `heroine-art.test.js`、`ui-cleanup.test.js`、`vn-immersion-and-imagegen.test.js`）
- CJS 自動測試：7 檔全綠（`album.test.cjs` **75/75 PASS**，`wait-interlude.test.cjs` 維持既有 25/26）
- `tools/backend-check.mjs`：**15 OK / 1 WARN / 0 FAIL**；`tools/i18n-check.mjs`：`missingCount: 0`（543/543）；`scan3.ps1`：`TOTAL ISSUES=0`
- `app/www/app.js`：`7,898` 行（`< 7,900`）；`app/www/app.bundle.js`：`1,046,642 bytes`

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.68-x64.exe`（GitHub Release 附件檔名：`ClaudeNiang-Windows11-Setup-4.6.68-x64.exe`）
- `195,942,054 bytes`
- SHA256 `D188E96E5B43C6AB6C99B0B5E32CCA9CABDC6661468990C4040AE81FD45A5CEB`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
