# 《Claude娘的圖書館》多女主美術建議與補充計畫書（交由 Neon 執行）

> **版本**：2026-11-26 v1　**發包方**：Antigravity　**執行方**：Neon
> **適用基準**：《Claude娘的圖書館》v2.1+（已完成 `Grok娘` 入庫、可切換本局女主角、多女主圖片生成接入）
> **前置參考**：[HANDOFF-NEON-UI美術配樂製作計畫.md](HANDOFF-NEON-UI美術配樂製作計畫.md)

---

## 0. 執行摘要

本補充計畫接續先前的單主角（`Claude娘`）UI／美術／配樂規格，嚴守「**`Claude娘` 為《Claude娘的圖書館》唯一官方預設正宮女主**（獨享 49 張典藏畫冊主體、四階好感度表情窗、完整 11 種情緒差分、四時段主場景與主線劇情 CG）」的核心定位，同時替可臨時體驗替換的 **6 位客串 AI 娘**（`Grok娘`、`GPT娘`、`DeepSeek娘`、`Gemini娘`、`千問娘`、`Kimi娘`）補齊去背舞台立繪、表情窗、畫廊客串分類與互斥防護，共分為 **6 個補充工作包（H1 ～ H6）**。

- **第一批落地（H1 ～ H3）**：表情窗跟隨主角切換（修復切角後臉部錯位 Bug）、`Grok娘` 試點草稿＋QA、客串主題色 UI 點綴。
- **第二批擴充與收尾（H4 ～ H6）**：自研無相依 Chrome Canvas 去背轉檔管線（`process-heroine-art.mjs`＋雙重封閉孔洞／白衣守衛）完成 **全 6 位客串 AI 娘**（`Grok娘`、`GPT娘`、`DeepSeek娘`、`Gemini娘`、`千問娘`、`Kimi娘`）正式透明舞台立繪＋累計 **24 / 24 張** `256×256` WebP 表情窗（Visual QA 全數 PASS）正式入庫；畫廊新增「客串 AI 娘」分類（6/6 `transparent: true`）並徹底解決與 `Claude娘` 典藏立繪之互斥。

---

## 1. 開工前必讀

### 1.1 專案路徑與唯讀規則

| 路徑 | 權限 |
|---|---|
| `c:\Users\shiny\OneDrive\桌面\Claude 娘1113\v2.0-modifications\` | **唯一可寫入區** |
| `c:\Users\shiny\OneDrive\桌面\Claude 娘1113\完整原始碼-G43-v2.1\` | **唯讀參考**，絕不修改 |
| `tools\art-drafts\ART-5\` | **AI 生成草稿暫存區**，需使用者挑圖核准後才可入庫 `app\www\assets\` |

### 1.2 工具路徑（Windows）

- **Node.js**：`C:\Users\shiny\AppData\Local\Programs\nodejs\node.exe`（v22+）
- **Chrome（CDP 實機驗收）**：`C:\Program Files\Google\Chrome\Application\chrome.exe`
- **ESM 測試**：`& "C:\Users\shiny\AppData\Local\Programs\nodejs\node.exe" --test app/tests/story/*.test.js`
- **CJS 測試**：`$env:NODE_PATH="$env:TEMP\opencode\node_modules"` 後逐檔執行 `tests\*.test.cjs`
- **i18n 檢查**：`node tools/i18n-check.mjs`
- **簡體／PII 掃描**：`powershell -NoProfile -ExecutionPolicy Bypass -File tools/artverify/scan3.ps1 -List <清單檔>`
- **圖片轉檔工具**：本機無 `sharp`／`PIL`，改採零外部相依之 [`tools/artverify/process-heroine-art.mjs`](tools/artverify/process-heroine-art.mjs)（Node + 無頭 Chrome Canvas 四邊連通 BFS＋內部封閉純平灰孔洞清除＋`1024×1536`／`256×256` WebP 輸出）。

### 1.3 紅線（任何 WP 皆不可違反）

1. **禁止修改核心受保護檔案**：`app\www\app.js`、`app\www\app.bundle.js`、`app\www\style.css`、`app\www\art-plan.css`、`app\www\album.js`、`app\www\character-portrait.js`、`app\www\ui-en.js`、`assets\backup-old\`、`assets\expressions\` 現有圖檔、唯讀原始碼目錄。
2. **禁止自動打包與發版**：不重新打包 `.exe`、不發布 GitHub Release、不 `commit/push`（除非使用者另行明確授權）。
3. **草稿與正式庫分離**：AI 生成草稿只准放 `tools\art-drafts\ART-5\`，不得在未經使用者挑選確認前覆寫或寫入 `app\www\assets\`。
4. **圖片檢視 Token 衛生**：長對話中不可直接用 `read_file` 讀取 `.png`／`.jpg`／`.webp`；圖片品質檢查一律委派 Visual QA 子代理回傳文字報告。
5. **零簡體中文、零 PII**：所有新增／修改檔案皆使用繁體中文（台灣），`scan3.ps1` 必須維持 `TOTAL ISSUES=0`。
6. **測試相容底線**：保留 `portrait-anim.js` 的 `FACE_DIR`、`resolveExpressionFaceAsset`、`'worried'`、`'tender'` 與 `assets\expressions\` 12 張現有圖檔，`emotion-whitelist-alignment.test.js` 與 `expression-affinity.test.cjs` 必須全綠。

---

## 2. 美術建議總覽（多女主擴充專項）

1. **🔴 表情窗跟女主錯位（已確認之視覺 Bug → 由 H1 修復）**
   - `portrait-anim.js` 寫死讀取 `assets/expressions/`（內含 `Claude娘` 橘髮臉部圖）。當玩家切換成 `Grok娘` 或其他 AI 娘後，點擊立繪（四階好感／摸頭驚訝）或故事情緒差分觸發時，人物頭旁會彈出「Claude娘的橘髮表情窗」。
   - **解法（H1）**：抽象出 `heroine-art.js`（`HEROINE_ART` 註冊表＋路徑解析器），依「當前角色名＋是否有自訂立繪」決定使用哪一套表情圖；若該女主尚無專屬表情套組，安全停用表情窗泡泡，同時完整保留觸碰物理彈跳、星光、愛心與暈眩粒子。

2. **🟠 舞台立繪需製作正式去背透明版**
   - 現有 `assets/ai-girls/*.jpg` 7 張皆為不透明白底。切為主女主時雖透過 `app.js` 的 `removePortraitWhiteBackground()` 即時去背，但對**淺色系長髮與白衣輪廓**存在極高腐蝕或殘留白邊風險（特別是 `GPT娘` 銀白髮＋白中式長裙、`Kimi娘` 銀白微青髮、`Grok娘` 淺金雙馬尾）。
   - **正式舞台立繪規格**（目標目錄：`assets/ai-girls/stage/<id>.webp`）：
     - 解析度約 **1024×1536（2:3 直式）**，膝上或全身構圖，腳部／裙襬下緣自然貼近畫布底緣。
     - **頭頂留白 ≥ 8%**，避免 HUD 上方遮擋或縮放裁切頭冠／呆毛／龍角。
     - 人物位於舞台右側視覺重心、**臉朝左前方（面對玩家與對話框）**、**不可左右鏡像**。
     - 成年女性體型比例，非 NSFW。
     - 既有的正方形／直式 `.jpg` 仍保留於 `avatarPath`，專供晶片列、電話通訊錄與角色卡頭像使用。
     - 新製圖提示詞建議改採 **純淺灰平底（`#E9E9E9`）**，避免純白底造成淺色髮邊緣被過度腐蝕。

3. **🟡 每位 AI 娘需配備「表情窗小套組」**
   - **最低可用配置（4 張）**：`story-daily`（日常）、`happy`（開心）、`story-shy`（害羞／微嗔）、`surprised`（驚訝）。
   - **完整對齊配置（11 張）**：對齊 `portrait-anim.js` `FACES`（`pat`, `happy`, `surprised`, `dizzy`, `story-daily`, `story-proud`, `story-shy`, `story-focused`, `story-curious`, `story-worried`, `story-tender`）。
   - **規格**：比照現有故事差分圖，`256×256 WebP`（品質 90），臉部置中約佔畫面 **60%**，筆觸粗細、眼型與主光源需與對應女主 `avatarPath` 立繪保持一致，存放路徑為 `assets/expressions/heroines/<id>/`。

4. **🟡 畫風一致性與禁止事項守則**
   - 每位女主鎖定 `themeColor` 為主視覺色並搭配兩個固定輔色，以及辨識度高的標誌物件：
     - **Grok娘**：深緋紅 `#D94B64`＋純黑／鎏金；標誌物＝巨型 `X` 雙刃戰斧、黑蝙蝠翼髮飾、小虎牙。
     - **GPT娘**：淡紫灰 `#C9BFE6`＋銀白／素雅白銀紋；標誌物＝象牙白龍角、半透明白翼與龍尾。
     - **DeepSeek娘**：深海藍 `#5E8CE6`＋深海軍藍／純白蕾絲；標誌物＝深藍鯨耳鰭與鯨尾、微笑小藍鯨圍裙。
     - **Gemini娘**：星芒紫 `#9B7EE8`＋夜空藍紫／淡粉；標誌物＝右粉左金異色瞳、左側四角星髮飾、漸層貓耳貓尾。
     - **千問娘**：青花藍 `#6985DF`＋青花白瓷／素白；標誌物＝青花山水摺扇、六角三葉徽章貝雷帽。
     - **Kimi娘**：月影銀藍 `#A9B6E8`＋藏青／鋼琴白；標誌物＝晶透三稜鏡、五線譜鋼琴裙、「K•」手札。
   - **共同禁止事項**：絕不無故加上眼鏡（`NO GLASSES`）、絕不混入其他 AI 娘的髮飾／武器／尾巴特徵、絕不出現文字、浮水印或對話框。

5. **🟢 UI 主題色點綴（→ 由 H3 實作）**
   - 沿用 `CHARACTER_TEMPLATES` 已定義好的 `themeColor`，切換女主時設定 `--heroine-accent` 並標記 `body[data-heroine-accent="1"]`，替對話名牌 `#dialogueName` 底線、生圖面板橫幅 `.api-img-heroine-banner` 邊框與選中晶片 `.heroine-chip.is-active` 邊框加上柔和主題色。
   - **嚴禁改變文字前景色**：確保日間羊皮紙與夜間深色書庫介面下的對比度永遠維持安全範圍。

6. **🟢 後續待辦項目（不在本輪實作範圍，待決策拍板）**
   - 每位 AI 娘製作 **1 張專屬招牌劇情 CG**（橫式 `16:9` 優先）。
   - 相簿擴充「AI 娘」分類頁籤（**相依前提**：需先解決 `claude_novel_gallery_portrait_v1` 與多女主切換之間的覆寫互斥）。
   - 評估是否為 6 位 AI 娘製作完整「四階好感度表情窗」（目前僅 Claude 娘專屬使用）。

---

## 3. 補充工作包規格與執行狀態（H1 ～ H6）

| 編號 | 項目 | 狀態 | 說明 |
|---|---|---|---|
| **H1** | 表情窗跟隨主角切換 | **已完成** | 建立 `app/www/heroine-art.js`；串接 `multi-char-system.js` 與 `portrait-anim.js`，依角色專屬套組切換表情窗，自建角無套組時安全停用表情窗 |
| **H2** | Grok娘試點美術草稿＋QA | **已完成** | 5 張草稿產出於 `tools/art-drafts/ART-5/grok_vampaxe/` 並通過 Visual QA 5/5 PASS |
| **H3** | 客串角主題色 UI 點綴 | **已完成** | `applyHeroineAccent` 監聽 `heroine:changed` 設定 `--heroine-accent`，`claude-editorial.css` 僅調底線與邊框（不改文字前景色） |
| **H4** | 正式去背舞台立繪工具鏈＋Grok娘入庫 | **已完成（Grok娘已入庫）** | 建置 `tools/artverify/process-heroine-art.mjs`；`grok_vampaxe.webp`（1024×1536 透明 WebP，207,642 bytes）＋4 張 `256×256` 表情窗複驗全數 PASS 入庫；`multi-char-system.js` 保留透明通道並優先讀取 `stagePortrait` |
| **H5** | 其餘 5 位客串 AI 娘草稿補完與轉檔入庫 | **已完成（全 6 位 6/6 舞台＋24/24 表情上線）** | `GPT娘`、`DeepSeek娘`、`Gemini娘`、`千問娘` 與 `Kimi娘`（經 Google AI Pro Flow `nano2` 0 扣點補齊 `surprised`＋含鞋全身 `stage-full`）全套 6 位客串 AI 娘皆已 Visual QA PASS 正式入庫；`h5-gflow-generate.mjs --dry-run` `pendingCount: 0` |
| **H6** | 畫廊「客串 AI 娘」分類＋互斥修復 | **已完成（6 位皆透明去背；招牌 CG 待決策）** | `art_gallery.json` 保留全 49 張 `Claude娘` 典藏圖並新增 6 筆 `guests` 客串條目（全設 `transparent: true`）；`art-gallery-ui.js` 新增「客串 AI 娘」分類頁籤，並解決套用 `Claude娘` 典藏立繪與切換客串角之間的人名／人設互斥問題 |

### H2／H4／H5 實作與 QA 摘要
- **H4 ～ H5 全員達標**：於 `process-heroine-art.mjs` 導入雙重孔洞／白衣邊界守衛，並搭配 Pro Flow `nano2`（0 扣點）補齊 `Kimi娘` 最後 2 張，6 位客串角色 `1024×1536` 透明舞台 WebP 與 24 張 `256×256` 表情窗複驗全數 **Visual QA PASS** 入庫。

---

## 4. 驗收標準

1. **語法與結構**：`node --check` 通過所有 `.js`；`claude-editorial.css` 大括號完全平衡。
2. **單元／整合測試**：`app/tests/story/*.test.js` 零失敗（含新增 `heroine-art.test.js`）；CJS 測試維持通過（重點確認 `tests/expression-affinity.test.cjs` 無退步）。
3. **語系與文字安全**：`tools/i18n-check.mjs` `missingCount: 0`；`tools/artverify/scan3.ps1` `TOTAL ISSUES=0`。
4. **實機 CDP 驗證**：
   - `verify-heroine-art.mjs`（驗收 H1 表情窗切換＋H3 `--heroine-accent` 套用／還原＋零 console/page 錯誤）。
   - `verify-heroine-imagegen.mjs`（回歸確認多女主生圖接入依舊 exit 0）。

---

## 5. 需要使用者拍板的決策點

| 編號 | 決策主題 | 選項與建議 |
|---|---|---|
| **D-H1** | 表情窗與立繪後續補完範圍 | **已完成**：6/6 客串角色（`Grok娘`、`GPT娘`、`DeepSeek娘`、`Gemini娘`、`千問娘`、`Kimi娘`）透明舞台立繪與 24/24 張核心表情窗全數入庫上線 |
| **D-H2** | AI 生成資產審核 | 本輪入庫資產（`Grok娘` 全套與 5 位客串 9 張表情窗）皆經 Visual QA 複驗 PASS 才寫入 `assets/`；若需改採外部重繪，以同檔名替換 WebP 即可 |
| **D-H3** | 四階好感度表情定位 | **已定案**：維持 **`Claude娘` 唯一專屬**（程式碼強制 `isClaudeSet: false` 隔離所有客串 AI 娘），確保正宮獨佔主線待遇與成本可控 |
| **D-H4** | 畫廊「客串 AI 娘」分類 | **已落地**：畫廊保留完整 49 張 `Claude娘` 典藏圖並新增 `guests` 客串分類頁籤，且自動處理與 `claude_novel_gallery_portrait_v1` 之間的狀態互斥 |

---

## 6. 完成定義（Definition of Done）

- 本輪 H1 ～ H3 所有程式與文件均已寫入 `v2.0-modifications\`，無觸及任何紅線檔案。
- 草稿產出僅停留於 `tools/art-drafts/ART-5/` 並附完整 `QA.md`，不提前覆寫或塞入 `app/www/assets/`。
- 全套測試、`i18n-check`、`scan3.ps1` 與兩支無頭 Chrome CDP E2E 腳本皆實際跑過並留存實測數據於 `CHANGES.md` 與 `NEON-WORKLOG.md`。
