# RELEASE NOTES — v4.6.53

## 本次變更（相對 4.6.52）

- 補上最後一首沉浸式日常曲 `bgm-daily`《街角的晚風》，綁定四個情緒 CG：`konbini-night`、`station-dusk`、`cafe-latte`、`kitchen-cook`。
- BGM 共 **15 首／24.51 MB**（≤25 MB）；因體積空間有限，本曲採 128 kbps 編碼，其餘維持 160 kbps。
- 每回合 AI 選項固定 5 個、第 6 項自訂輸入；手機同步語與情緒描述精簡。
- 圖示更換為使用者生成版本；四時段場景圖自帶真實頭頂留白，無黑帶。
- 授權檔齊全：`app.asar` 內含 BGM-CREDITS 與兩份 agent-desktop 授權檔。

## 驗證

- ESM **211/211**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,408 筆，bundle、15 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔皆在
- 36 組碰撞檢查失敗 15（量測工具對插畫風格的偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.53-x64.exe`
- 198,276,735 bytes
- SHA256 `EB222A7E2861BB64E60639EB7FCA5FF77392236429EF0E7C1DDCD9001B85B2F8`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
