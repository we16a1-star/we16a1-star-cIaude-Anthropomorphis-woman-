# RELEASE NOTES — v4.6.66

## 本次變更（相對 4.6.65）

- **模型目錄自動同步修復與具名帳號隔離**：
  - `app/server/model-catalog-helper.mjs`：自全域 `IMAGE_MODEL_RE` 移除 `turbo`，避免 `gpt-4-turbo`、`gpt-3.5-turbo`、`qwen-turbo` 等聊天模型被誤判為生圖模型（同時保留 Pollinations 獨立歸類）；引入金鑰短雜湊指紋（`keyFingerprint`）作為快取鍵，避免切換具名帳號時命中舊快取。
  - `app/www/app.js`、`app/www/model-catalog.js`：於 `window.__claudeRuntime` 暴露 `getActiveAccountProfile`，`/api/models` 同步請求自動帶上 `accountProfile`；修正強制同步（`force: true`）不被進行中的背景請求吞掉，並於切換 API 帳號後自動更新目錄。
- **生圖管線安全強化與模組修復**：
  - `app/server/server.js`、`app/server/image-providers-helper.mjs`：`POST /api/image` 補齊 `AbortController` 斷線取消機制與 90 秒逾時（含 Gemini SDK `abortSignal`）；NovelAI ZIP 解壓新增 32 MB 防 OOM 上限。
  - `app/www/image-gen-plus.js`、`app/www/image-gen.js`：補上 `GLM娘`（`glm_z`）`mentionsGlasses: true` 標記，避免金絲眼鏡正負向提示詞衝突；修正自訂後端欄位讀取 `#apiBase`、切換女主自動關閉 `#gameMenuCloseBtn`，以及 NovelAI 中轉站網址欄不再於設定變更時誤隱藏。
- **對話回顧（Backlog）元資料全鏈路貫通與等待畫面精修**：
  - `app/server/server.js`、`app/www/app.js`、`app/www/backlog.js`、`app/www/art-plan.css`：`POST /api/story` 回傳 `_meta: { provider, model, latencyMs }` 並與網頁模式同步寫入 `state.history`，於對話回顧（Backlog）顯示模型與耗時膠囊；將 `gift-result` 正確歸類為系統「禮物紀錄」，並補上 `latencyMs` 空值防呆。
  - `app/www/wait-label.js`、`app/www/wait-interlude.js`、`app/www/index.html`：修復首幀秒數錯位與「正在思考」疊字，維持零頂層 `import` 相容 CJS 測試並動態讀取 `window.__waitLabel`。
- **測試環境修復與後端健檢對齊**：
  - 修復本機測試環境 `jsdom` 缺失 `xhr-sync-worker.js` 導致的既有失敗；同步 `tools/backend-check.mjs` 對 `/api/models` 與 25 首原創配樂之驗證。

## 驗證

- 完整 ESM 自動測試：**255/255 PASS**（含 `claude-mood-cgs.test.js`、`backlog.test.js`、`model-catalog-and-animavn-v2026.test.js`、`vn-immersion-and-imagegen.test.js`）
- `node --check`：`server.js`、`model-catalog-helper.mjs`、`image-providers-helper.mjs`、`image-gen.js`、`image-gen-plus.js` 全數通過
- `app/www/app.js`：`7,898` 行（`< 8,000`）；`app/www/app.bundle.js`：`1,041,258 bytes`（SHA256 `287CC9FBC572586EFFA4CB274543E7E7F17A572ADD3A1AF0B66AF3DA9E0761D4`）
- `tools/backend-check.mjs`：**14 OK / 1 WARN / 0 FAIL**；`tools/i18n-check.mjs`：`missingCount: 0`（543/543）；`scan3.ps1`：`TOTAL ISSUES=0`
- `app.asar` 校驗：共 `1,169` 筆，版號 `4.6.66`，內含 `www/app.bundle.js`（`1,041,258 bytes`，SHA256 與來源完全一致）、`model-catalog.js`、`asset-gate.js`、`wait-label.js`、`backlog.js`、`wait-interlude.js`、`model-catalog-helper.mjs` 與 `AnimaVN` MIT 授權檔

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.66-x64.exe`（GitHub Release 附件檔名：`ClaudeNiang-Windows11-Setup-4.6.66-x64.exe`）
- `188,503,450 bytes`
- SHA256 `116E6206448058EC4EE05C68A27F8FD08D7E33BF644D1FD6F3FFB4B42D55B315`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
