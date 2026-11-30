# RELEASE NOTES — v4.6.59

## 本次變更（相對 4.6.58）

故事進行中的沉浸層，**不需要任何開關**，全部自動運作：

- **演出時自動收起 HUD**：逐句播放時 `.game-hud`／`.story-head`／`.story-tool-status`／快速列柔和淡出；句尾或需要操作時浮現。
- **對話呈現更電影感**：每句台詞以 `storyLineIn` 柔和淡入，搭配既有情緒立繪、說話人名牌與英式配音節奏。
- **場景與配樂跟著旁白走**：旁白出現明確關鍵詞（雨／清晨／黃昏／夜／書庫等）時，自動套用對應場景包，連動背景、BGM 與光影；同一場景不重複切換，尊重自訂插圖與 CG。
- **等待回覆不跳出故事**：等待中介畫面在已有場景插圖時仍會出現，改以該插圖作模糊背景、前景顯示「思考中」插圖；回覆到達後無縫接回。
- 新增 `app/www/story-immersion.js`；`wait-interlude.js` 調整場景插圖共存邏輯；`art-plan.css` 新增演出沉浸樣式。明確**沒有**全域沉浸開關（v4.6.57 的 M 鍵／沉浸鈕已於 v4.6.58 移除）。

## 驗證

- ESM **219/219**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- Runtime 驗證：關鍵詞 → `applyScenePack('rainy-night' / 'soft-morning')`；等待背景沿用目前場景插圖、前景為思考圖
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,376 筆，含 `story-immersion.js`、`wait-interlude.js`、15 首 M4A、BGM-CREDITS 與兩份 agent-desktop 授權檔；不含 cinematic 開關、backup-old 排除

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.59-x64.exe`
- 186,510,630 bytes
- SHA256 `A9C420BF4658E0F6E6B544702A17867B35D38A9DD1D7469B21C5D2BF1846B4CF`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
