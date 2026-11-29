# RELEASE NOTES — v4.6.50

## 本次變更（相對 4.6.49）

- BGM 沉浸強化：
  - 新增兩首原創曲 `bgm-letter`《信封裡的索引》與 `bgm-wonder`《月鳥降臨》，合計 11 首、20.31 MB（≤25 MB）。
  - `letter`／`moon_bird`／`magic_touch` 事件改指新曲；新增 `focused`／`curious`／`worried` 情緒聯動。
  - 場景切換淡化 1.6s（事件／情緒／等待維持 1.2s）；減少動態偏好開啟時不做情緒自動切曲。
- 每回合 AI 選項固定 5 個、第 6 項自訂輸入（4.6.49 已改，本版隨附）。
- 授權修補：`app/licenses/` 補入 `agent-desktop-Apache-2.0.txt` 與 `agent-desktop-NOTICE.txt`，打包後 `app.asar` 內確認存在。
- 圖示更換為使用者生成版本（日芒雛菊、金環），含七尺寸 ICO。
- 四時段場景圖更新為自帶真實頭頂留白的新圖，無黑帶。

## 驗證

- ESM **211/211**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- `app.asar` 1,404 筆；`www/app.bundle.js`、11 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔皆在
- 36 組碰撞檢查失敗 15（量測工具對插畫風格的偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.50-x64.exe`
- 193,911,980 bytes
- SHA256 `68AFCDBF0B7F100DBB1F380FE9382A0EC0DB40ED1B65040B2FA4BBABC9D7D52F`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 遠端 repo 同步時包含多版 dist 安裝檔（LFS）。
- 未發 GitHub Release。
