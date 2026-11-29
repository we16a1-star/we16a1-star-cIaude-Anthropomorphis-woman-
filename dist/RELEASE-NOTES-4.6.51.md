# RELEASE NOTES — v4.6.51

## 本次變更（相對 4.6.50）

- 手機功能優化：共用同步語 51→38 字、情緒描述精簡、`onPrompt` 少一次 `read()`；功能不變、token 消耗降低。
- 新增第三首原創曲 `bgm-ending`《未竟錄的最後一頁》：結局畫面自動切歌，動機完全解決至主音。BGM 共 12 首、21.66 MB（≤25 MB）。
- 每回合 AI 選項固定 5 個、第 6 項自訂輸入。
- 桌面圖示更換為使用者生成版本；四時段場景圖自帶真實頭頂留白，無黑帶。
- 授權檔齊全：`app.asar` 內含 BGM-CREDITS 與兩份 agent-desktop 授權檔。

## 驗證

- ESM **211/211**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- 後端檢查 `tools/backend-check.mjs`：13 OK / 1 WARN / 0 FAIL（唯一 WARN 為 8787 未常駐）
- `app.asar` 1,405 筆，`www/app.bundle.js`、12 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔皆在
- 36 組碰撞檢查失敗 15（量測工具對插畫風格的偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.51-x64.exe`
- 195,647,458 bytes
- SHA256 `C22BC7161E670C32C69CCAD237F02E8DEC5D7DDD5BDFB4AB3EB8C82A56DAED1A`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
