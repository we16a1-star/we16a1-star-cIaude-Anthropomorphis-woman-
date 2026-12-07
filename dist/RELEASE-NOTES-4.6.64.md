# RELEASE NOTES — v4.6.64

## 本次變更（相對 4.6.63）

- **Galgame 視聽與演出全面升級**：
  - 新增程序化介面與演出音效引擎（`app/www/vn-sfx.js`）：經 `audioBus` 統一輸出 12 種互動與劇情音效並支援開關與音量保存。
  - 新增全角色舞台演出導演（`app/www/gal-director.js`）：實作動態日期／時段／關係升階 Eyecatch 轉場橫幅、好感浮動徽章、全角色立繪微動作＋漫畫情緒氣泡及對話等待游標，全數依即時 AI 結果與狀態動態驅動。
  - 新增 3 首原創無縫循環配樂（`bgm-confession.m4a`《星光下的誓約》、`bgm-tension.m4a`《禁書區的警鐘》、`bgm-ensemble.m4a`《群星茶會》），全數曲庫擴充至 **25 首**（`25.89 MB`）並升級為 **Galgame 音樂鑑賞室**（分類頁籤、頁首紋章與角色縮圖、5 柱律動、即時進度條、`⏮ ▶/⏸ ⏭` 與單曲／順序／隨機連播模式）。
  - 新增 AI 動態結局與回憶紀念明信片收藏冊（`app/www/ending-cards.js`）：自動擷取 AI 即時結語與精彩台詞、支援隨時紀念與一鍵匯出 `1200×675` PNG。
  - 本機高解析渲染兩款 UI 裝飾素材（`ui-music-room-crest.webp` 與 `ui-postcard-frame.webp`）並同步更新 `licenses/BGM-CREDITS.txt`。
- **角色自訂擴充與多角演出**：
  - 雙建卡通道（「多角工作台」＋「角色頁快速建卡」）補齊外觀與服裝、背景與秘密、口癖、喜好禁忌、完整演繹 Prompt、專屬世界觀、主題色盤（`heroine-art.js`）與語音音高／語速微調（`voice-tts.js`）。
  - 為 `GLM娘` 補齊 4 組 `512×512` WebP 差分表情；新增第 14 家網頁 AI 服務 `Google AI Studio`（預設免費模型、`Translate` 停用與 DOM 擷取強化）；修正切換角色立繪首幀偶發空白問題（`portrait-anim.js`）與窄視窗 HUD 簡寫對齊；並將 `web-ai-providers.js`／`ui-zoom-text.js` 自 `app.js` 抽離以維持 `app.js` 在 `7,877` 行。

## 驗證

- 目標回歸測試套件：`15/15 PASS`（`bgm-player.test.js`、`galgame-polish.test.js`、`architecture-refactor.test.js`、`vn-immersion.test.js`）；完整 ESM 測試除既有 `claude-mood-cgs.test.js`（環境缺 `jsdom/xhr-sync-worker.js`）外其餘 `253/254 PASS`
- `node tools/i18n-check.mjs`：`missingCount: 0`（543/543）
- `scan3.ps1`：`TOTAL ISSUES=0`
- Headless Chromium 實機與視覺品管：`4/4` 截圖 **PASS**（音樂鑑賞室、舞台動態與氣泡定位、`1280×820` 與 `1024×768` 明信片彈窗），3 首新 `.m4a` Web Audio 解碼無誤且 `Browser Errors: []`
- `app.asar` 校驗：共 `1,399` 筆，內含 `www/app.bundle.js`（`1,039,522 bytes`，與來源檔位元組及 SHA256 完全一致）、`vn-sfx.js`、`gal-director.js`、`ending-cards.js`、25 首 `.m4a`、`ui-music-room-crest.webp`、`ui-postcard-frame.webp`、`GLM娘` 4 張差分表情及 `licenses/BGM-CREDITS.txt`；`prune-pack.cjs` 精簡 `7.27 MB`

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.64-x64.exe`
- `187,129,461 bytes`
- SHA256 `F0B7A25223A48242FC6D4A41066BBC81B3D70298EFBE690D71B96E50C4D0D5A1`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- `tools/backend-check.mjs` 因本機 Node `v22.14.0` 尚未內建 `node:module` `registerHooks` 匯出而無法直接執行。
