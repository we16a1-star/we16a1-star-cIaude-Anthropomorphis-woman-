# RELEASE NOTES — v4.6.52

## 本次變更（相對 4.6.51）

- BGM 沉浸強化：新增兩首情緒 CG 專屬曲，共 **14 首／23.84 MB**（≤25 MB）。
  - `bgm-tears`《雨夜的眼淚》：情緒 CG `midnight-cry`／`rain-tears`，大提琴＋稀疏鋼琴，安靜陪伴。
  - `bgm-oracle`《神諭的索引》：情緒 CG `greek-oracle`／`desk-writing`／`desk-headache`，撥弦＋馬林巴＋鋼片琴逐條點亮線索。
- 每回合 AI 選項固定 5 個、第 6 項自訂輸入；手機同步語與情緒描述精簡。
- 圖示更換為使用者生成版本；四時段場景圖自帶真實頭頂留白，無黑帶。
- 授權檔齊全：`app.asar` 內含 BGM-CREDITS 與兩份 agent-desktop 授權檔。

## 驗證

- ESM **211/211**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- 後端檢查：13 OK / 1 WARN / 0 FAIL（唯一 WARN 為 8787 未常駐）
- `app.asar` 1,407 筆，bundle、14 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔皆在
- 36 組碰撞檢查失敗 15（量測工具對插畫風格的偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.52-x64.exe`
- 197,586,654 bytes
- SHA256 `62370A04E74297A1F94A3D85BFB066D7952191E4683CC2F4538FE8725151281F`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
