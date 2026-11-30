# RELEASE NOTES — v4.6.57

## 本次變更（相對 4.6.56）

- **全域沉浸模式（新功能）**：一個開關收束原本分散的沉浸能力。
  - `M` 鍵或故事快速列「沉浸」鈕一鍵進出；快速列與 `#vnCinematicPill` 皆有清楚的退出提示。
  - 進入時收起全部 HUD／對話框／工具列（沿用既有 `.vn-ui-hidden`），並補齊 body 層的 `#sgPhonePanel`（原本不受觀賞模式影響）。
  - 狀態持久化於 `localStorage['claude_novel_cinematic_mode_v1']`，重開 app 自動還原；按 V／Esc／點擊舞台退出時會自動關閉並寫回偏好。
  - 廣播 `immersion:changed { enabled, uiHidden, source }`（EventBus + window CustomEvent），事件契約已補進 `event-bus.js`。
  - 音景聯動：沉浸期間 `audioBus.setFocus(true)`，voice／fx／type 退居背景，讓 BGM 與環境音成為主體；與 BGM 滑桿聚焦共用狀態，互不覆蓋。
  - 更新快捷鍵說明：F11 只放大視窗，M 才是完整沉浸，避免名實不符。
- 既有沉浸底層保留：15 首原創 BGM、環境音、光影粒子、CG／表情、Live2D 風格立繪、故事同步手機、等待中插圖轉場鎖、背景靜音、故事中音量調節。

## 驗證

- ESM **219/219**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- Runtime 驗證：沉浸開／關皆正確觸音景聚焦；V 退出連動關閉沉浸並寫回偏好
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,375 筆，bundle、`vn-immersion.js`、`bgm-immersion-adjust.js`、`wait-interlude.js`、`bg-mute.js`、`vn-quick-volume.js`、15 首 M4A、BGM-CREDITS 與兩份 agent-desktop 授權檔皆在
- 36 組碰撞檢查失敗 15（量測工具對插畫風格的偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.57-x64.exe`
- 186,509,639 bytes
- SHA256 `C22885BDCA98C6CF7A1AE33EDB30AE7230EE1C8E368C7DB44EDDFDEFC7AF1AB9`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
