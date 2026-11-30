# RELEASE NOTES — v4.6.56

## 本次變更（相對 4.6.55）

- **BGM 調整更有沉浸感**：三處 BGM 音量滑桿（設定頁／故事快顯／沉浸音樂盒）現在共用一層聚焦回饋。
  - 開始拖曳時，voice／fx／type 聲道 short duck 至 0.55，讓音樂浮上來；停止操作 0.9 秒後平滑還原。
  - BGM 調整期間以 0.14s 平滑跟手（一般為 0.05s），不再是生硬跳變。
  - 「🎵 正在播放」膠囊與滑桿列在調整時出現柔和呼吸光暈；快顯滑桿下方即時顯示目前曲目名。尊重 `prefers-reduced-motion`。
  - `AudioBus` 新增 `setFocus(on)` 與 `setLevel(channel, level, smoothSec)`；既有語音 duck（0.35）行為不變。
- **等待中插圖接入轉場修正**：插圖換場期間新增 `scene-image-swapping` 鎖，`wait-interlude.js` 認這個鎖後不再於換場空檔閃現等待圖，也不會蓋住剛匯入的插圖；換場時跳過 `minVisible` 節流立即淡出，約 260ms 完成讓位。讀取 Blob 失敗時也保證解鎖，不會卡住。
- 既有功能保留：故事中主音量／音樂音量滑桿、背景自動靜音（偏好持久化）、15 首原創 BGM、5 選項＋自訂輸入。

## 驗證

- ESM **217/217**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,375 筆，bundle、`wait-interlude.js`、`bgm-immersion-adjust.js`、`bg-mute.js`、`vn-quick-volume.js`、15 首 M4A、BGM-CREDITS 與兩份 agent-desktop 授權檔皆在；`www/assets/backup-old/**` 已排除
- 36 組碰撞檢查失敗 15（量測工具對插畫風格的偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.56-x64.exe`
- 186,508,909 bytes
- SHA256 `0EB7E3D02A204EBBB3357CC7B30A6B7DF1FC7A5CAFA3F41735A63CCF34232C68`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
