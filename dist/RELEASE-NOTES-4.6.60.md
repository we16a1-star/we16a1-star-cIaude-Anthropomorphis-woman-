# RELEASE NOTES — v4.6.60

## 本次變更（相對 4.6.59）

- **HUD／工具列預設保留**：v4.6.59 的「演出時自動收起 HUD」改為預設關閉；故事播放時 HUD、工具列不再自動消失。
- 若想要自動收起，可到 **設定 →「畫面與 CG」** 勾選「演出時自動收起 HUD（預設關閉）」；偏好存於 `localStorage['claude_novel_story_hud_auto_v1']`，關閉時立即還原 HUD。
- 其餘故事中沉浸保持不變：逐句台詞柔和淡入、旁白關鍵詞聯動場景包（背景＋BGM＋光影）、等待回覆時延續目前場景插圖當背景並顯示「思考中」插圖。
- 沒有任何全域沉浸開關；v4.6.57 的 M 鍵／沉浸鈕已移除。

## 驗證

- ESM **219/219**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- Runtime 驗證：HUD 開關預設 false、開啟後演出才收起、關閉即還原；場景關鍵詞聯動不受影響
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,376 筆，含 `story-immersion.js`、`wait-interlude.js`、15 首 M4A、BGM-CREDITS 與兩份 agent-desktop 授權檔；不含 cinematic 開關、backup-old 排除

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.60-x64.exe`
- 186,512,104 bytes
- SHA256 `4DC225E9E5FD8196FD7EE245BB321F70A2404460A172F3BFB6519C353B54B80E`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
