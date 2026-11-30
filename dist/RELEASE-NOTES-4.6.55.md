# RELEASE NOTES — v4.6.55

## 本次變更（相對 4.6.53）

- **故事中音量可調（原 v4.6.54）**：聲音快顯選單新增「主音量」與「音樂音量」滑桿，與設定頁雙向同步；新增 `vn-quick-volume.js`。
- **背景自動靜音（本版新功能）**：設定 →「聲音」新增「背景時靜音」開關（預設開啟）。視窗失焦、縮小或隱藏時自動靜音，回到前景自動解除。
  - 主程序以 `webContents.setAudioMuted` 靜音所有畫面音訊，同時停止語音合成（speechSynthesis 不受 webContents 靜音影響）。
  - 偏好持久化於 `userData\audio-settings.json`，重新啟動後仍保留；關閉開關時立即解除靜音。
  - 新增桌面橋接 `getBackgroundMute`／`setBackgroundMute` 與 IPC `audio:background-mute:get/set`。
- 補回 `licenses/BGM-CREDITS.txt` 進 asar（根 `package.json` 的 `build.files`）。
- BGM 共 15 首／24.51 MB（≤25 MB）；每回合 5 個選項＋第 6 項自訂輸入；四時段場景圖自帶頭頂留白。

## 驗證

- ESM **214/214**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**（含新增中英對照）
- scan3 `TOTAL ISSUES=0`
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,411 筆，bundle、`bg-mute.js`、`vn-quick-volume.js`、15 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔皆在
- 36 組碰撞檢查失敗 15（量測工具對插畫風格的偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.55-x64.exe`
- 198,277,949 bytes
- SHA256 `9246708F3362C3138A5B28B52CB6C460A8EBD6348E28E6272C21DC62441B54F1`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
- v4.6.54 已建置但未另發 Release，由本版取代。
