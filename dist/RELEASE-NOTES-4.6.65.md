# RELEASE NOTES — v4.6.65

## 本次變更（相對 4.6.64）

- **最新生圖模型與 NovelAI V5／中轉站支援**：
  - 升級預設生圖模型至 `gemini-nano-banana-3`（支援 `imageConfig.aspectRatio` 與舊端點 400 自動退回）、`gpt-image-2.6-flare`（並支援 `gpt-image-2.6-sunburst`／`gpt-image-2`）與 `nai-diffusion-5-curated`（NovelAI V5 Full／Curated 與 V4.5）。
  - 實作 NovelAI V5 角色參考圖（`director_reference_images`）、自訂中轉站 `baseUrl`（與官方 `NOVELAI_API_KEY` 嚴格隔離）及 ZIP／裸圖（PNG／JPEG／WebP）統一解析。
  - 補齊第 8 位內建女主 `GLM娘`（`glm_z`）外觀設計鎖定，於生圖面板新增快速模型選單 `#apiImageModelPreset` 與「🔄 更新模型」按鈕。
- **前後端模型列表自動同步（0 扣點唯讀端點）**：
  - 新增 `GET / POST /api/models`（`app/server/model-catalog-helper.mjs`），支援 OpenRouter／Pollinations 免金鑰拉取與其餘供應商依已設定金鑰即時同步，過濾非對話／非生圖模型並提供 10 分鐘 TTL 快取與精選保底清單。
  - 新增 `app/www/model-catalog.js`，無破壞性合併最新模型至 `#modelSelect` 與生圖模型選單，提供「🔄 立即同步最新模型列表」、「自動同步最新模型列表」開關與 `localStorage` 快取。
- **AnimaVN（`v2026.11.30`–`v2026.12.5`，MIT）引擎更新移植**：
  - `line-runner.js` 字素分段防切斷 emoji（`Intl.Segmenter`）。
  - `vn-script.js` `trimPartialVnTag` 串流殘片保護與 XML 閉合標籤解析；`macro-engine.js` 補齊 `{{newline}}` 與 `{{space}}`。
  - 新增 `asset-gate.js` 離屏 `img.decode()` 8 格 LRU 快取與 `visibilitychange` 切頁重解並接線至 `story-art.js`。
  - 新增 `wait-label.js` 等待階段秒數與漸進顏文字提示；`backlog.js` 保留 `model`／`provider`／`latencyMs` 紀錄欄位；`server.js` `POST /api/story` 斷線時以 `AbortController` 立即中止上游請求。

## 驗證

- 目標測試套件：**43/43 PASS**（含新增 `model-catalog-and-animavn-v2026.test.js` 與更新之 `vn-immersion-and-imagegen.test.js`）；完整 ESM 測試除既有環境缺 `jsdom/xhr-sync-worker.js` 之 `claude-mood-cgs.test.js` 外 **253/254 PASS**
- `node --check`：`server.js`、`model-catalog-helper.mjs`、`image-providers-helper.mjs` 全數通過
- 實機 Express 檢查：`GET /api/health`（`capabilities.modelCatalog: true`）與 `GET /api/models?kind=all` 回傳 9 家對話與 6 家生圖清單（HTTP 200）
- `node tools/i18n-check.mjs`：`missingCount: 0`（543/543）；`scan3.ps1`：`TOTAL ISSUES=0`
- `app.asar` 校驗：共 `1,405` 筆，版號 `4.6.65`，內含 `www/app.bundle.js`（`1,040,173 bytes`，SHA256 `BA34B3872CB572044F0791ED8CD5648FD400F25AE99557A15064829866ABB400` 與來源完全一致）、`model-catalog.js`、`asset-gate.js`、`wait-label.js`、`model-catalog-helper.mjs` 與 `AnimaVN` MIT 授權檔；`prune-pack.cjs` 精簡 `7.27 MB`

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.65-x64.exe`
- `187,143,550 bytes`
- SHA256 `5F4E76A88ABFD3167C9B3CCD2B7CEEED068BF42C55A7E0D1EAC76E9903A69383`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
