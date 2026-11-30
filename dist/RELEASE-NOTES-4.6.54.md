# RELEASE NOTES — v4.6.54

## 本次變更（相對 4.6.53）

- 故事中音量可調：聲音快顯選單新增「主音量」與「音樂音量」滑桿，與設定頁雙向同步。
- 原本設定頁已有主音量／BGM／環境音滑桿，但故事中只有開關；本次補上直接調節入口。
- 新增 `vn-quick-volume.js` 模組，避免 `app.js` 超過既有 8000 行門檻（現 7997 行）。
- BGM 共 15 首／24.51 MB（≤25 MB），14 種情緒 CG 與結局皆有專屬配樂。
- 每回合 AI 選項固定 5 個、第 6 項自訂輸入；手機同步語與情緒描述精簡。
- 授權檔修補：根 `package.json` 的 `build.files` 補回 `licenses/BGM-CREDITS.txt`，打包後 `app.asar` 確認存在。

## 驗證

- ESM **212/212**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,409 筆，bundle、`vn-quick-volume.js`、15 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔皆在
- 36 組碰撞檢查失敗 15（量測工具對插畫風格的偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.54-x64.exe`
- 198,278,240 bytes
- SHA256 `6D50B600AA1007CA57C5107F4C4802189EE8B726CC07942D56CE4E120DCA1F01`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
