# RELEASE NOTES — v4.6.58

## 本次變更（相對 4.6.57）

- **移除全域沉浸開關**：v4.6.57 新增的 `M` 鍵與快速列「沉浸」鈕、狀態持久化、`immersion:changed` 事件與音景聯動全部撤銷，程式碼回到 v4.6.56 狀態。
- 移除 `app/tests/story/cinematic-mode.test.js`；`bgm-immersion-adjust.test.js` 恢復原本契約。
- 保留先前所有沉浸底層功能：15 首原創 BGM、環境音、光影粒子、CG／表情、Live2D 風格立繪、故事同步手機、背景靜音、故事中音量調節、等待中插圖轉場鎖、BGM 調整聚焦回饋。

## 驗證

- ESM **217/217**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- `app.asar` 1,375 筆；已確認不含 `cinematic-mode.test.js`，且保留 `vn-immersion.js`、`bgm-immersion-adjust.js`、`wait-interlude.js`、`bg-mute.js`、`vn-quick-volume.js`、15 首 M4A、BGM-CREDITS 與兩份 agent-desktop 授權檔
- 後端檢查：13 OK / 1 WARN / 0 FAIL

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.58-x64.exe`
- 186,508,970 bytes
- SHA256 `B9A790164509F3D4042AC69F8A5F09DAF7CC4975DDA98DEF3E032BCFC1227786`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
- v4.6.57 的沉浸開關已由本版移除，請以本版為準。
