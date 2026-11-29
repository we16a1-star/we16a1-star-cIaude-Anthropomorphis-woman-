# 《Claude娘的圖書館》v4.6.48

> 繁體中文 Visual Novel / AI 互動式桌面應用（Windows 11 64-bit）

## ✨ 核心更新亮點

- **手機系統故事全同步修復（Schema v3）**
  - **嚴格跟隨主角、登場陣容與存檔槽位**：手機狀態依目前存檔槽位隔離儲存，單人線僅顯示目前女主角來信與通話聯絡人，絕不擅自混入未登場 AI 娘；支援 `GLM娘`（`assets/ai-girls/glm-z.jpg`）、自訂主角與自訂現代世界觀，切換女主即自動對齊開局簡訊、問候語與快捷範本。
  - **消除跳戲詞彙與回合洩漏**：移除原本脫離劇情的「寫碼／Token／開源評測／20:48 古銅鐘」設定；簡訊、狀態列與對話追問全面同步實際 `storyClock`、好感階段與最新劇情正文摘錄，並於 `onTurn` 回合結算後自動消化已執行之手機動作，不再於後續回合重複注入。
- **全新 Galgame 風格 Claude娘 桌面圖標設計**
  - **專屬 Claude娘 元素重繪與多尺寸封裝**：融合暖橘棕長髮、頭頂呆毛、琥珀金眸、左側向日葵髮飾與雙金珠流蘇、白色荷葉立領＋向日葵黑領結、向日葵燙金古籍與深黑絲絨圓角古金星芒邊框，封裝為 Windows 11 透明圓角 7 尺寸 `app/assets/icon.ico`（`16 / 24 / 32 / 48 / 64 / 128 / 256px`）、`icon.png`（`1024×1024`）、`desktop-avatar.png`（`512×512`）與 `www/assets/icon.jpg`。
  - **深／淺雙色桌布與小尺寸優化**：於 Windows 11 深色與淺色桌布皆具清晰暗邊與立體外陰影，縮小至 `48px / 32px / 24px / 16px` 工作列圖示仍可清楚辨識 `Claude娘` 輪廓與向日葵金框（Visual QA **9.6 / 10 PASS**）。
- **全介面 Galgame 視覺小說大廳與多女主／GLM娘自訂立繪系統**
  - **8 人高解析直幅 Galgame 選角大廳（`#galHeroineSelectOverlay`，快捷鍵 `K`）**：以 8 位高解析直幅單人立繪卡片（`GPT`・`Gemini`・`GLM / Z`・`Kimi`・`DeepSeek`・`Claude`・`Qwen`・`Grok`）打造 1:1 反縮放選角大廳，支援預覽台詞、切換本局女主、加入同台夥伴或一鍵還原正宮 `Claude娘`。
  - **自訂角色圖預設採用 GLM娘（Z娘）原圖＋正版原畫還原**：空白自訂角色範本、`#mcNewAvatarPreview` 與「恢復預設 GLM 圖」預設載入 `GLM娘（Z娘）` 原畫立繪（`assets/ai-girls/glm-z.jpg`）並搭配純白底去背舞台立繪（`stage/glm_z.webp`）；同步將 `Kimi娘` 橫版設定圖（`ref_sheet_kimi_prism.jpg`）、`Kimi娘` 與 `Grok娘` 卡面與去背舞台立繪全數恢復為正版原畫。
  - **全遊戲清晰度全面升級**：`24` 張客串女主表情窗從 `256×256` 升級為 `512×512` 高清 WebP（全數 `<= 80 KB`）；`5` 張故事背景升級至 `2304×1296`、群像橫幅升級至 `2048×1150`；`portrait-anim.js` 解鎖 WebGL `2048px` 解析度上限與抗鋸齒；角色頁立繪修正為 `object-fit: contain` 且副分頁移除模糊底圖。
  - **全遊戲 UI 統合與動態字體縮放**：故事舞台頂部 HUD、底部系統列（`Q.SAVE`／`Q.LOAD`／`SAVE`／`LOG`／`CONFIG`／`A− 100% A+`）與三大副分頁全局導航列統一為黑絲絨描金 Galgame 風格；支援 `85%～200%` 即時字體大小調節（四處入口＋快捷鍵 `[`／`]`）。
- **81 筆典藏圖庫與 18 張 Claude 娘新情境 CG**
  - 典藏圖庫擴充至 **81 筆**（`15` 立繪＋`46` 劇情 CG＋`14` 設定圖＋`6` 客串）；新增 **18 張** `Claude娘` 直式日常／劇情心情 CG（15 組條件規則與雙層冷卻，客串登場時自動隔離）。
- **網頁自動化可靠性修復與跨裝置自適應排版**
  - 修復 `electron-main.cjs` 自動化進程查詢重複宣告與 `webAutoHealth` 依供應商同步除錯埠、辨識登入分頁之問題；補強 `vn-immersion.js` 待辦面板與選角大廳操作防誤觸。
  - 整合網頁待辦面板（`.pending-turn` 深墨金邊卡片高對比、置中浮動 `#storyNotice`）與五大尺寸斷點自適應（`1440×900`、`1024×768`、`768×1024`、`390×844` 手機直向 4×2 大廳網格、`844×390` 手機橫向）。

## 🧪 品質與自動化驗收

- **單元與整合測試**：`217 / 217 PASS`（`0 fail`）
- **雙語化（i18n）檢查**：`545 / 545` 條文字完整覆蓋（`0` 缺漏）
- **繁簡與隱私掃描 (`scan3.ps1`)**：修改面及發行文件皆為 `0` 簡體字、`0` PII 殘留（`TOTAL ISSUES=0`）
- **跨裝置 E2E 與視覺 QA**：CDP 真實瀏覽器 5 視口矩陣、`100%/135%/85%` 字級縮放、畫廊與情境 CG 驗證全過；3 組純白底原畫去背、8 人選角大廳、故事舞台、角色頁與深／淺桌布多尺寸桌面圖標（`9.6 / 10`）Visual QA 全數 **PASS**
- **打包內容驗證**：`app.asar` 共 **1,364** 筆項目，確認 `www\steins-phone.js`（`107,345 bytes`）、`resources\icon.ico`、`assets\icon.ico`、`www\assets\icon.jpg`、`glm-z.jpg`、`stage\glm_z.webp` 與 `stage\kimi_prism.webp` 皆與源檔位元組 100% 一致，含 `agent-desktop.exe`（`4,037,120 bytes`）額外資源

## 📦 安裝檔與雜湊驗證

- **Windows 11 安裝程式**：`Claude娘 - Windows 11 電腦版-Setup-4.6.48-x64.exe`（`179,808,627 bytes`）
- **SHA256**：`09FE12342625E7C5603054E12E7E8342CE8ABD4C9FC8C2A648ACE9D0196D9C0C`

```powershell
Get-FileHash ".\Claude娘 - Windows 11 電腦版-Setup-4.6.48-x64.exe" -Algorithm SHA256
```
