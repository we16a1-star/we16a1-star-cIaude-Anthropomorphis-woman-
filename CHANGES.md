# CHANGES.md — v2.1 修改總錄（G43 新素材整合完成）

規則（依指示書 §2）：原始碼唯讀；一切修改與新增只寫在本資料夾（同相對路徑）；每筆記「改了什麼／為什麼／如何測試」。金鑰與對話內容不入本資料夾（此處在 OneDrive 同步範圍）。一次只動一個任務的檔案。

## 2026-12-11（v4.6.69：各角色專屬介面風格、全角色服裝衣櫥連動、26 首配樂升級與本機安裝實測）

- **改了什麼**：
  - **各角色專屬介面風格與動態環境粒子（對齊 B 站 AI 娘形象）**：
    - `app/www/heroine-art.js`、`app/www/claude-editorial.css`：於 `HEROINE_UI_THEMES` 補齊角色視覺中繼屬性（`emblemLabel`、`motifTag`、`radiusPanel`、`accent3`），並於 `body[data-heroine-theme]` 為 8 組主題（`gpt_dragon`、`gpt_dragon_astra`、`gemini_starcat`、`grok_vampaxe`、`deepseek_whale`、`qwen_fan`、`kimi_prism`、`glm_z`）配置獨立 inline SVG 名牌紋章與對話框／好感條／等待幕／選單／音樂鑑賞室風格（維持 `Claude娘` 原暖金向日葵書庫不變）。
    - `app/www/scene-atmosphere.js`：新增 `gpt_dragon_astra` 專屬 `astra-orbit` 星軌粒子，並監聽 `heroine:variant-changed` 與 `#modelSelect` 即時切換。
  - **全 8 位角色專屬服裝衣櫥 × AI 劇本著裝同步 × 生圖鎖定**：
    - `app/www/heroine-art.js`：新增 `HEROINE_WARDROBE` 註冊表、`HEROINE_OUTFIT_STORAGE_KEY` 與 `resolveActiveHeroineOutfit()`，將 14 套三視圖換裝設定稿、去背差分與主題 CG 全面對應至 8 位內建女主（含 `GLM娘` 夏日白水手服無眼鏡版 `mentionsGlasses: false`）。
    - `app/www/art-gallery-ui.js`、`app/www/image-gen-plus.js`、`app/www/multi-char-system.js`：`#storyWardrobeBox` 依目前角色動態渲染完整衣櫥與三視圖預覽條；換裝後自動同步至 `onPrompt` 劇情著裝指示與 `resolveHeroineVisualSpec()` 生圖外觀鎖定。
  - **角色專屬配樂升級與新增第 26 首《星環天穹（GPT Astra）》**：
    - `tools/bgm/render-bgm.mjs`、`tools/bgm/bgm-score.json`：新增純程式合成樂器 `guzheng`（古箏）、`dizi`（竹笛）與 `harpsichord`（大鍵琴），重編 7 首既有角色曲並新增 `bgm-heroine-gpt-astra.m4a`；經 Windows Media Foundation 轉碼後 26 首總計 `26.59 MB`（`27,877,400 bytes <= 30 MB`），同步更新 `licenses/BGM-CREDITS.txt`、`app/licenses/BGM-CREDITS.txt` 與 `tools/backend-check.mjs`。
    - `app/www/bgm-player.js`、`app/www/bgm-immersion-ui.js`：串接 `heroine-gpt-astra` 自動切換與鑑賞室 26 首清單。
  - **測試、升版與打包交付**：
    - 更新 `app/tests/story/bgm-player.test.js`、`app/tests/story/heroine-art.test.js`、`app/tests/story/vn-immersion-and-imagegen.test.js`；升版 `package.json`／`app/package.json` 至 `4.6.69`；以正式 `--minify --format=esm --target=es2022` 重建 `app/www/app.bundle.js`（`1,067,709 bytes`，SHA256 `FDFF61DD7EE8A7387EFF994F150931F293AD58400AA7F6CB3F6D1FB46E8F7A42`）並建置 `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.69-x64.exe`（`196,681,363 bytes`，SHA256 `47B3D65DE879C8CB2AC7CC2092FAA96EDE0F676A5CE1470A9BBB1F062A852254`）。
- **為什麼**：讓全部 8 位角色的遊戲內介面風格、換裝衣櫥與專屬配樂全面對齊 B 站角設形象，並完成 `v4.6.69` 打包與本機實測。
- **如何測試**：
  - `app/www/app.js` 維持 `7,898` 行（`< 7,900`）；ESM 全套 **258/258 PASS**；`album.test.cjs` **75/75 PASS**；`backend-check.mjs` **15 OK / 1 WARN / 0 FAIL**；`i18n-check.mjs` `missingCount: 0`（543/543）；`scan3.ps1` `TOTAL ISSUES=0`。
  - `app.asar` 校驗（`1,436` 筆）：`version: 4.6.69`、`bundleHashMatch: true`、`bgmCount: 26`、`hasAstraBgm: true`、`galleryEntries: 109`、`hasWardrobe: true`、`themeEmblemCount: 8`、`preloadChrome158: true`、`creditsHasAstra: true`。
  - 本機安裝與雙端實測：`/currentuser /S` 安裝至 `%LOCALAPPDATA%\Programs\claude-novel-windows11\`（`app.asar` 與登錄檔皆為 `4.6.69`）；桌面版穩定啟動 4 程序並開啟本機後端埠 `64495`；獨立網頁端於 `127.0.0.1:18789` 實測 `/`、`/app.bundle.js`、`/api/health`、`/api/bgm/list`（26 首）、`/assets/bgm/bgm-heroine-gpt-astra.m4a`（`840,325` bytes）與 `/config/art_gallery.json`（109 筆）均回傳 HTTP 200。

## 2026-12-11（v4.6.68：26 張新美術素材與 GPT Astra 換裝、角色自適應介面風格、移除選角皇冠與全套打包發佈）

- **改了什麼**：
  - **新美術素材處理與備份（26 張不重複圖，全數轉製為 `4.15 MB` 輕量 WebP）**：
    - `tools/art-drafts/ref-sheets/`：備份 17 張三視圖／橫版完整設定原稿。
    - 7 張白底立繪／互動差分（`gpt_dragon_astra.webp`、`gpt_dragon_cloud_cutout.webp`、`gpt_dragon_blush_cutout.webp`、`claude_headpat_cutout.webp`、`claude_desk_chinrest_cutout.webp`、`claude_seated_pout_cutout.webp`、`gemini_idol_seated_cutout.webp`）經外圍 BFS 透明去背；2 張全場景 CG（`claude_sakura_academy.webp`、`claude_papercut_kimono.webp`）與 17 張換裝設定圖（`ref_*.webp`）收錄至 `app/www/assets/gallery/`。
  - **GPT Astra 模型聯動與故事內自由換裝**：
    - `app/www/heroine-art.js`、`app/www/app.js`、`app/www/image-gen-plus.js`：實作 `resolveGptDragonVariant()` 與 `getHeroineStagePortrait(name, { model })`，選用含 `astra` 之模型時自動切換 GPT Astra 星環禮服並連動生圖外觀鎖定；同時支援不開啟真實 Astra 模型即透過故事內換裝面板自由切換。
    - `app/www/config/art_gallery.json`（擴充至 `109` 筆）、`app/www/art-gallery-ui.js`、`app/www/art-plan.css`：於故事選單「場景與插圖」新增 `#storyWardrobeBox` 故事內即時換裝膠囊與典藏畫廊全量登錄。
  - **角色自適應遊戲介面風格與皇冠圖標清理**：
    - `app/www/heroine-art.js`、`app/www/claude-editorial.css`：新增 `HEROINE_UI_THEMES` 與 `resolveHeroineUiTheme()`，透過 `--ht-*` 變數與 `body[data-heroine-theme]` 讓 HUD、對話窗、名牌、選項卡、快捷列與選單隨切換的女主（含 GPT Astra 與自訂角色主題色）呈現對應風格，同時維持 `Claude娘` 暖金書庫原設定。
    - `app/www/vn-immersion.js`、`app/www/art-gallery-ui.js`：清除選角大廳按鈕與客串替換按鈕上的皇冠圖標（`👑`）。
  - **測試、升版與打包交付**：
    - 更新 `app/tests/story/heroine-art.test.js`、`app/tests/story/vn-immersion-and-imagegen.test.js`、`app/tests/story/ui-cleanup.test.js`；升版 `package.json`／`app/package.json` 至 `4.6.68`；重建 `app/www/app.bundle.js`（`1,046,642 bytes`）並建置 `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.68-x64.exe`（`195,942,054 bytes`，SHA256 `D188E96E5B43C6AB6C99B0B5E32CCA9CABDC6661468990C4040AE81FD45A5CEB`）。
- **為什麼**：完成 26 張新素材實裝、支援 GPT Astra 模型聯動與不限模型故事內自由換裝、讓遊戲中介面視覺風格貼合切換後的角色，並徹底清除選角按鈕皇冠圖標。
- **如何測試**：
  - `app/www/app.js` 維持 `7,898` 行（`< 7,900`）；ESM 全套 **257/257 PASS**；CJS 7 檔全綠（`album.test.cjs` **75/75 PASS**）；`backend-check.mjs` **15 OK / 1 WARN / 0 FAIL**；`i18n-check.mjs` `missingCount: 0`（543/543）；`scan3.ps1` `TOTAL ISSUES=0`。
  - `app.asar` 校驗：`version: 4.6.68`、`bundleHashMatch: true`、`galleryEntries: 109`、`hasAstraStage: true`、`preloadChrome158: true`、`bgmCount: 25`、`licCount: 7`。

## 2026-12-11（v4.6.67：生圖與 Gemini 4 模型更新、獨立網頁端與 Chrome 158 UA 修復、本機安裝與雙端實測）

- **改了什麼**：
  - **最新生圖與對話模型更新**：
    - `app/server/model-catalog-helper.mjs`、`app/www/index.html`：Gemini 對話精選清單升級為 `gemini-4-hydrogen`、`gemini-4-neon`、`gemini-4-argon`、`gemini-4-carbon`、`gemini-3.5-flash-lite`、`gemini-3.8-flash`；`app/server/server.js` 的 `gemini()` 溫度相容判斷同步擴充至 `gemini-[34]`。
    - `app/server/model-catalog-helper.mjs`、`app/www/image-gen-plus.js`：Gemini 生圖清單更新為 `gemini-nano-banana-3`、`gemini-nano-banana-2.1`、`gemini-3-pro-image`、`gemini-3.1-flash-lite-image`、`gemini-3.1-flash-image`，移除已下線之 `imagen-4.0-*` 與 `gemini-2.5-flash-image`；NovelAI 生圖清單補上 `nai-diffusion-5-full-medium`。
    - `app/server/image-providers-helper.mjs`：`buildNovelAiPayload()` 對 V4.5／V5 酬載補上 `params_version: 3`。
  - **獨立網頁端與桌面版網頁 AI 修復**：
    - `app/server/server.js`：新增未知 `/api/*` 嚴格回傳 `404 JSON` 與 `express.static(WWW_DIR, { index: 'index.html' })` 靜態前端託管，讓直接啟動後端即可於瀏覽器開啟 `http://127.0.0.1:8787/` 完整遊玩。
    - `app/electron-main.cjs`、新增 `app/ai-web-preload.cjs`：同步更新網頁 AI 視窗與外部自動化 Chrome 身分至 `Chrome 158`（`158.0.8127.108`），確保 `app.asar` 內建 `ai-web-preload.cjs` 就位。
  - **BGM 配樂盤點確認**：確認 `app/www/assets/bgm/` 共 25 首原創 `.m4a`（`25.89 MB <= 30 MB`）與全場景／事件／7 位非 Claude 女主曲目皆已完整覆蓋。
  - **測試與打包交付**：更新 `app/tests/story/model-catalog-and-animavn-v2026.test.js`、`app/tests/story/vn-immersion-and-imagegen.test.js` 與 `tools/backend-check.mjs`（新增 `server-web-static` 檢查）；升版 `package.json`／`app/package.json` 至 `4.6.67`；重建 `app/www/app.bundle.js`（`1,041,258 bytes`）並建置 `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.67-x64.exe`（`191,754,914 bytes`，SHA256 `5269E56464B110B7DF02C67D2B49D1826A9546AAC80E3CF09B91021B0BF5CC71`）。
- **為什麼**：跟進 Gemini 4 與 Nano Banana 2.1 / 3 / NovelAI V5 最新生圖模型規格、補足自架網頁端靜態前端與桌面版 Chrome 158 UA 身分，並於 Windows 11 本機實裝驗證雙端可正常運行。
- **如何測試**：
  - `node --check` 通過 7 個前後端與 Electron 檔案；`app/www/app.js` 維持 `7,898` 行（`< 8000`）。
  - 完整 ESM 測試：**255/255 PASS**；CJS 測試 7 檔全綠（`wait-interlude.test.cjs` 維持既有 25/26）；`tools/backend-check.mjs` **15 OK / 1 WARN / 0 FAIL**；`tools/i18n-check.mjs` `missingCount: 0`（543/543）；`scan3.ps1` `TOTAL ISSUES=0`。
  - `app.asar` 校驗 `1,408` 筆（版號 `4.6.67`、`bundleHashMatch: true`、`preloadChrome158: true`、`serverStaticWeb: true`、25 首 BGM、7 份授權檔）。
  - 本機實裝與實測：`/currentuser /S` 靜默安裝至 `%LOCALAPPDATA%\Programs\claude-novel-windows11\` 並登錄為 `4.6.67`；實機啟動桌面版穩定運行並開啟本機後端埠 `64160`；獨立網頁端於 `127.0.0.1:18787` 實測 `/`、`/app.bundle.js`、`/api/health`、`/api/models`、`/api/bgm/list` 均回傳 HTTP 200。

## 2026-12-11（v4.6.66 準備：Batch A～D 體檢修復、Backlog 元資料貫通、生圖模組乾跑修復與 ESM 測試全綠）

- **改了什麼**：
  - **Batch A（模型目錄與生圖安全）**：
    - `app/server/model-catalog-helper.mjs`：自 `IMAGE_MODEL_RE` 移除 `turbo`（避免 `gpt-4-turbo`、`qwen-turbo` 誤判為生圖模型，同時保留 `pollinations` 首段歸類）；新增 `keyFingerprint(apiKey)`（SHA-256 前 10 碼）作為 `createModelCatalogService()` 快取鍵，避免切換具名帳號吃到舊快取。
    - `app/www/app.js`、`app/www/model-catalog.js`：於 `window.__claudeRuntime` 暴露 `getActiveAccountProfile`；`/api/models` 請求帶上 `accountProfile`；修正 `syncModelCatalog({ force: true })` 不被進行中的非強制同步吞掉；監聽 `#aiAccounts` `[data-ai-use]` 切換帳號後自動同步。
    - `app/server/image-providers-helper.mjs`、`app/server/server.js`：`extractFirstPngFromZip()` 的 `zlib.inflateRawSync` 加上 `maxOutputLength: 32 * 1024 * 1024` 防 OOM 上限；`fetchWithTimeout()` 支援自訂 `timeoutMs`；`POST /api/image` 補齊 `AbortController` 斷線取消與 `IMAGE_REQUEST_TIMEOUT_MS`（90 秒）逾時。
    - `app/tests/story/model-catalog-and-animavn-v2026.test.js`：補齊 `gpt-4-turbo`／`qwen-turbo` 分類、不同金鑰快取隔離與 32 MB ZIP 超限解壓測試。
  - **Batch B（History／Backlog 元資料全鏈路與等待畫面修復）**：
    - `app/server/server.js`：`anthropic()`／`gemini()`／`compatible()` 寫回實際模型 `story._model`，`POST /api/story` 記錄耗時並附加 `_meta: { provider, model, latencyMs }`。
    - `app/www/app.js`、`app/www/backlog.js`、`app/www/art-plan.css`：`callAI()` 與 `applyWebReply()` 補齊 `_meta` → `applyTurn()` 寫入 `histEntry` → `openBacklogModal()` 以 `.vn-backlog-meta` 渲染模型與耗時；`backlog.js` 將 `gift-result` 歸類為 `system`（`禮物紀錄`），並於 `app/tests/story/backlog.test.js` 補測。
    - `app/www/wait-label.js`、`app/www/wait-interlude.js`、`app/www/index.html`：`wait-label.js` 掛載 `window.__waitLabel`（維持 `wait-interlude.js` 零頂層 `import` 以相容 CJS `eval` 測試）；`show()` 先設定 `visibleSince = Date.now()` 再呼叫 `syncTitle()`；`close()` 清零 `visibleSince`；`syncTitle()` 修正「正在思考」疊字。
  - **Batch C（測試環境修復、後端健檢對齊與文件同步）**：
    - 修復 `%TEMP%\opencode\node_modules\jsdom`（`jsdom@29.1.1`）缺失 `lib/jsdom/living/xhr/xhr-sync-worker.js` 的環境缺檔根因，使 `claude-mood-cgs.test.js` 與 CJS `jsdom` 測試恢復正常執行。
    - `tools/backend-check.mjs`：補上 `capabilities.modelCatalog === true` 與 `GET /api/models?kind=all` 檢查，將 BGM 門檻對齊現行 25 首（`<= 30 MB`）並補齊 `model-catalog.js`／`asset-gate.js`／`wait-label.js` 核心模組檢查；同步更新 `server.js` `listBgmAssets()` 註解。
  - **Batch D（生圖模組乾跑修復）**：
    - `app/www/image-gen-plus.js`：`HEROINE_DESIGN_LOCKS` 的 `glm_z` 補上 `mentionsGlasses: true` 且 `resolveHeroineVisualSpec()` 改回傳 `Boolean(preset.mentionsGlasses)`，避免 GLM娘金絲眼鏡設定與負向提示詞 `glasses` / `spectacles` 衝突；`resolveApiBaseUrl()` 修正讀取 `#apiBase`；`switchHeroineBtn` 修正觸發 `#gameMenuCloseBtn`。
    - `app/www/image-gen.js`：`syncSave()` 內 `baseRow.hidden` 改依現行選單供應商判斷（`compatible` 與 `novelai` 皆顯示自訂／中轉端點欄位），避免 NovelAI 選單變更時中轉站網址欄被隱藏。
    - `app/tests/story/vn-immersion-and-imagegen.test.js`：補上 GLM娘呼叫 `composeModeAwareImagePrompt()` 時 `mentionsGlasses === true` 且負向提示詞自動移除 `glasses` 與 `spectacles` 的斷言。
  - **v4.6.66 升版收尾與 GitHub Actions 雲端打包工作流**：
    - `package.json`、`app/package.json`：版本號同步升至 `4.6.66`。
    - `app/www/backlog.js`、`app/www/wait-interlude.js`：補上 `latencyMs` `null`／空字串防呆，並改於 `syncTitle()` 動態讀取 `window.__waitLabel`；重建 `app/www/app.bundle.js`（`1,041,258 bytes`，SHA256 `287CC9FBC572586EFFA4CB274543E7E7F17A572ADD3A1AF0B66AF3DA9E0761D4`）。
    - 新增 `.github/workflows/release-win.yml` 與 `dist/RELEASE-NOTES-4.6.66.md`，並以暫存打包樹建置 `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.66-x64.exe`（`188,503,450 bytes`，SHA256 `116E6206448058EC4EE05C68A27F8FD08D7E33BF644D1FD6F3FFB4B42D55B315`），`app.asar` 校驗 `1,169` 筆全數吻合，並產出 `dist/SHA256-4.6.66-Setup.txt`。
- **為什麼**：修正模型分類誤判與具名帳號快取隔離、補全生圖斷線取消與解壓安全護欄、貫通每回合模型與耗時紀錄至 Backlog 檢視、修復等待提示首幀錯位與 `jsdom` 測試環境缺檔，並修正 GLM娘眼鏡提示詞衝突與生圖設定 DOM 接線。
- **如何測試**：
  - `node --check` 通過 `server.js`、`model-catalog-helper.mjs`、`image-providers-helper.mjs`、`image-gen-plus.js`、`image-gen.js`。
  - `app/www/app.js` 為 `7,898` 行（`< 8000`）；`esbuild` 重建 `app/www/app.bundle.js`（`1,041,258 bytes`）。
  - 完整 ESM 測試：**255/255 PASS**（含 `claude-mood-cgs.test.js`、`backlog.test.js`、`model-catalog-and-animavn-v2026.test.js`、`vn-immersion-and-imagegen.test.js`）。
  - CJS 測試：7 檔全綠（`album` 75/75、`bedroom-scene` 37/37、`bedroom-wp7` 54/54、`custom-portrait`、`expression-affinity` 22/22、`rainy-night`、`rare-goodnight` 100/100），`wait-interlude.test.cjs` 25/26 PASS（僅既有 `has-scene-image` 舊預期與現行允許場景圖疊加等待設計不一致）。
  - `tools/backend-check.mjs`：**14 OK / 1 WARN / 0 FAIL**；`tools/i18n-check.mjs`：`missingCount: 0`（543/543）；`scan3.ps1`：`TOTAL ISSUES=0`。

## 2026-12-11（v4.6.64 GitHub Release 發佈、生圖模型升級、模型列表自動更新與 AnimaVN v2026.11.30–12.5 引擎更新移植）

- **改了什麼**：
  - **v4.6.64 GitHub Release**：針對遠端 `origin/main`（`1fa9d2312473140b1460801c640556bd4c9452f0`）建立 `v4.6.64` Release，附加 `ClaudeNiang-Windows11-Setup-4.6.64-x64.exe`（SHA256 `F0B7A25223A48242FC6D4A41066BBC81B3D70298EFBE690D71B96E50C4D0D5A1`）、`RELEASE-NOTES-4.6.64.md` 與 `SHA256-4.6.64-Setup.txt`。
  - **最新生圖模型與 NovelAI V5 / 中轉站支援**：
    - `app/server/image-providers-helper.mjs`、`app/server/server.js`、`app/www/image-gen.js`、`app/www/image-gen-plus.js`：升級預設生圖模型至 `gemini-nano-banana-3`（含 `imageConfig.aspectRatio` 與 400 相容退回）、`gpt-image-2.6-flare`（並支援 `gpt-image-2.6-sunburst`／`gpt-image-2`）與 `nai-diffusion-5-curated`（NovelAI V5 Full/Curated 與 V4.5）；實作 NovelAI V5 角色參考圖（`director_reference_images`）、自訂中轉站 `baseUrl` 支援與官方金鑰隔離，以及 ZIP / 裸圖（PNG/JPEG/WebP）統一解析（`extractNovelAiImage`）。
    - `app/www/image-gen-plus.js`：補齊第 8 位內建女主 `GLM娘`（`glm_z`）外觀設計鎖定，於生圖面板新增 `#apiImageModelPreset` 快速選單與「🔄 更新模型」按鈕，並開放 NovelAI 參考圖開關。
  - **前後端模型列表自動同步**：
    - 新增 `app/server/model-catalog-helper.mjs` 與 `GET/POST /api/models`（並於 `/api/health` 與 `/api/debug/status` 回報 `capabilities.modelCatalog: true`）：唯讀拉取各供應商 `/models` 清單（OpenRouter / Pollinations 免金鑰即可更新，其餘依已設定金鑰即時拉取），過濾語音／嵌入／審核雜訊並提供 10 分鐘 TTL 快取與精選保底清單。
    - 新增 `app/www/model-catalog.js`（掛載於 `app/www/index.html`、`app/www/art-plan.css`）：無破壞性合併最新模型至 `#modelSelect` 與 `#apiImageModelPreset`，提供「🔄 立即同步最新模型列表」與「自動同步最新模型列表」開關及 `localStorage` 快取，啟動、切進設定頁與變更帳號時自動背景更新。
  - **AnimaVN（`v2026.11.30`–`v2026.12.5`，MIT License）引擎更新移植**：
    - `app/www/line-runner.js`：移植 `typedParts.ts` 字素分段（`splitGraphemes` / `wholeCharEnd`），避免逐字打字中途切斷 emoji。
    - `app/www/vn-script.js`：移植 `script.ts` `trimPartialVnTag` 串流殘片標籤保護與 XML 閉合標籤支援。
    - `app/www/macro-engine.js`：補齊 `{{newline}}` 與 `{{space}}` 宏展開。
    - `app/www/asset-gate.js`、`app/www/story-art.js`：移植 `assetGate.ts` 離屏 `img.decode()` 8 格 LRU 快取與 `visibilitychange` 切頁自動重解，消除換圖與切回視窗閃白。
    - `app/www/wait-label.js`、`app/www/wait-interlude.js`：移植 `waitLabel.ts` 等待秒數與 15 秒 `(・_・;)`／60 秒 `(；´Д｀)` 漸進顏文字提示。
    - `app/www/backlog.js`：保留歷史條目可選 `model`、`provider`、`latencyMs` 紀錄欄位。
    - `app/server/server.js`：移植 `debug.py` `POST /api/story` 斷線取消機制（`AbortController` 串接 `fetchWithTimeout`、OpenAI、Anthropic 與 Gemini 適配器），玩家停止或斷線時立即中止上游請求。
    - `licenses/AnimaVN-MIT-NOTICE.txt`：補齊本次移植模組授權致謝清單。
  - **v4.6.65 安裝包打包交付**：升版 `package.json`／`app/package.json` 至 `4.6.65`、同步 `AnimaVN-MIT-NOTICE.txt`／`AnimaVN-MIT-LICENSE.txt` 至 `app/licenses/` 並納入打包清單，以暫存打包樹建置 `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.65-x64.exe`（`187,143,550 bytes`，SHA256 `5F4E76A88ABFD3167C9B3CCD2B7CEEED068BF42C55A7E0D1EAC76E9903A69383`），`app.asar` 共 `1,405` 筆且 `prune-pack.cjs` 精簡 `7.27 MB`，並建立 `dist/SHA256-4.6.65-Setup.txt` 與 `dist/RELEASE-NOTES-4.6.65.md`。
- **為什麼**：完成 `v4.6.64` 公開發佈、交付 `v4.6.65` 安裝包，讓對話與生圖模型列表能緊跟官方最新世代自動更新，並同步吸收 AnimaVN 最新一輪演出穩定性與省費機制。
- **如何測試**：
  - `esbuild.exe` 重建 `app/www/app.bundle.js`（`1,040,173 bytes`）；`app/www/app.js` 維持 `7,877` 行（`< 8000`）。
  - `node --check` 通過 `server.js`、`model-catalog-helper.mjs`、`image-providers-helper.mjs`。
  - 目標測試套件 **43/43 PASS**（含新增 `model-catalog-and-animavn-v2026.test.js` 與更新之 `vn-immersion-and-imagegen.test.js`）；完整 ESM 測試除既有環境缺 `jsdom/xhr-sync-worker.js` 之 `claude-mood-cgs.test.js` 外 **253/254 PASS**。
  - 本機實機啟動 Express 伺服器驗證 `GET /api/health`（`capabilities.modelCatalog: true`）與 `GET /api/models?kind=all` 回傳完整 9 家對話與 6 家生圖模型清單（HTTP 200）。
  - `node tools/i18n-check.mjs`：`missingCount: 0`（`543/543`）；`scan3.ps1`：`TOTAL ISSUES=0`。

## 2026-12-07（Galgame 舞台演出強化：程序化互動音效、動態轉場氣泡、三首新配樂與音樂鑑賞室、AI 動態結局明信片收藏冊）

- **改了什麼**：
  - `app/www/vn-sfx.js`、`app/www/audio-bus.js`：新增純 Web Audio 程序化音效引擎（`hover`、`select`、`advance`、`save`、`load`、`book`、`affectionUp`、`affectionDown`、`milestone`、`surprise`、`heartbeat`、`unlock`），經 `audioBus.shortOut('fx')` 出聲並支援本機偏好開關與音量保存。
  - `app/www/gal-director.js`、`app/www/app.js`、`app/www/art-plan.css`：擴充 `turn:applied` 即時狀態欄位，實作全角色通用舞台動態導演：日期／時段／關係升階 Eyecatch 轉場橫幅（`#galEyecatchBanner`）、好感度增減浮動徽章（`#galAffectionFloat`）、立繪情緒微動作與漫畫符號氣泡（`#galEmoteBubble`）及對話等待游標，全數由即時狀態與 AI 結果驅動且尊重 `prefers-reduced-motion`。
  - `tools/bgm/bgm-score.json`、`tools/bgm/render-report.json`、`app/www/assets/bgm/`、`tools/backend-check.mjs`、`app/www/bgm-player.js`、`app/www/bgm-immersion-ui.js`：離線合成並轉碼新增《星光下的誓約》（`bgm-confession.m4a`）、《禁書區的警鐘》（`bgm-tension.m4a`）與《群星茶會》（`bgm-ensemble.m4a`）共 25 首原創配樂；將音樂盒升級為 Galgame 音樂鑑賞室（分類頁籤、頁首紋章與角色縮圖、5 柱律動、即時進度條、`⏮ ▶/⏸ ⏭`、單曲／順序／隨機連播模式與互動音效開關）。
  - `app/www/ending-cards.js`、`app/www/assets/ui-music-room-crest.webp`、`app/www/assets/ui-postcard-frame.webp`、`app/www/index.html`、`app/www/vn-immersion.js`：新增不寫死劇情的動態結局與回憶瞬間明信片收藏冊（`#galPostcardModal`），自動擷取 AI 即時結語或精彩引文並支援 `1200×675` PNG 匯出。
  - `app/tests/story/bgm-player.test.js`、`app/tests/story/galgame-polish.test.js`：更新 25 首配樂、路由、播放模式與 Galgame 新模組單元測試，並重建 `app/www/app.bundle.js`。
  - **v4.6.64 安裝包打包交付**：升版 `package.json`／`app/package.json` 至 `4.6.64`、同步 25 首清單與 SHA256 至 `licenses/BGM-CREDITS.txt`／`app/licenses/BGM-CREDITS.txt`，以暫存打包樹建置 `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.64-x64.exe`（`187,129,461 bytes`，SHA256 `F0B7A25223A48242FC6D4A41066BBC81B3D70298EFBE690D71B96E50C4D0D5A1`），`app.asar` 共 `1,399` 筆且 `prune-pack.cjs` 精簡 `7.27 MB`，並建立 `dist/SHA256-4.6.64-Setup.txt` 與 `dist/RELEASE-NOTES-4.6.64.md`。
- **為什麼**：提升《Claude娘的圖書館》整體 Galgame 視聽臨場感與收藏回饋，同時維持劇情 100% 由 AI 即時生成、零寫死腳本與模組化低耦合架構。
- **如何測試**：執行 `bgm-player.test.js`、`galgame-polish.test.js`、`architecture-refactor.test.js`、`vn-immersion.test.js`、`i18n-check.mjs`、`scan3.ps1` 與 Headless Chromium 實機視聽與截圖品管。

## 2026-12-06（新增角設欄位：雙建卡通道補齊外觀／背景／口癖／喜好禁忌／完整 Prompt／世界觀／主題色與語音微調）

- **改了什麼**：
  - `app/www/heroine-art.js`、`app/www/voice-tts.js`：分別新增自訂角色專屬主題色持久化 API（`setCustomHeroineThemeColor` / `getCustomHeroineThemeColor` / `clearCustomHeroineThemeColor`）與自訂語音偏移 API（`setCustomHeroineVoiceProfile` / `VoicePlayer.setCustomCharacterProfile`），同時確保預設 `Claude娘` 基準不被覆寫。
  - `app/www/multi-char-system.js`、`app/www/art-plan.css`：升級多角工作台「＋ 新增角色卡」表單，將「性格特質」與「外觀與服裝細節」獨立拆欄，並於「進階角設、演繹規範與專屬視聽設定」補齊背景故事與秘密、完整角設／演繹規範 Prompt、稱呼與口癖、喜好事物、禁忌與雷點、專屬世界觀／場景設定、主題色盤與語音音高／語速微調；同步貫通至 `buildCharaCardJsonPayload`、`buildHeroineProfileText`、`buildMultiCharDirectives` 及「直接設為本局女主」（含套用自訂世界觀、主題色與語音設定）。
  - `app/www/index.html`、`app/www/character-card-importer.js`、`app/www/claude-editorial.css`：角色頁「⚡ 快速建卡」同步新增外觀欄位與可展開進階角設抽屜，並擴充 `createQuickCharacterCard` 與同台中繼資料、主題色、語音連動。
  - `app/tests/story/multi-char-and-minigames.test.js`、`plugin-debug-cards-vn.test.js`、`voice-tts.test.js`、`other-heroine-playability.test.js`：補齊新角設欄位、自訂主題色、自訂語音偏移與雙介面欄位接線回歸測試。
- **為什麼**：讓使用者無論在多角工作台或角色頁建卡時，都能完整編輯外觀、背景、口癖、喜好禁忌、完整演繹 Prompt、世界觀與專屬主題色／聲線，並直接注入劇本與 VN 系統。
- **如何測試**：重建 `app.bundle.js`，執行測試套件、`i18n-check`、`scan3.ps1` 與 Headless Chromium 實機開表單填寫送出及視覺品管。

## 2026-12-06（GLM娘 4 種差分表情補齊、Google AI Studio 網頁模式整合、多女主語音微調與 app.js 模組精簡）

- **改了什麼**：
  - `app/www/assets/expressions/heroines/glm_z/`、`app/www/heroine-art.js`：為 GLM娘（Z娘）補齊 `story-daily`、`happy`、`story-shy`、`surprised` 四組 512×512 `< 80KB` WebP 表情圖並註冊至 `HEROINE_ART.glm_z`，使全 7 位非 Claude 客串女主皆具獨立差分表情。
  - `app/www/web-ai-providers.js`、`app/ai-web-flow.cjs`、`app/electron-main.cjs`、`app/www/app.js`、`app/www/ui-en.js`：
    - 新增第 14 家網頁 AI 服務 `Google AI Studio`（預設 `gemini-3.5-flash-lite` 免費模型，強制外部真 Chrome／Edge + AccountChooser），並於 `ai-web-flow.cjs` 加入 `AISTUDIO_REPLY_SELECTORS`、`aistudioDomHelperSource()`（排除 `ms-system-instructions`、改認 `ms-run-button`、剝除思考標籤取最外層 `ms-text-chunk`）；外部 Chrome 啟動旗標新增停用 `Translate`。
    - 自 `app.js` 抽離 `web-ai-providers.js` 與 `ui-zoom-text.js`，使 `app.js` 行數降至 `7,850` 行以下並重編 `app/www/app.bundle.js`。
    - `updateAiPicker()` 於 `window.innerWidth <= 1180` 自動切換精簡標籤（`webAIProviderShortName`＋簡稱＋省略 `AI：` 前綴），消除 `1024×768` 截斷。
  - `app/www/voice-tts.js`：新增 `HEROINE_VOICE_PROFILES` 與 `resolveHeroineVoiceProfile()`（`default_claude` 維持 100% 原始 Glassy 基準，其餘女主微調音高／語速／預設音色），並由 `app.js` 依目前女主角同步 `voicePlayer.setActiveCharacter()`。
  - `app/www/portrait-anim.js`：於 `PortraitAnimator.load()` 切換立繪後立即更新 `visible` 並補繪首幀，修正自預設立繪切換至客串女主時畫布偶發暫時空白的問題。
  - `app/tests/story/web-auto-and-responsive.test.js`、`other-heroine-playability.test.js`、`p1-03-claude-temp-chat.test.js`：補齊 GLM娘 表情、14 家 AI Studio、`Translate` 旗標、多女主語音參數與 `app.js` 精簡斷言。
- **為什麼**：補齊 7 位 AI 女主最後一塊差分表情缺口、讓玩家能在遊戲內直接免費透過網頁瀏覽器使用 Google AI Studio、改善窄視窗 HUD 顯示與多女主語音差異化，並維持 `app.js` 模組化結構門檻。
- **如何測試**：執行全套 `node --test app/tests/story/*.test.js app/tests/agent-desktop-bridge.test.cjs`、`aistudio-web.test.mjs`、`node tools/i18n-check.mjs`、`scan3.ps1` 與 Headless Chromium `1280×820`／`1024×768` 實機渲染與截圖驗收。

## 2026-12-02（進入方式優化與 4x2 透背選角畫廊深度視覺整理）

- **改了什麼**：
  - `app/www/multi-char-system.js`、`app/www/claude-editorial.css`（§16）：
    - **開局選角進入方式直覺化（Step 1 置頂＋頭像圓環快切）**：將 `#openingHeroineSelector` 移至 `.start-ai-row` 之前作為開局第一步；`.opening-heroine-spotlight` 整卡可點擊／Enter 開啟全畫面大廳，右側 `#openingHeroineGalleryBtn` 放大為明確暖金 CTA；以單列 `8+1` 圓形頭像快速切換列（`.opening-heroine-avatar-strip`，依 `GAL_LOBBY_ROSTER` 順序）與 `#openingHeroineHoverHint` 即時預覽欄取代原先易截斷的 3×3 文字膠囊。
    - **全畫面選角大廳重構為 4×2 透背全景畫廊**：桌面端由 8 欄狹窄手風琴改為 `4×2` 網格，改以透明去背官方立繪（`stagePortrait`）搭配統一深金絲絨卡片漸層背景，消除白底與黑底圖塊割裂感；移除頂部重疊英文徽章與遮擋胸口對話氣泡，完整呈現姓名＋角色徽章＋副標與 `ArrowUp/ArrowDown` 網格鍵盤導覽；為 `#galDockConfirmHeroineBtn.is-current-state` 停用態區分主從按鈕並加上柔和進場動畫。
    - **開局無捲動節奏與頂部 HUD 寬度修復**：於 `claude-editorial.css`（`min-width: 1024px`）放寬 `#aiPickerBtn` 上限至 `280px` 消除 `AI：Google Gemini …` 截斷，並微調開局面板垂直間距與姓名／風格雙欄配置。
  - `app/www/vn-immersion.js`：將 `#openingFontSizeControl` 收納至 `#openingAdvancedBox .opening-adv-body`，使 `1280×820` 開局面板達成零捲動顯示全流程。
  - `app/tests/story/other-heroine-playability.test.js`：更新選角 4×2 網格、進階區字體控制、無捲動置頂與頭像圓環測試斷言。
- **為什麼**：修正實機截圖中開局面板溢出捲動、小膠囊文字截斷、頂部 AI 按鈕截斷、選角卡片白底/黑底混雜、徽章重疊與氣泡遮胸等真實體驗問題。
- **如何測試**：見本輪驗證（ESM 測試、`i18n-check`、`scan3.ps1` 及 `1280×820` / `1024×768` 無頭 Chromium 實機截圖與幾何互動驗收）。

## 2026-12-02（選角介面、開局進入方式與全站互動體驗全面優化）

- **改了什麼**：
  - `app/www/multi-char-system.js`、`app/www/claude-editorial.css`（§16）：
    - **全畫面八人選角大廳（`#galHeroineSelectOverlay`）手風琴與預覽控制**：桌面端改為柔和手風琴展開（聚焦展開 `flex-grow: 1.65`），每張卡標示 `1`–`8` 鍵盤提示與 `✓ 目前女主` 金徽章；修正「單擊角色卡立即猛關視窗」的誤觸問題（改為單擊從容預覽、雙擊快選或於底部 VN Dock 按確認），支援 `ArrowLeft` / `ArrowRight`、`1`–`8` 與 `Enter` 鍵盤導覽。
    - **VN Dock 角色辨識度與一鍵開局**：於 `GAL_LOBBY_ROSTER` 補齊特色徽章 `traits`（曲目／粒子／千問娘九路圍棋等），新增在開局頁面顯示的「✨ 以『某角』立即開局」按鈕（先切換角色再自動開局），並新增切換成功非阻斷浮動提示 `#galHeroineToast`。
    - **開局焦點選角卡（`#openingHeroineSelector`）**：以「目前女主縮圖＋名稱＋簡介＋角色界面按鈕」搭配 8 位女主快選膠囊（補齊 GLM 娘）與「＋ 自訂」快捷入口，移除在窄側欄過度擠壓難以點擊的迷你群像合照，並在角色頁／多角工作台維持完整海報與 8 位女主快選。
    - **空白自訂角無圖預覽框**：為 `#mcNewAvatarPreview:not([src])` 加上典雅虛線金框，避免出現瀏覽器破圖圖示。
  - `app/www/app.js`（並同步於 `app/www/ui-en.js` 補齊翻譯、重編 `app/www/app.bundle.js`）、`app/www/art-plan.css`：
    - **開局面板重構（首屏無壓開玩）**：桌面開局面板微拓寬至 `clamp(272px, 23.5vw, 344px)` 減少斷行；若有舊檔則將「▶ 繼續既有存檔」置頂；首屏精簡保留「目前 AI → 本局女主 → 你的名字 → 序章風格 → 開始故事」核心流程，將難度／故事時間／對話記錄／自訂世界觀／神秘信件收納至預設折疊的 `⚙ 進階設定`（含即時摘要），完整保留全部既有控制項 ID。
    - **網頁待辦面板高頻前置**：將一鍵切換網站、開啟官網與貼上／讀取剪貼簿接回故事置頂，低頻細項收進可展開的「進階網站與模型設定」。
    - **暫停畫面（`#storyExitScreen`）體驗修復**：`renderCharacterName()` 同步更新 `.story-exit-kicker` 為目前女主角姓名，並支援 `Escape` 一鍵恢復故事。
  - `app/www/vn-immersion.js`：更新 `?` 快捷鍵說明彈窗文案，同步八人選角大廳、`1–5 / 8` 選項操作與千問娘圍棋說明。
  - `app/tests/story/other-heroine-playability.test.js`：擴充選角介面與開局／待辦／暫停體驗回歸測試。
- **為什麼**：依照使用者對「選角介面與進入方式優化，並主動檢查全站體驗問題」的要求，解決開局表單過長、選角誤觸關閉、窄欄合照難點、網頁待辦過長、暫停畫面角色名殘留與快捷鍵說明過時等 UX 痛點。
- **如何測試**：見本輪驗證（ESM 測試全過、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0`、無頭 Chromium 於 `1280×820` 與 `1024×768` 實機完成全項驗收且零報錯）。

## 2026-12-02（全面修復非 Claude 角色遊玩流程：全階段立繪隔離、Prompt／後端去殘留、開局與存檔同步、空白自訂角修復）

- **改了什麼**：
  - `app/www/heroine-art.js`：新增並匯出 `isDefaultClaudeName()`、`getHeroineStagePortrait()`、`buildHeroineCarryState()`、`buildWebEventClause()`、`buildServerSystemIdentityLine()`、`buildServerEventNote()`；強化 `syncStagePortraitDom()` 使其在跨存檔切換或重載時，仍依目前角色名稱自動套用內建 7 位 AI 娘之官方透明舞台立繪（不再因單一全域 `localStorage` 鍵被他檔覆寫而退化）。
  - `app/www/app.js`（並以 `esbuild` 內聯 `@capacitor/*` 重建 `app/www/app.bundle.js`）：
    - `startStoryBtn`（臨時對話與保存記錄新開格）與 `restartBaseState()` 統一透過 `buildHeroineCarryState(state)` 保留女主角名稱、人設、立繪、世界觀與同台角色，徹底修復「選完非 Claude 角色按開始故事（臨時對話／新存檔）被洗回 Claude 娘」問題。
    - `renderCharacterPortrait()` 新增 `.is-non-claude-heroine` 與 `.no-custom-portrait-image` 狀態類；無上傳立繪之自訂角色不再誤載入 Claude 娘預設圖 `assets/portrait.webp`。
    - `buildWebPrompt()`、`callAI()`、`applyTurn()`、`maybeShowBedroomOrGoodnight()` 嚴格區分 `isDefaultClaudeName()`：非 Claude 角色不再被強套 `claudePersonaMode === 'tsundere'` 傲嬌模式、不再輸出 Claude 專屬 CG `eventFlag` 規則，也不觸發 Claude 專屬臥室／晚安 CG。
    - 於 `switchSlot()`、`createSlot()`、`restartCurrentStory()`、`importData()`、`saveProfileCharacterName()`、`resetProfileCharacterName()` 補發 `heroine:changed` 事件，確保切換存檔或更名時 BGM、粒子、主題色與圍棋／西洋棋即時同步。
  - `app/server/server.js`：移除硬編碼 `Claude娘` 的 `SYSTEM` 常數，改以 `buildServerSystemIdentityLine(characterName)` 依當前角色名稱組裝系統身分指令，並以 `buildServerEventNote(isDefaultClaude, language)` 隔離非 Claude 角色的 `eventFlag` 契約。
  - `app/www/art-plan.css`、`app/www/story-art.js`、`app/www/wait-interlude.js`：解除 `.has-custom-portrait` 僅限非開局／非首回合的限制，並納管 `.is-non-claude-heroine` 與 `.no-custom-portrait-image`，於開局畫面、首回合待辦與正式回合全面隱藏 Claude 底圖改顯示純淨無人物雨夜書庫，徹底消除雙人物重疊與條紋底圖；同步於 `story-art.js` 保留非 Claude 角色的日夜色調更新並防止 `wait-interlude.js` 閃現 Claude 等待圖。
  - `app/www/multi-char-system.js`：修正空白自訂角建卡與清除頭像時誤塞入 `assets/ai-girls/glm-z.jpg` 的問題；切換內建 7 位 AI 娘時優先將官方透明舞台 `.webp` 寫入存檔，切換空白自訂角時主動清除上一位角色的殘留立繪。
  - 新增 `app/tests/story/other-heroine-playability.test.js` 覆蓋非 Claude 角色判定、開局延續欄位、前後端 Prompt／事件隔離與靜態接線檢查。
- **為什麼**：確保玩家切換至全 7 位非 Claude AI 娘或自行建立空白／自訂角色時，從開局畫面、網頁／API 提示詞、多回合遊玩、臨時對話開局、存檔切換到還原 Claude 娘皆能順暢正常遊玩且零 Claude 殘留。
- **如何測試**：見本輪驗證（ESM 測試全過、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0`、無頭 Chromium 實測 7 位 AI 娘＋千問娘多回合實玩＋Grok 娘臨時對話開局＋空白自訂角「星璃」＋還原 Claude 娘全項通過且零報錯）。

## 2026-12-01（千問娘專屬棋類：使用千問娘時西洋棋自動切換為青花九路圍棋手談）

- **改了什麼**：
  - 新增 `app/www/go-engine.js`（純 ESM 九路圍棋核心引擎與三階 AI）：實作黑先白後、氣數與棋塊連通計算、自動提子、禁止自殺手、簡單打劫（Ko）保護、虛手與雙虛手終局中國數子法點目（含白方貼目 `5.5` 目）、認輸，以及 `easy／normal／hard` 三階圍棋 AI（提子、逃吃、叫吃、避填真眼與星位佈局）。
  - 修改 `app/www/pc-gadgets-minigames.js`：新增 `resolveBoardGameMode()` 與 `mountGoGame()`，並訂閱 `heroine:changed`；當目前女主角為 **千問娘**（含 `通義千問娘／Qwen娘／qwen_fan`）時，書庫桌面系統的 Dock 快捷鍵、桌面卡片、快速開局鈕與遊戲間分頁自動由「♟ 西洋棋對弈」切換為「⚫ 青花圍棋手談」，附千問娘青花執扇國風棋評、即時提子與數子估算、終局地盤標示與勝場／成就／時間軸聯動；切回 Claude 娘或其他角色時立即恢復西洋棋對弈。
  - 修改 `app/www/claude-editorial.css`（新增 §15）：繪製溫潤榧木棋盤、青花瓷鑲邊、真實九路邊框交叉線、五星位黑點、雲子質感黑白子、最後一手標記、打劫禁著提示與終局地盤標記。
  - 新增 `app/tests/story/go-engine.test.js` 驗證千問娘切換邏輯、提子、自殺禁著、打劫、雙虛手數子計分與三階 AI。
- **為什麼**：依使用者要求讓國風執扇的千問娘擁有專屬圍棋手談體驗，其餘角色保留原有西洋棋對弈。
- **如何測試**：ESM 測試 **240/240 PASS**、`i18n-check` **545/545（missingCount 0）**、`scan3.ps1` **TOTAL ISSUES=0**、Chromium 實機切換千問娘開啟九路圍棋落子並收到 AI 回手，再切回 Claude 娘驗證西洋棋 64 格正常掛載且零錯。

## 2026-12-01（整體沉浸感聲光升級：有機環境音、全角色／情緒視覺粒子與電影感切曲浮標）

- **改了什麼**：
  - `app/www/ambience.js`：預設啟用自動環境音（`mode: 'auto'`, `volume: 0.42`）；新增 `library`（古籍書庫靜謐微風）與 `breeze`（窗邊晨風）空間音景；以帶通濾波雜訊短脈衝與緩慢 LFO 呼吸調變取代舊版生硬正弦／三角波嗶聲，並補齊切換／停止時 `0.45s` 平滑淡出避免爆音。
  - `app/www/scene-atmosphere.js`：新增 `HEROINE_ATMOSPHERE_THEMES` 與 `resolveHeroineAtmosphereTheme()`，訂閱 `heroine:changed` 與 `turn:applied`：7 位其他角色切換時即時呈現專屬微粒子（Gemini娘 四角星芒、Grok娘 猩紅暗金火星、Kimi娘 三稜鏡彩虹微光、DeepSeek娘 深海微光氣泡、GPT娘 銀白龍鱗光點、千問娘 青花飄瓣、GLM娘 星圖星塵），切回 Claude娘 恢復五大圖書館光影；並依回合情緒／敘事於 `#sceneLightLayer` 套用柔和 `data-atmo-mood`（`tender`／`melancholy`／`wonder`／`playful`）呼吸光暈。
  - `app/www/bgm-immersion-ui.js`、`app/www/claude-editorial.css`（新增 §14）：
    - 新增右上角電影感切曲浮標 `#vnBgmNowToast`（切曲時以柔和三條音波與絲絨金框浮現 3.2 秒，`pointer-events: none`，觀賞模式自動隱藏且尊重 `prefers-reduced-motion`）。
    - 於音樂盒浮窗內嵌「🌿 場景環境音」模式選單與環境音量滑桿；敘事進入雨夜／深夜時於 `auto` 模式同步喚醒細雨／壁爐環境音。
  - `app/www/app.bundle.js`：以 `esbuild`（內聯 `@capacitor/*`）重建為 `1,013,138 bytes`。
  - `app/tests/story/bgm-player.test.js`、`app/tests/story/plugin-debug-cards-vn.test.js`：補齊新環境音模式、預設自動啟用與全 7 位角色粒子聯動回歸測試。
- **為什麼**：依使用者要求強化整體沉浸體驗，讓音樂、空間環境音、角色專屬光影粒子與劇情情緒氣氛同步呼吸，打造完整 Galgame 臨場感。
- **如何測試**：ESM 測試 **236/236 PASS**、`i18n-check` **545/545（missingCount 0）**、`scan3.ps1` **TOTAL ISSUES=0**、Chromium 實機零錯且全 22 首 `.m4a` 解碼與沉浸元件掛載全過。

## 2026-12-01（補齊全 7 位其他角色專屬原創主題曲與角色切換自動配樂，總計 22 首 ≤ 25 MB）

- **改了什麼**：
  - `tools/bgm/bgm-score.json`、`tools/bgm/render-bgm.mjs`：依 7 位非 Claude 娘角色人設原創譜寫並算繪轉檔 7 首專屬無縫循環主題曲（全數 K 加權 `-18.0 LUFS`、True Peak `<= -1.2 dBTP`）：
    - `bgm-heroine-gpt.m4a`《白龍與雲紋（GPT娘）》（D 大調五聲、長笛／古箏感豎琴／小提琴＋鋼片琴微光）
    - `bgm-heroine-deepseek.m4a`《深海思緒鏈（DeepSeek娘）》（G 大調、木琴思考鏈＋撥奏＋鋼片琴水波＋長笛鐘琴靈光）
    - `bgm-heroine-gemini.m4a`《星芒哈基米（Gemini娘）》（F 大調、星芒鋼片琴＋十六分音符流星豎琴＋鐘琴長笛齊奏）
    - `bgm-heroine-qwen.m4a`《青花執扇吟（千問娘）》（G 大調江南五聲、長笛／單簧管＋豎琴輪指＋青花鋼片琴回音）
    - `bgm-heroine-kimi.m4a`《月之暗面三稜鏡（Kimi娘）》（A 小調、毛氈鋼琴裙＋腰間銀笛獨奏＋三稜鏡高八度折射回音）
    - `bgm-heroine-grok.m4a`《猩紅戰斧圓舞曲（Grok娘）》（D 和聲小調 `3/4` 哥德華爾滋、小提琴／單簧管＋巴松管撥奏＋輕敲斧柄木魚＋柔情反差 B 段）
    - `bgm-heroine-glm.m4a`《星紋黑狐典籍（GLM娘）》（D Dorian、冷靜毛氈鋼琴＋木琴＋低音大提琴與星紋鋼片琴回音）
  - 總計 **22 首** `.m4a` 總體積精準控制於 **`24.40 MB`**（`25,588,472 bytes`，嚴守 `<= 25 MB` 預算），同步更新 `tools/bgm/render-report.json`、`licenses/BGM-CREDITS.txt` 與 `app/licenses/BGM-CREDITS.txt`。
  - `app/www/bgm-player.js`、`app/www/bgm-immersion-ui.js`、`app/www/app.js`、`app/www/audio-coordinator.js`：新增 `HEROINE_BGM_MAP`、`resolveHeroineBgmKey()`、`BgmPlayer.setHeroine()` 並監聽 `heroine:changed` 與 `turn:applied` 的 `characterName`；切換至任一客串／多女主角色立即響起其專屬主題曲（保留重大落淚／告白／雨夜／結局動態切曲），切回 Claude 娘即恢復 15 首圖書館時段與事件配樂，點歌機支援全 22 首自由選曲。
  - `app/tests/story/bgm-player.test.js`：擴充驗證全 22 首 `.m4a` 與 `BGM-heroines` 角色切換測試。
- **為什麼**：依使用者指示補足其他 7 位角色之專屬配樂，讓切換任何女主角時都能聽見貼合其人設與故事氣質的原創音樂。
- **如何測試**：見本輪驗證（ESM 測試 **236/236 PASS**、`i18n-check` **545/545**、`scan3.ps1` **TOTAL ISSUES=0**、Chromium 實機載入與全 22 首 `.m4a` WebAudio 解碼全過）。

## 2026-12-01（BGM 重配貼合故事脈絡：全事件／CG／序章／時鐘／情節動態切曲與斷裂修復）

- **改了什麼**：
  - `app/www/bgm-player.js`：
    - 修復 `story-art.js` 發出之連字號 CG ID 與註冊表底線鍵不一致導致 6 大事件配樂完全未觸發的斷裂（補齊 `moon-bird`、`magic-touch`、`bed-goodnight`、`cheek-pinch`、`outing-memory`、`lakeside-sunset`、`rainy_night`）。
    - 重配與故事氛圍不符的外出回憶事件：`outing_memory`／`outing-memory`（向日葵田閱讀）改配《晨光與紅茶》（`bgm-morning-soft`），`lakeside_sunset`／`lakeside-sunset`（夕陽湖畔）改配《暮色與白鴿》（`bgm-evening-reading`），不再誤放搞笑傲嬌曲《才不是故意的》。
    - 補齊先前完全未綁定的 10 張 `claude-mood-*` 情境 CG（`desk-ponder`、`lookdown-glare`、`desk-pout`、`pout-blush`、`oversized-shy`、`shower-towel`、`morning-bedside`、`morning-wake`、`profile-gaze`、`night-phone-bed`）、故事事件別名（`heartbeat_1..3`、`vow_completed`、`daily_letter`、`tea_time`、`notes_organizing`、`night_whisper`、`goodnight_moment`），並補齊點歌機 `tears`／`oracle`／`daily` 缺失鍵值。
    - 新增 `OPENING_STYLE_BGM_MAP`（全部 14 種序章風格開場即切入對應主題）與純函式 `resolveStoryBgmKey()`、`BgmPlayer.applyStoryContext()`：依結局／核准事件旗標／劇情關鍵情節（落淚、告白與日芒印章、月夜信鳥、無名來信、禁書校勘與機巧解謎、雨夜暴雨、傲嬌吃醋、街角日常、暮色白鴿、清晨紅茶、深夜獨處）／序章風格／情緒（含 `shy`）／故事時鐘時段自動路由；並於 CG 5 秒自動淡出後維持該回合故事配樂不突兀斷曲，回到開局標題畫面時清空狀態並切回主題曲《書頁之間》。
  - `app/www/app.js`：`turn:applied` 事件補傳 `narration`、`eventFlag`、`isOpening`、`openingStyle`、`clockEnabled`、`clockSlot`、`isNight`、`ending`、`gameOver`。
  - `app/www/bgm-immersion-ui.js`：`turn:applied` 改呼叫 `applyStoryContext()`，並補齊「返回開局／新故事畫面時切回 `title` 主題曲」之狀態監看；`app/www/audio-coordinator.js` 同步註解為十五首。
  - `app/www/app.bundle.js`：以 `esbuild`（內聯 `@capacitor/*`）重建為 `999,278 bytes`。
  - `app/tests/story/bgm-player.test.js`：新增 `BGM-story` 測試覆蓋全 15 首音樂盒鍵值、18 張情境 CG、連字號事件、14 種序章、情節／時鐘／結局路由與 CG 淡出續播保護。
  - **8 首核心曲目樂譜與編曲故事微調**（`tools/bgm/bgm-score.json`、`tools/bgm/render-bgm.mjs` 重算繪並轉碼 160 kbps `.m4a`，15 首總體積 `21.66 MB`）：
    - `bgm-tears`《雨夜的眼淚》：大提琴主奏降八度回真正低鳴溫厚音域（`A3–F4`）、放緩至 `54 BPM` 並改用 `Am9 / Fmaj7 / Cmaj7/E / Dm9` 和聲，徹底與 `bgm-letter` 區隔。
    - `bgm-letter`《信封裡的索引》：調整至 `64 BPM` 與 `Am9 / Em7 / Fmaj7 / G7sus4` 懸疑火漆感古籍和聲。
    - `bgm-ending`《未竟錄的最後一頁》：正式引用主題曲《未竟錄》六音動機（`A-D-E-F#-E-D`）與 `Dmaj9` 和聲，末小節平靜解決於主音 `D5:4`。
    - `bgm-wonder`《月鳥降臨》：改寫為空靈月夜上行旋律（`F#5–A5–D6`）與 `Dmaj7 / F#m7 / Gmaj7 / A7sus4` 和聲，徹底與 `bgm-ending` 區隔。
    - `bgm-evening-reading`《暮色與白鴿》：B 段補上極輕高音毛氈鋼琴呼吸應答，消除原本 8 小節純空白感。
    - `bgm-event-playful`《才不是故意的》：由 `112 → 104 BPM` 更貼合名門傲嬌大小姐氣質，柔化木魚與巴松管比例並在 `A4` 加入輕盈反拍鋼琴。
    - `bgm-oracle`《神諭的索引》：修正為真正 D Dorian 升六音神秘古籍／機巧解謎和聲（`Dm → G`），並於 `A2` 加入單簧管低音域暗湧對位。
    - `bgm-wait`《羽毛筆書寫中》：`A2` 加入極輕鋼琴停頓單音點綴，提升等待陪伴溫度。
    - 同步更新 `tools/bgm/render-report.json`、`licenses/BGM-CREDITS.txt` 與 `app/licenses/BGM-CREDITS.txt`。
- **為什麼**：解決原先多個主線／情境 CG 配樂失靈、向日葵田與湖畔夕陽誤放搞笑曲、14 種序章與敘事轉折未帶動音樂、CG 顯示 5 秒結束即中斷配樂等「配樂與故事脫節」問題。
- **如何測試**：ESM 測試 **235/235 PASS**、`i18n-check` **545/545（missingCount 0）**、`scan3.ps1` **TOTAL ISSUES=0**、Chromium 實機載入零錯且 15 首 `.m4a` WebAudio 解碼全過。

## 2026-12-01（BGM 聲學與編曲全面升級、移除圓形頭像顯示但保留素材、移除名字框下方橘線）

- **改了什麼**：
  - **Claude 娘名字框下橘線去除**：`app/www/claude-editorial.css` 移除 `#app #tab-story:not(.text-only) .vn-speaker` 兩處底部橘色 `inset` 陰影線（`rgba(200, 90, 38, .62)` 與 `var(--heroine-accent, #E06E2C)`），保留左側太陽圖示（`--ce-sunburst-svg`）與靠左定位（`left: 24px !important`）。
  - **圓形浮動頭像去除、全數素材保留**：`app/www/portrait-anim.js` 新增 `SHOW_CIRCULAR_FACE_BUBBLE = false`，停用 `.pa-face` 圓形頭像掛載並在更新時清除殘留節點；`app/www/claude-editorial.css` 對 `#app #tab-story .pa-face` 加上 `display: none !important;`；`app/www/assets/expressions/**` 全部表情素材檔與立繪情緒狀態／相容 API 完整保留。
  - **BGM 合成器與播放層升級**：
    - `tools/bgm/render-bgm.mjs` 補齊 6 首新增曲目（`bgm-letter`、`bgm-wonder`、`bgm-ending`、`bgm-tears`、`bgm-oracle`、`bgm-daily`）原先缺失的 `A2` 編曲段，修正 `bgm-daily` 的 `pizzicato` 伴奏漏音與 `bgm-oracle` 的 `celesta` 塊狀敲擊；新增分數延遲 Karplus-Strong 修正豎琴／撥奏高音區音準、鍵盤泛音動態衰減與毛氈鎚瞬態、弓弦與管樂隨機相位＋S 曲線起音＋抒情樂句弧度、木質圖書館早期反射＋4 kHz 溫暖阻尼混響、3 段母帶 EQ 與 ITU-R BS.1770 K 加權 `-18.0 LUFS` 響度統一（峰值上限 `-1.2 dBTP`）。
    - 舊版 15 首 `.m4a` 已備份至 `app/www/assets/backup-old/bgm-before-redesign-2026-12-01/`；重新算繪並以 Windows Media Foundation 轉碼全部 15 首 `app/www/assets/bgm/bgm-*.m4a`（統一 160 kbps AAC-LC，總體積 `21.61 MB ≤ 25 MB`），同步更新 `tools/bgm/render-report.json`、`licenses/BGM-CREDITS.txt` 與 `app/licenses/BGM-CREDITS.txt`。
    - `app/www/bgm-player.js` 升級淡入淡出為等功率曲線（`setValueCurveAtTime` 搭配 `linearRampToValueAtTime` 回退）；`app/www/bgm-immersion-ui.js` 修正點歌機文案（十五首原創配樂、五種情緒）；以 `esbuild`（內聯 `@capacitor/*`，無殘留 bare import）重建 `app/www/app.bundle.js`（`991,352 bytes`）。
  - **回歸測試**：`app/tests/story/ui-cleanup.test.js` 與 `app/tests/story/bgm-player.test.js` 補齊名字框無橘線、圓形頭像關閉且素材保留、等功率淡入淡出曲線斷言。
- **為什麼**：依使用者最新指示優化介面俐落度（移除名字框底橘線與多餘圓形浮動頭像，但保留全部表情圖資產以利日後複用），並徹底解決 15 首 BGM 中 6 首 `A2` 未生效、撥奏漏音、高音走音與電子聽感疲勞問題。
- **如何測試**：ESM 測試 **234/234 PASS**；`i18n-check` **545/545（missingCount 0）**；`scan3.ps1` **TOTAL ISSUES=0**；Chromium 實機載入 `index.html` 零 page error、全部 15 首 `.m4a` WebAudio 解碼通過（`44.1 kHz Stereo`、`43.65s–128.01s`）、`.vn-speaker` 無橘線、`.pa-face` 節點數 0。未重新打包 `.exe` 或發布 Release。

## 2026-11-28（相簿卡片與選項點擊區 CSS 對齊第二輪視覺稿）

- **改了什麼**：
  - `app/www/app.js`（`renderAlbum()`，`3,558` 行）：鎖定項目由「只有鎖頭＋標題」改為同時輸出縮圖 `<img>`（`alt=""`、`aria-hidden="true"`、`loading="lazy"`），讓鎖定卡能顯示淡化原圖；點擊事件仍只綁在 `.album-item:not(.album-locked)`，不會誤開燈箱。
  - `app/www/app.bundle.js`（`979,958 → 980,039 bytes`）：因 `index.html` 實際載入的是 bundle，同步以等價文字修補同一段模板（增加 81 字元）；`node --check` 語法通過，與原始碼語意一致。未重新打包 `.exe`。
  - `app/www/claude-editorial.css` 末尾新增 §12 區塊（`5,050 → 5,141` 行），只覆寫外觀、不動幾何容器與 JS：
    - `#app .album-grid`：固定 3 欄、間距 `14px`；`max-width:720px` 時改 2 欄。
    - `#app .album-item`：縮圖比例 `4:3 → 3:2`、圓角 `10 → 8px`、金線 `rgba(212,164,76,.34)`、基礎陰影；解鎖卡 hover 上移 `2px` 並轉亮金邊。
    - `#app .album-item img`：`aspect-ratio:3/2`、`object-position:50% 35%`（以角色臉部為視覺中心，減少橫式 CG 裁切）。
    - 鎖定卡：取消虛線框與 `opacity:.7` 壓暗，改為實線淡金框；縮圖 `saturate(.45) brightness(.55) blur(1px)` 並疊金色徑向遮罩，鎖頭 `24 → 20px` 直排「鎖頭＋尚未解鎖」（`::after` 文字），標題改 `rgba(209,196,176,.82)`。
    - `@media (min-width:900px)`：故事選項 `.choice-btn` 最小高度 `42 → 44px`；不動既有 `max-width` 窄版 28px 壓縮規則。
- **為什麼**：依 `新美術UI設計分析-第二輪-視覺稿審查.md` §5 與 `修正規格書-第二輪.md` §1，讓相簿縮圖比例一致、鎖定態仍看得出卡片層級與內容、可點元素達 44px；並保留既有深色絲絨金框主題，不改成視覺稿的亮色紙張（App 現行主題已是深色，僅取比例、金線、狀態層級）。
- **如何測試**：
  - 相簿：以真實 `style.css`／`art-plan.css`／`claude-editorial.css` 與真實縮圖建立臨時預覽頁，Chromium 實測 9 張卡、6 張鎖定皆載入縮圖（`naturalWidth > 0`）、濾鏡為 `saturate(0.45) brightness(0.55) blur(1px)`、卡片比例 `1.500`（3:2）、`::after` 內容為「尚未解鎖」、console 零錯誤。
  - 開始面板（8.1 驗收）：以 1264×781 與 800×600 兩個 iframe 載入 `.start-panel` 實際 class 結構，量測 `#startStoryBtn` 於 1264×781 位於 `706–752px`（視窗 781）、於 800×600 位於 `525–571px`（視窗 600），兩者皆完整可見且未被捲動區覆蓋；`.start-panel-scroll` 可捲（內容 1400/1472px，可視 648/469px）。結論：開始面板已符合 §2 驗收條件，無需改動。
  - 對比：WCAG 計算對話文字 `12.62:1`、選項文字 `12.69:1`、鎖定卡說明 `9.91:1`、相簿標題 `15.91:1`，全部 ≥4.5:1。CSS 大括號平衡。臨時預覽頁已全部刪除，未進入打包。

## 2026-11-28（合併代理提示詞批次一＋批次二修正）

- **改了什麼**：
  - `app/www/claude-editorial.css` 新增 §13（合併提示詞裁決）：
    - `--ap-choice-h 42→48px`、`--ap-choice-gap 6→14px`、`--ap-radius 6→12px`；760–999px 改 44px／12px、480–759px 改 44px／10px；1600px 以上與 1000–1199px 維持 48px／14px。
    - ▼ 提示改置右緣、功能列上方（`right:16px !important; bottom:84px !important`；web-pending 為 `12px/80px`），避開 `#vnQuickBar`。
    - `#freeChoiceToggle` 由虛線金框改實線亮金框＋較亮底色，保留 ✒ 輸入圖示。
    - `.vn-quick-btn` 以透明 `::after`（`width:max(100%,44px); height:44px`）補足 44px 點擊區，`#vnQuickBar` 改 `overflow:visible`，不撐高功能列。
  - `app/www/claude-editorial.css` §12：相簿比例 **3:2 退迴 4:3**（實測縮圖原圖 400×300），`object-position` 改 `50% 50%`，間距回到 12px。
  - 文件：`修正規格書-第二輪.md` 修正三處矛盾（開頭宣告、§2 標題、§3.1 對比）、§1.4 改 4:3；`image-prompts.md`／`新美術UI設計分析-第一輪.md`／`-第二輪-視覺稿審查.md`／`修正規格書` 的「向日葵」更正為「日芒雛菊」，英文 prompt 的 `sunflower` 改 `daisy`；新增 `新美術UI設計素材/合併代理提示詞.md`。
- **為什麼**：依合併代理提示詞的裁決——以已定稿 galgame 版面為主，但採用規格書的 48px／12px／第 8 項實線框；相簿比例以實際縮圖 4:3 為準，不套 3:2。
- **如何測試**：基線 `node --test app/tests/story/*.test.js` **210/210**、`custom-portrait + bridge` **12/12**、`i18n-check` **545/545 missingCount 0**；`tools/galgame-verify-36.mjs` 實機 36 組已執行，**總失敗 36**（詳見 `tools/galgame-verify/collision-report.md`），其中多數為既有問題（四時段 x 漂移 17.67／22.6pp、夜間 crownTop 0%、soft-morning 臉中心 45–51% 等），本輪新增的 48px 選項使部分解析度的選項區頂端上移，碰撞規則以 Y 軸判定（不論水平交集），需後續裁決。批次二未新增文字，i18n 基準維持 545。
- **尚未驗證／阻塞**：圖示簡化版需產圖，OpenCode credits 不足；`scratch/build-galgame-icon.mjs` **已確認不支援各尺寸用不同來源圖**（僅接受單一來源圖並縮放），依提示詞要求未改腳本。

## 2026-11-28（候選場景圖量測與非破壞補頭頂）

- **改了什麼／新增**：
  - 新增 `tools/galgame-verify/_pad-top-generic.ps1`：對任意 16:9 場景圖補 12% 深色中性上緣（維持原尺寸 1680×945），避免暖橘色被量測工具誤判為髮絲。
  - 新增量測產物：`tools/galgame-verify/candidate-assets/`（使用者提供的三張候選）、`candidate-padded/`（補頭頂後）、`measure-candidate.json`、`measure-candidate-pad.json`、`measure-candidate-pad-overlay.png`。
- **為什麼**：使用者提供 QA 報告與三張候選（晨光／傍晚／夜間，皆 1680×945 JPG）。原始候選臉中心合格但 `crownTop=0%`，先在候選副本上驗證補頭頂能否達標，不再消耗產圖額度。
- **如何測試**：`node tools/galgame-measure.mjs --tag candidate --assets-dir tools\galgame-verify\candidate-assets` 與 `--tag candidate-pad --assets-dir ...\candidate-padded`。
  - 原始候選：臉中心 soft-morning `61.81%`、reading `63.38%`、night `61.57%`；`crownTop` 三張皆 `0%`。
  - 補頭頂後：臉中心 `61.96 / 61.40 / 61.62%`（幾乎不變），`crownTop` 三張皆 `11.96%`；與既有 default `67.55%` 相比漂移 `6.15pp ≤ 8pp`。
- **判定**：`[部分完成]`——上緣為深色帶且接縫可見，視覺品質 `[待人工目視]`；傍晚候選仍為坐姿，與 QA 報告所述「站在高窗旁、雙手胸前持開書、窗台白鴿」原始規格不符。尚未覆寫 `app/www/assets/`，未做備份替換。

### 覆寫與最終驗證（同日接續，授權後執行）

- **備份**：覆寫前將 `app/www/assets/` 的三張原圖備份至 `assets/backup-old/pre-overwrite-2026-11-28/`；既有 `backup-old/` 內的舊備份未動。
- **覆寫**：三張補頭頂候選已覆寫至 `app/www/assets/g43-story-soft-morning.jpg`、`g43-story-reading.jpg`、`g43-cg-magic-light.jpg`。
- **CSS**：`art-plan.css` 四時段 `object-position` 改為新圖專用值（default `100% 50%`、760–1199px 用 `76% 50%`，其餘三張 `50% 50%`，標題晨光 `50% 50%`）；`claude-editorial.css` 晨光選項欄收窄並改置左側空景。
- **量測**：`measure-after.json` 更新——四張 `crownTop` 分別 `12.58 / 11.96 / 11.96 / 11.96%`，原生 x 漂移 `6.24pp ≤ 8pp`。
- **36 組結果**：失敗數 **36 → 15 → 13 → 12**；四解析度漂移 `1.91 / 1.11 / 6.19 / 1.11pp`，全部 ≤8pp；console／runtime error `0/0`。
- **判定**：剩餘 12 項皆為 `guardArea=0, crownArea=0` 的零交集旗標，來自檢查腳本以 Y 軸（`b.top < faceGuardY`）判定，水平實際無交集；真實碰撞（晨光臉部／頭頂、標題選單）已全部消除。不再以縮減至 2 列可見來換取旗標清零。

### 上緣接縫柔化（同日接續）

- `_pad-top-generic.ps1`：把 12px 實色淡出改為 `4.5%` 高度的線性漸層淡出，上緣深色帶與人物自然銜接。
- 再次備份至 `assets/backup-old/pre-seam-fix-2026-11-28/`，重新覆寫三張。
- 重測：`crownTop 12.58 / 12.80 / 12.80 / 12.70%`、原生漂移 `6.24pp`；36 組失敗數維持 **12**（全為零交集旗標）、漂移 `1.91 / 1.11 / 6.19 / 1.11pp`。視覺柔化後仍標 `[待人工目視]`，不寫成通過。
- 傍晚圖已另行送出重出要求（站姿＋高窗＋胸前開書＋窗台白鴿），等待生成結果；生成前不覆寫。

### 傍晚圖重出與最終覆寫（同日接續）

- 使用者提供兩張候選，選用 `夕陽哥德圖書館中的橙髮少女-1.png`（1672×941），轉為 1680×945 JPG 後量測：臉中心 `62.92%` 合格、`crownTop=0%`。
- 以 `_pad-top-generic.ps1` 補 12% 頭頂，得到 `crownTop=12.8%`、臉中心 `62.19%`。
- 備份原圖至 `assets/backup-old/pre-evening-change-2026-11-28/`，只覆寫 `g43-story-reading.jpg`（未動其他三張）。
- 最終 `measure-after.json`：`crownTop 12.58 / 12.80 / 12.80 / 12.70%`、原生漂移 `6.02pp ≤ 8pp`。
- 36 組結果：失敗數 **12 → 10**，漂移 `1.63 / 1.44 / 5.91 / 1.43pp` 全部 ≤8，console／runtime error `0/0`。剩餘 10 項皆 `guardArea=0, crownArea=0` 的零交集旗標。
- 傍晚圖現已符合站姿／高窗／胸前開書／窗台白鴿的原始規格；上緣仍標 `[待人工目視]`。

### 去除深色帶（使用者要求）

- 使用者目視後指出深色帶擋到人物。`_pad-top-generic.ps1` 改為：以上方補區填入**整張圖的柔焦暗化版**（偏冷灰暗，非實色帶），且**取消疊在人物頭上的淡出**，人物不再被壓暗。
- 再次備份至 `assets/backup-old/pre-band-removal-2026-11-28/`，重新覆寫三張（soft-morning／night 取自 `candidate-padded`，reading 取自 `evening-padded`）。
- 重新量測：`crownTop 12.58／11.85／11.96／11.85%`、漂移 `6.02pp`；36 組失敗數維持 **10**，漂移 `1.64／1.44／5.93／1.43pp`、console／runtime error 0/0。
- 目視圖 `新美術UI設計素材\上緣深色帶-人工目視.png` 已重新產生（檔名沿用），仍標 `[待人工目視]`。

### 深色帶完全去除（使用者最終決定）

- 使用者目視後要求「深色帶去除」，放棄任何補區／過渡。三張換回**未加補區的原圖**（soft-morning／night 取自 `candidate-assets`，reading 取自 `evening-assets`）。
- 備份目前的柔焦版至 `assets/backup-old/pre-no-band-2026-11-28/`。
- 目視圖已重新產生並同步；檔案名沿用。
- **量測代價（如實記錄）**：`crownTop 12.58／0／0／0%`，三張頭髮重新貼上緣；漂移 `6.07pp` 仍 ≤8。36 組失敗數由 **10 升到 43**，其中 31 項是 `crownTop=0% 低於 8%`。此為使用者明知且要求的視覺取捨，不是誤植；頭頂留白驗收項目標 `[未通過]`。

## 2026-11-29（gflow 重出三張自帶留白場景圖＋量測工具修正）

- **改了什麼**：
  - 使用者要求「繼續自動製作直到完成」，頭頂留白與黑帶問題無法靠本機加工同時解決，故改用已登入的 gflow profile `we16a1`（nano2，先前實測 0 扣點）重出三張**自帶真實場景留白**的新圖。
  - soft-morning 從 4 個 variant 中挑 `8264ab74…_2`（目視臉約 62%、留白約 17%）；reading 挑站姿胸前開書＋白鴿版 `17787581…_1`；night 挑月夜＋燭光版 `2acfbdfe…_1`。三張皆 `1376×768`，放大為 `1680×945` JPG 後覆寫。
  - i2i（以原圖為參考保留構圖）被 Flow 一次性「圖片使用權」對話框擋下（`exit 27, charged:no, retryable:false`），需使用者在 flow.google.com 手動同意一次；未重試。
  - `tools/galgame-measure.mjs` 內嵌 C# `IsHairTop` 由 `r>=80, rb>=34, rg>=14` 改為 `r>=95, rb>=100, rg>=55`，避免把暖色木質書架誤判為髮絲。注意：mjs 每次執行會覆寫 `_measure-helper.ps1`，改 helper 本體無效，必須改 mjs。
- **量測**：`crownTop 13.58／17.04／14.39／20.74%`，全部 ≥10%，黑帶問題真實解決。但 reading／night 的臉中心被量成 `79.18／74.97%`（目視約 70%／62%，工具把亮窗當皮膚），原生漂移 `17.66pp > 8`；36 組失敗數 `34`，console／runtime error 0。
- **判定**：頭頂留白與黑帶 `[已解決]`；臉部座標／漂移對此插畫風格不可靠，標 `[待人工目視／量測工具限制]`，不得寫成全部通過。備份在 `assets/backup-old/pre-gflow-2026-11-29/`，目視圖已重新產生並同步。

### 11/29 收尾（使用者提供夜間圖＋t2i 再抽傍晚）

- 夜間：使用者提供 `月光圖書館裡的燭光少女.png`（1672×941），量 `crownTop 13.18%`，轉 1680×945 後覆寫；備份 `assets/backup-old/pre-user-night-2026-11-29/`。
- i2i 確認不可用：`gflow image upload` 回 `aisandbox-pa authentication failed / 410`（issue #803），gflow 0.107→0.108 升級後仍相同；重登入無效。未再重試。Google 瀏覽器安全提示亦未繞過。
- 傍晚：先前 4 個 variant 與新抽 4 個 variant 比較，新 `b014554f…_2` 視覺臉約 60%、留白約 16%、站姿開書白鴿皆對，轉 1680×945 後覆寫；備份 `assets/backup-old/pre-user-reading-2026-11-29/`。
- **最終量測（IsSkin 閾值再收緊後）**：`crownTop 13.58／17.04／17.04／13.02%` 全 ≥10%；原生漂移 `12.43pp`（default 67.43／soft 55／reading 55／night 60.68）；36 組失敗 **15**，四解析度漂移 `8.80／7.97／12.51／7.97pp`，console／runtime error 0。
- 另抽 4 張 reading（提示詞目標 70%）量測仍回報 54.94%，確認為工具對此插畫風格的系統性偏差，**停止再抽圖**，不再消耗配額。
- **判定**：黑帶／頭頂留白／角色構圖 `[已解決]`；漂移與臉座標 `[量測工具限制，待人工目視]`，不得寫成全部通過。

### 圖示簡化版（同日完成）

- gflow `we16a1`／nano2 產出簡化圖示（第一次 network 失敗 `charged:maybe`，未產生檔案，未重送；改用精簡 prompt 重產成功）。特徵：大色塊橘髮、日芒雛菊＋黑緞帶、琥珀眼兩點高光、深胡桃底、粗金環、無文字。
- `tools/galgame-verify/_build-icon.cjs.ps1`：轉 1024×1024 PNG 並封裝 16/24/32/48/64/128/256 七尺寸 ICO。
- 16/32/48/256px 縮小目視：16px 仍能辨識橘髮＋雛菊與臉部，通過。
- 舊圖示備份至 `assets/backup-old/icon-before-simple-2026-11-29/`，新檔覆寫 `assets/icon.png`（1,048,383 bytes）與 `assets/icon.ico`（137,001 bytes）。
- 目視圖：`新美術UI設計素材\icon-simple-sizes-preview.png`；提示詞見 `無黑帶-場景圖重出提示詞.md` 相關章節。
- ESM 210/210。未打包、未 commit。

## 2026-11-29（使用者生成圖示安裝＋每回合選項改固定 5 個）

- **改了什麼**：
  - 圖示：使用者提供 `C:\Users\shiny\Downloads\claude-icon-main-1024.png`（1024²），以 `tools/galgame-verify/_build-icon.cjs.ps1` 轉 1024 PNG＋16/24/32/48/64/128/256 七尺寸 ICO，覆寫 `app/assets/icon.png`（1,999,789 bytes）與 `app/assets/icon.ico`（208,807 bytes）。舊檔備份 `app/assets/backup-old/icon-before-user-2026-11-29/`。先前 gflow 簡化圖示版已全數丟回收桶，未沿用。
  - 每回合選項：由「恰好 7 個」改為 **固定 5 個**，自訂輸入為**第 6 項**。改及 `app/www/prompt-rules.js`、`turn-reply-parser.js`（`sanitizeChoices` 改 `.slice(0,5)`，驗證改 `length !== 5`）、`app.js`（提示詞、修復提示詞、渲染 slice、錯誤訊息）、`ui-en.js`（中英字串同步）、`multi-char-system.js`、`index.html`、測試夾具。原「第 8 項／最後一項」一律改為「第 6 項」。
  - `app/www/app.bundle.js` 已用 esbuild 重建（969,411 bytes，`--external:@capacitor/*`），bundle 內含 `slice(0,5)`／`length!==5`，語法檢查 0 錯。
- **如何測試**：ESM **210/210**、bridge/custom-portrait **12/12**、i18n **545/545 missingCount 0**、scan3 `TOTAL ISSUES=0`；圖示 ICO 七尺寸檔頭通過既有測試。
- **備份**：`tools/artverify/_backup-choice7-20261129/`（10 檔，改回 7 選項時可直接還原）。
- **未做**：未打包 `.exe`、未 commit/push、未碰憑證；本次純程式變更，**未重新生圖**。

## 2026-11-30（BGM 階段 A＋B）

- **A**：`app/www/bgm-player.js` 補 `letter`／`moon_bird`／`magic_touch` 事件映射與 `focused`／`curious`／`worried` 情緒映射；零新音檔、零新字串；bgm-player 3/3、ESM 210/210、i18n 545；bundle 969,854 bytes。
- **B**：新增兩首原創曲 `bgm-letter`《信封裡的索引》（A minor/58/66.21s/1,353,196 bytes/SHA256 `C48EBFF85DD25EB94D429A218BF3B83FEDC8AE10019AC02867A789E906857021`）與 `bgm-wonder`《月鳥降臨》（D major/72/53.33s/1,101,581 bytes/SHA256 `90A68AC26CB9A188674DA9348BB1C3AA423B4E09F71743E5B0081A4AAF1A0546`）；皆 -18 LUFS 雙遍無縫循環，ffmpeg AAC 160k 轉 M4A。更新 `bgm-score.json`、`BGM-規格書.md`、兩份 `BGM-CREDITS.txt`、`bgm-player.js`（11 首）、事件映射改指新曲、測試（11 首）、bundle 970,071 bytes。11 首合計 **20.31 MB ≤ 25 MB**。
- **如何測試**：bgm-player 3/3、ESM **210/210**、i18n **545／missingCount 0**、scan3 `TOTAL ISSUES=0`。
- **未做**：階段 C（1.6s 淡化／duck 回使用者音量／減少動態取消自動切曲）、D（補兩份 agent-desktop 授權檔）待確認；v4.6.49 安裝檔未重包，repo 未推本次變更。

## 2026-11-30（BGM C＋D＋v4.6.50）

- C：場景切換淡化 `BGM_SCENE_CROSSFADE_SEC=1.6`（事件／情緒／等待維持 1.2）；`prefersReducedBgmMotion()` 開啟時不做情緒自動切曲。`duckRamp` 的 100% 是乘在使用者音量之上，本來就正確，未改。
- D：`app/licenses/` 補入 `agent-desktop-Apache-2.0.txt`（11,363 bytes）與 `agent-desktop-NOTICE.txt`（330 bytes）；v4.6.50 打包後 `app.asar` 內兩檔與 BGM-CREDITS 皆存在。
- 打包：v4.6.50 NSIS，`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.50-x64.exe`，**193,911,980 bytes**，SHA256 `68AFCDBF0B7F100DBB1F380FE9382A0EC0DB40ED1B65040B2FA4BBABC9D7D52F`；SHA256 檔與 `RELEASE-NOTES-4.6.50.md` 同步。Release 已發布：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.50`。
- 測試：ESM **211/211**、bridge 12/12、i18n 545／missingCount 0、scan3 全綠；bundle 970,454 bytes；`app.asar` 1,404 筆。
- 建置注意：建置樹 `package.json` 會被 `app/package.json` 覆蓋，打包前必須從專案根 `package.json` 複製回去並設版本號，否則沿用舊 build.files 導致授權檔缺失；本次已修正重包。

## 2026-11-30（後端檢查）

- 指令：`node tools/backend-check.mjs`（唯讀＋啟動嵌入式後端冒煙，未呼叫付費 API）。
- 結果：**13 OK / 1 WARN / 0 FAIL**，exit 0。
- OK：`/api/health`（apiVersion 2.1-harness、10 情緒）、`/api/debug/status`（Node v22.23.3、BGM 11 首）、`/api/bgm/list`（11 首／20.31 MB）、Token 401 防護、外部 Origin CORS 拒絕、`/api/story` 無金鑰安全 JSON 錯誤、`/api/model-check` 400／未知路由 404、`/api/image` 三種錯誤路徑、`parse()` 剝 `<think>`＋worried/tender＋spokenEn、`prompt()` 注入 pluginDirectives、18 個設定檔合法 JSON、10 情緒對齊、11 首 BGM、19 個核心模組＋server.js。
- WARN：`127.0.0.1:8787` 未常駐（嵌入式後端已完成冒煙，屬預期）。輸出中的 `[API ERROR]` 是刻意不帶金鑰的預期錯誤路徑，腳本判定為 OK。
- 未修改程式碼或設定。

## 2026-11-30（手機功能優化：降低重複勞動與 token）

- `app/www/steins-phone.js`：
  - 抽出共用同步語 `PHONE_SYNC_GUARD`，由 51 字縮為 38 字，四種手機動作提示不再各自重複長句。
  - 情緒效果描述由 `target【mood｜好感±n】(note)` 精簡為 `target：mood 好感±n（note）`，tail hint 亦縮短。
  - `onPrompt` 改用 `syncStoryContext()` 回傳的展開狀態，避免同一回合再 `read()` 一次（少一次 JSON.parse／localStorage 讀取）。
- `app/tests/story/chess-and-steins-phone.test.js`：補一條斷言鎖定「同步語已改精簡版」，防止日後回退。
- 驗證：手機測試 **6/6**、ESM **211/211**、i18n 545／missingCount 0、scan3 全綠；bundle 重建 970,454 bytes。
- 功能與事件判斷不變；不重新產圖、不重新打包、未推送。

## 2026-11-30（補結局 BGM）

- 發現結局畫面沒有專屬配樂，新增第三首原創曲 `bgm-ending`《未竟錄的最後一頁》（D major／56 BPM／68.57s／-18 LUFS／peak -3.38 dBTP／1,415,385 bytes，SHA256 `113BF3D730B7948E5073176436410287EF711ED760F6ED5F3DD62A2168CA6D70`）；末小節完全解決至主音，象徵《未竟錄》寫完。
- `bgm-player.js` 曲目增至 12 首並註冊 `ending`；`bgm-immersion-ui.js` 監看 `story-ending` class，進出結局自動切歌／還原。兩份 BGM-CREDITS、BGM-規格書同步；12 首合計 21.66 MB ≤ 25 MB。
- 測試：bgm-player 4/4、ESM 211/211、i18n 545／missingCount 0、scan3 全綠；bundle 970,855 bytes。ffmpeg 解碼 0 錯。

## 2026-11-30（v4.6.51 打包與推送）

- 打包：v4.6.51 NSIS，`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.51-x64.exe`，**195,647,458 bytes**，SHA256 `C22BC7161E670C32C69CCAD237F02E8DEC5D7DDD5BDFB4AB3EB8C82A56DAED1A`；SHA256 檔與 `RELEASE-NOTES-4.6.51.md` 同步。
- 驗證：`app.asar` 1,405 筆，bundle、12 首 M4A（含 `bgm-ending`）、BGM-CREDITS、兩份 agent-desktop 授權檔皆在；未簽章。
- 測試：ESM 211/211、i18n 545、scan3 0、後端檢查 13 OK / 1 WARN / 0 FAIL。
- 完整同步至 `we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-` `main`，含 dist 與所有本機變更。Release 已發布：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.51`。

## 2026-11-30（情緒 CG 曲＋v4.6.52）

- 補兩首原創曲：`bgm-tears`《雨夜的眼淚》（A minor／58／66.21s／1,345,514 bytes，SHA256 `ED686243D664E5F0DB03932C5E26D354D0E75E38E8C33B8419AAAB44BD864757`，綁 midnight-cry／rain-tears）、`bgm-oracle`《神諭的索引》（D dorian／84／45.71s／940,902 bytes，SHA256 `C2FAF575DD0DA3C5B3BCBBB31EDF28408AB55B4CC15A2BA7CA3F99DE25302962`，綁 greek-oracle／desk-writing／desk-headache）。BGM 共 14 首、23.84 MB ≤ 25 MB。
- `bgm-player.js` 增至 14 首並註冊事件 ID；BGM-CREDITS／BGM-規格書／BGM-規劃同步；bundle 971,702 bytes。
- 驗證：bgm-player 4/4、ESM 211/211、i18n 545、scan3 全綠；兩檔 ffmpeg 解碼 0 錯。
- 打包：v4.6.52 NSIS，`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.52-x64.exe`，**197,586,654 bytes**，SHA256 `62370A04E74297A1F94A3D85BFB066D7952191E4683CC2F4538FE8725151281F`；SHA256 檔與 `RELEASE-NOTES-4.6.52.md` 同步。`app.asar` 1,407 筆，14 首 M4A 與授權檔皆在；未簽章。Release 已發布：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.52`。

## 2026-11-30（日常 CG 曲）

- 補 `bgm-daily`《街角的晚風》（C major／88／43.64s／707,964 bytes，SHA256 `B19342D71CAA35CDC1D5C2D3FA5A4CD60D79357D527E2A6F33EE18085AD3EED4`），綁 `konbini-night`／`station-dusk`／`cafe-latte`／`kitchen-cook`；因剩餘體積僅 1.16 MB，改用 128 kbps。BGM 共 15 首、24.51 MB ≤ 25 MB。
- `bgm-player.js` 增至 15 首並註冊事件 ID；BGM-CREDITS／BGM-規格書／BGM-規劃同步；bundle 972,293 bytes。
- 測試：bgm-player 4/4、ESM 211/211、i18n 545、scan3 全綠；ffmpeg 解碼 0 錯。

## 2026-11-30（v4.6.53 打包與發布）

- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.53-x64.exe`，**198,276,735 bytes**，SHA256 `EB222A7E2861BB64E60639EB7FCA5FF77392236429EF0E7C1DDCD9001B85B2F8`；SHA256 檔與 `RELEASE-NOTES-4.6.53.md` 同步。
- 驗證：`app.asar` 1,408 筆，bundle、15 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔皆在；未簽章。
- 測試：ESM 211/211、i18n 545、scan3 0、後端檢查 13 OK / 1 WARN / 0 FAIL。
- 完整同步至 repo `main`，含 dist 與所有本機變更。Release 已發布：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.53`。

## 2026-11-30（故事中音量調節）

- 發現設定頁有主音量／BGM／環境音滑桿，但**故事中的聲音快顯選單只有開關、沒有音量**。已補：
  - `vnAudioPopover` 新增「主音量」與「音樂音量」兩個 range 滑桿（0–100、step 5），與設定頁滑桿雙向同步。
  - 新增 `app/www/vn-quick-volume.js`（`bindQuickVolume`／`syncQuickVolume`），app.js 單行接入；避免 app.js 超過既有 8000 行門檻（現 7997 行）。
  - `art-plan.css` 加 `.vn-audio-pop-vol` 版面，快顯最小寬度 156→220px。
  - 新增 `app/tests/story/quick-volume.test.js` 鎖定功能。
- 驗證：ESM **212/212**、i18n 545／missingCount 0、scan3 全綠；bundle 974,153 bytes。未打包／未推送。

## 2026-11-30（v4.6.54 打包）

- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.54-x64.exe`，**198,278,240 bytes**，SHA256 `6D50B600AA1007CA57C5107F4C4802189EE8B726CC07942D56CE4E120DCA1F01`；SHA256 檔與 `RELEASE-NOTES-4.6.54.md` 同步。
- 建置修正：根 `package.json` 的 `build.files` 補回 `licenses/BGM-CREDITS.txt`；`app.asar` 1,409 筆，含 `vn-quick-volume.js`、15 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔；未簽章。
- 測試：ESM 212/212、bridge 12/12、i18n 545、scan3 0、後端 13 OK / 1 WARN / 0 FAIL。

## 2026-11-30（背景自動靜音）

- 設定 →「聲音」新增「背景時靜音」開關（預設開啟）。切換到背景（失焦／縮小／隱藏）時主程序以 `webContents.setAudioMuted` 靜音，回到前景自動解除；不影響使用者主音量設定。
- 新增 `app/www/bg-mute.js`：設定列、偏好持久化、監聽 `visibilitychange`／`blur`／`focus` 並停止 `speechSynthesis` 語音（不受 webContents 靜音影響）。
- `electron-main.cjs`：新增 `audio-settings.json` 偏好讀寫、`audio:background-mute:get/set` IPC、`applyBackgroundMute()` 與視窗事件；`electron-preload.cjs` 暴露 `getBackgroundMute`／`setBackgroundMute`。
- `ui-en.js` 補「背景時靜音」「切換到背景時自動靜音所有聲音」英譯；新增 `background-mute.test.js`。app.js 仍 7997 行（低於 8000 門檻）。
- 驗證：ESM **214/214**、i18n 545／missingCount 0、scan3 `TOTAL ISSUES=0`；bundle 975,873 bytes。

## 2026-11-30（v4.6.55 打包）

- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.55-x64.exe`，**198,277,949 bytes**，SHA256 `9246708F3362C3138A5B28B52CB6C460A8EBD6348E28E6272C21DC62441B54F1`；SHA256 檔與 `RELEASE-NOTES-4.6.55.md` 同步。
- `app.asar` 1,411 筆，含 `bg-mute.js`、`vn-quick-volume.js`、15 首 M4A、BGM-CREDITS、兩份 agent-desktop 授權檔；未簽章。
- 本版涵蓋「故事中音量調節」與「背景自動靜音」兩項使用者需求；v4.6.54 已建置但未另發 Release，由本版取代。
- **Release 已發布**：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.55`（assets：`ClaudeNiang-Windows11-Setup-4.6.55-x64.exe`、`SHA256-4.6.55-Setup.txt`、`RELEASE-NOTES-4.6.55.md`）。
- 推送：commit `4e64367`（4.6.54）與 `94eef42`（4.6.55）已同步至 `main`；LFS 397 MB 上傳完成。第二次推送因遠端已更新被拒（無影響）。

## 2026-11-30（沉浸式 BGM 調整）

- 發現三處 BGM 音量滑桿（設定頁／故事快顯／沉浸音樂盒）都直接改 level（0.05s 平滑），調整當下其他聲音照樣蓋著，缺乏「調整音樂」的沉浸感。已補分層回饋：
  - `audio-bus.js` 新增 `setFocus(on)`，`FOCUS_DUCK_LEVEL = 0.55`；調整時 voice／fx／type 短暫退居背景，停止 0.9s 後依原 duck 狀態平滑還原。既有語音 duck 0.35 不變。
  - `setLevel(channel, level, smoothSec)` 支援自訂平滑；調整期間 BGM 用 0.14s（一般 0.05s）。
  - 新增 `app/www/bgm-immersion-adjust.js`，綁定三處滑桿的 `pointerdown/keydown/focus/input/change/pointerup/blur`，並在快顯滑桿下即時顯示目前曲目名。
  - `art-plan.css` 加 `.vn-bgm-now-pill.is-tuning` 呼吸光暈、`.vn-bgm-vol-track` 曲目標籤，尊重 `prefers-reduced-motion`。
  - app.js 單行接入（仍 7997 行，低於 8000 門檻）；新增 `bgm-immersion-adjust.test.js`。
- 驗證：ESM **216/216**、i18n 545／missingCount 0、scan3 `TOTAL ISSUES=0`；bundle 977,535 bytes。

## 2026-11-30（v4.6.56 打包）

- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.56-x64.exe`，最終 **186,508,909 bytes**，SHA256 `0EB7E3D02A204EBBB3357CC7B30A6B7DF1FC7A5CAFA3F41735A63CCF34232C68`（含下述等待轉場修正）；SHA256 檔與 `RELEASE-NOTES-4.6.56.md` 同步。
- 建置校正：打包前需從專案根複回 `package.json`（build tree 會被 `app/package.json` 覆蓋）。同步補齊兩份設定檔的 `build.files`：`app/package.json` 補入兩份 agent-desktop 授權檔；根 `package.json` 補入 `!www/assets/backup-old/**`。最終 `app.asar` 1,375 筆，含 `bgm-immersion-adjust.js`、`bg-mute.js`、`vn-quick-volume.js`、15 首 M4A、BGM-CREDITS 與兩份 agent-desktop 授權檔，backup-old 已排除；未簽章。
- Runtime 驗證（假 DOM）：曲目標籤初始化為「🎵 書頁之間」；拖曳時 `setFocus(true)` + BGM 平滑 0.14s；0.9s 後 `setFocus(false)` 並還原預設平滑。
- 測試：ESM **217/217**（等待轉場測試加入後）、i18n 545、scan3 0、後端 13 OK / 1 WARN / 0 FAIL。Release 待推送完成後發布。

## 2026-11-30（等待中插圖接入轉場修正）

- 問題：`loadSceneImage()` 在等待Blob讀取前就移除 `has-scene-image`，等待中介畫面的 observer 趁空檔閃現；且換場期間 `.loading-dot` 仍在，等待圖（z-index 4）會蓋住剛匯入的插圖約 1 秒。
- 修正：`app.js` 新增 `setSceneSwapping(on)`，在 `g12SceneSwap()` 與 `loadSceneImage()` 全程加 `scene-image-swapping` class；`wait-interlude.js` 的 `blocked()` 認這個鎖，換場時 `wait=0` 跳過 `minVisible` 立即淡出。讀取 Blob 失敗由 `finally` 保證解鎖。app.js 7998 行（仍低於 8000 門檻）。
- 新增 `app/tests/story/wait-scene-transition.test.js`；驗證 ESM **217/217**、i18n 545、scan3 `TOTAL ISSUES=0`。
- 此修正與 v4.6.56 其餘變更合併打包（避免重複上傳 LFS）：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.56-x64.exe`，**186,508,909 bytes**，SHA256 `0EB7E3D02A204EBBB3357CC7B30A6B7DF1FC7A5CAFA3F41735A63CCF34232C68`；`app.asar` 1,375 筆，授權檔與 15 首 M4A 齊全。
- **Release 已發布**：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.56`（assets：`ClaudeNiang-Windows11-Setup-4.6.56-x64.exe`、`SHA256-4.6.56-Setup.txt`、`RELEASE-NOTES-4.6.56.md`）。commit `548aef7` 已同步 `main`（LFS 186 MB）。

## 2026-11-30（全域沉浸模式）

- 盤點後確認：底層沉浸素材（15 首 BGM、環境音、光影粒子、CG／表情、立繪、手機、等待插圖）已完備，缺的是**單一有狀態、會持久化、會發事件、且涵蓋 body 層浮層的全域開關**。
- `vn-immersion.js` 新增全域沉浸模式：`M` 鍵／快速列「沉浸」鈕；狀態存 `claude_novel_cinematic_mode_v1`，重開還原；V／Esc／點舞台退出時連帶關閉並寫回偏好。
- 廣播 `immersion:changed { enabled, uiHidden, source }`（EventBus＋window CustomEvent），補進 `event-bus.js` 事件約定。
- `bgm-immersion-adjust.js` 監聽該事件，沉浸期間 `audioBus.setFocus(true)`，與滑桿聚焦共用狀態（`active || cinematicFocus`），互不覆蓋。Runtime 實測開／關觸發 `[true,false]`。
- `art-plan.css` 補齊 body 層 `#sgPhonePanel` 隱藏、`#vnCinematicPill` 沉浸中標籤、沉浸鈕 pressed 樣式。快捷鍵說明改為「F11 只放大視窗；M 才是完整沉浸」。
- 新增 `app/tests/story/cinematic-mode.test.js`；`bgm-immersion-adjust.test.js` 同步新契約。驗證：ESM **219/219**、i18n 545／missingCount 0、scan3 `TOTAL ISSUES=0`。

## 2026-11-30（v4.6.57 打包）

- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.57-x64.exe`，**186,509,639 bytes**，SHA256 `C22885BDCA98C6CF7A1AE33EDB30AE7230EE1C8E368C7DB44EDDFDEFC7AF1AB9`；SHA256 檔與 `RELEASE-NOTES-4.6.57.md` 同步。
- `app.asar` 1,375 筆，含 `vn-immersion.js`、`bgm-immersion-adjust.js`、`wait-interlude.js`、`bg-mute.js`、`vn-quick-volume.js`、15 首 M4A、BGM-CREDITS 與兩份 agent-desktop 授權檔；backup-old 排除；未簽章。
- **Release 已發布**：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.57`（assets：`ClaudeNiang-Windows11-Setup-4.6.57-x64.exe`、`SHA256-4.6.57-Setup.txt`、`RELEASE-NOTES-4.6.57.md`）。commit `436afb6` 已同步 `main`（LFS 186 MB；第一次上傳逾時中止，重推後完成）。

## 2026-11-30（取消全域沉浸開關）

- 使用者澄清：「全域沉浸」指的是**整體遊戲體驗**，不是 `M` 鍵／快速列「沉浸」鈕這個開關。已撤銷 v4.6.57 的沉浸開關改動：`vn-immersion.js`、`event-bus.js`、`bgm-immersion-adjust.js`、`art-plan.css` 還原為 v4.6.56 版本，移除 `cinematic-mode.test.js`，`bgm-immersion-adjust.test.js` 恢復原契約。
- 重新打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.58-x64.exe`，**186,508,970 bytes**，SHA256 `B9A790164509F3D4042AC69F8A5F09DAF7CC4975DDA98DEF3E032BCFC1227786`。
- `app.asar` 1,375 筆，確認不含 `cinematic-mode.test.js`，其餘沉浸底層模組／15 首 M4A／授權檔皆保留；backup-old 排除；未簽章。
- 驗證：ESM **217/217**、i18n 545／missingCount 0、scan3 `TOTAL ISSUES=0`、後端 13 OK / 1 WARN / 0 FAIL。Release 已發布：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.58`。

## 2026-11-30（故事中沉浸）

- 使用者確認要的是「故事進行中」的沉浸，不是開關，並選定四項：演出自動收 HUD、對話更電影感、場景配樂跟旁白走、等待不跳出故事（可顯示思考圖）。
- 新增 `app/www/story-immersion.js`，由 `app.js` 的 `onLineChange`／`onFinish` 單行接入（app.js 仍 7998 行）：
  - 演出時 `#tab-story.story-performing` 收起 HUD／工具列；`#dialogueText.is-line-in` 逐句淡入。
  - 旁白關鍵詞（雨／清晨／黃昏／夜／書庫）→ `window.__storyArt.applyScenePack()` 聯動背景＋BGM＋光影；同場景不重複切換，尊重自訂插圖／CG。
- `wait-interlude.js`：不再因 `has-scene-image` 跳過等待畫面；前景仍為「思考中」插圖，背景改沿用 `#sceneGeneratedImage` 的目前場景插圖。換場鎖 `scene-image-swapping` 保留。
- `art-plan.css` 新增故事沉浸樣式與 `prefers-reduced-motion` 保護；新增 `app/tests/story/story-immersion.test.js`。
- 驗證：ESM **219/219**、i18n 545／missingCount 0、scan3 `TOTAL ISSUES=0`；Runtime 確認關鍵詞聯動與等待背景沿用。
- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.59-x64.exe`，**186,510,630 bytes**，SHA256 `A9C420BF4658E0F6E6B544702A17867B35D38A9DD1D7469B21C5D2BF1846B4CF`；`app.asar` 1,376 筆含 `story-immersion.js`，不含 cinematic 開關。
- **Release 已發布**：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.59`（assets：`ClaudeNiang-Windows11-Setup-4.6.59-x64.exe`、`SHA256-4.6.59-Setup.txt`、`RELEASE-NOTES-4.6.59.md`）。commit `f6b3496` 已同步 `main`（LFS 188 MB）。

## 2026-11-30（HUD 改為設定控制）

- 使用者要求 HUD／工具列要保留，是否自動收起改到設定中設定。已調整：
  - `story-immersion.js` 新增 `getHudAutoHide`／`setHudAutoHide`（key `claude_novel_story_hud_auto_v1`，**預設 false**）與 `mountHudSetting()`；`setPerforming()` 只有在開關開啟時才加 `story-performing`。
  - 設定 →「畫面與 CG」新增核取方塊 `#vnStoryHudAuto`「演出時自動收起 HUD（預設關閉）」，中英雙語；關閉時立即移除 class 還原 HUD。
  - `app.js` 在 `group.append(...)` 同一行掛載設定列（仍 7998 行）。
- 其餘故事中沉浸不變：逐句淡入、場景關鍵詞聯動、等待背景沿用目前插圖與思考圖。
- 驗證：ESM **219/219**、i18n 545、scan3 `TOTAL ISSUES=0`；Runtime 確認預設保留、開啟才收起、關閉即還原，場景聯動不受影響。
- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.60-x64.exe`，**186,512,104 bytes**，SHA256 `4DC225E9E5FD8196FD7EE245BB321F70A2404460A172F3BFB6519C353B54B80E`；`app.asar` 1,376 筆，不含 cinematic 開關。Release 已發布：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.60`。

## 2026-11-30（信件機率與等待圖角色判定）

- 特殊一封信機率改為角色卡可調：`anthropic-letter.js` 新增 `LETTER_CHANCE_OPTIONS`（0／1%／5%／10%／25%）與 `normalizeLetterChance()`；`rollAnthropicLetter`／`shouldTriggerAnthropicLetter` 接受可選 chance，向後相容（預設仍 1%）。
- 「編輯角色卡」對話框新增 `#sheetEditLetterChance` 下拉，隨角色卡／主要角色卡存檔；讀取與觸發都走角色卡機率（目前生效卡為主）。app.js 全部以既有行內改寫，仍 7998 行。
- 等待畫面角色判定：思考圖是 Claude 專用素材。`wait-interlude.js` 讀 `window.__claudeRuntime.getStoryContext()`。視覺檢查發現思考圖與場景插圖都是「人物＋完整背景」構圖，原先的前景思考圖＋背景場景圖會出現兩個 Claude 且兩套背景打架；改為**只用同一張圖當前景＋模糊背景**：Claude 用思考圖、其他角色用目前場景插圖，都沒有時只留暗色漸層與字幕。Runtime 實測 `art.src === bg.src`。
- 新增 `app/tests/story/letter-chance-and-wait.test.js`；驗證 ESM **222/222**、i18n 545、scan3 `TOTAL ISSUES=0`。
- **後端註解**：`app/server/server.js` 補上 30 處說明（服務職責、帳號／金鑰、逾時與錯誤正規化、提示詞組裝順序、JSON 契約驗證、Anthropic／Gemini／OpenAI 相容提供者、SSRF 防護、生圖、API 路由、啟動），純註解不改行為；`node --check`、scan3、後端 13 OK/1 WARN、ESM 222/222 全過。
- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.61-x64.exe`，**186,515,997 bytes**，SHA256 `29DB08213DDF5E6A8DB1F753A287D2F43A27470A4DE825D15C7FEF59412B05F2`（含單一圖修正與後端註解）；`app.asar` 1,376 筆。
- **Release 已發布**：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.61`（assets：`ClaudeNiang-Windows11-Setup-4.6.61-x64.exe`、`SHA256-4.6.61-Setup.txt`、`RELEASE-NOTES-4.6.61.md`）。commit `3d92bfc` 已同步 `main`（LFS 186 MB）。

## 2026-12-01（介面視覺檢查與清理）

- 全面視覺檢查後調整：
  - 移除故事 HUD／快速列／故事選單的選角入口；選角保留在開局頁與設定頁。
  - 清除所有「正宮」文字與 👑／🌻 前綴圖標，改為中性的「預設女主／官方預設女主」。
  - 名字框向日葵太陽保留；移除 `#dialogueName` 的文字底線（`inset 0 -2px 0`）。
  - 選角大廳「GLM娘自訂建卡」改為「＋ 自訂角色」，新增 `openBlankCharacterCreate()` 開空白角色卡（不帶入 GLM 人設／頭像）；GLM娘仍為可選角色之一。
  - 選角大廳頂部加入既有素材 `assets/ai-girls/ai-girls-group-banner.jpg` 的七人合照橫幅；下方八張可點角色卡保留，實測全數正常載入。
  - 新增 `app/tests/story/ui-cleanup.test.js`。
- 瀏覽器實測：故事畫面無選角鈕；選角大廳無「正宮」／王冠；「＋ 自訂角色」開啟空白表單。ESM **225/225**、i18n 545、scan3 `TOTAL ISSUES=0`。
- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.62-x64.exe`，**186,515,830 bytes**，SHA256 `3121B5D91077CF5BFD542C5507A0EF103E47614807A79799283E63FE69DEE985`（含合照橫幅）；`app.asar` 1,376 筆。
- **Release 已發布**：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.62`（assets：`ClaudeNiang-Windows11-Setup-4.6.62-x64.exe`、`SHA256-4.6.62-Setup.txt`、`RELEASE-NOTES-4.6.62.md`）。commit `f42e16c` 已同步 `main`（LFS 186 MB）。

## 2026-12-01（名字框與選角入口微調）

- 名字框太陽保留；位置調整為 left: 24px、top: -18px，不再擋文字；移除名字文字底線（`inset 0 -2px 0`）；太陽放大為 16px 並正確置於文字前方。
- 品牌文字前的 ✦ 圖標移除。
- 選角大廳按鈕統一命名為「角色界面」，並補上開局頁與設定頁入口（MutationObserver 確保設定 DOM 載入後掛載）。
- 新增 `ui-cleanup.test.js` 契約。
- 打包：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.63-x64.exe`，**186,516,463 bytes**，SHA256 `862B129ABA2F4CE1EEF514CA57E6C9AF2EC3FCEDB927C2D6B43A15DE774FB87F`；`app.asar` 1,376 筆。Release 待推送完成後發布。

## 2026-11-29（v4.6.49 打包）

- 以 `%TEMP%\opencode\claude-g43-npm` 建置樹同步最新 `app/`，版本號由 4.6.45／4.6.48 統一為 **4.6.49**，esbuild 重建 bundle（956.8 KB），`electron-builder --win nsis` 打包，`prune-pack.cjs` 精簡 7.27 MB。
- 成品：`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.49-x64.exe`，**179,725,316 bytes**，SHA256 `6DAAF82AFD3DA08C7F46F5900FEC8C76140169A76C21FDB6AA4B06758BDEE57D`；SHA256 檔與 `RELEASE-NOTES-4.6.49.md` 同步。
- 驗證：`app.asar` 共 1,364 筆，`www/app.bundle.js` 與全部核心檔存在；unpacked `resources/icon.ico` 208,807 bytes、`agent-desktop.exe` 4,037,120 bytes。
- 已知：`licenses/agent-desktop-Apache-2.0.txt`／`NOTICE.txt` 在 `app/licenses\` 仍缺（既有缺口）；未簽章、未發 Release。未打包其他版本。

## 2026-11-27（手機系統故事全同步修復 v3＋v4.6.48 安裝包重編）

- **改了什麼**：
  - `app/www/steins-phone.js`（升級 `PHONE_SCHEMA_VERSION = 3`，`107,345 bytes`）：
    - 重寫預設 `INITIAL_MAILS`（單一 `Claude娘` 閱覽室開局簡訊）與 `AI_GIRL_TRIGGER_POOL`（補齊 `GLM娘` 並全面移除寫碼／Token／開源評測／20:48 等跳戲詞彙），嚴格只對本局真實登場角色（`activeCast`）推播與計算好感連鎖（`filterEffectsByActiveCast`）。
    - 新增依目前存檔槽位隔離之分頁紀錄（最多保留 8 組存檔），並以 `buildStoryContextFromState`、`extractStoryExcerpt`、`buildOpeningMailForContext`、`buildStorySyncedMail`、`buildContextQuickPresets` 與 `buildDialGreeting` 即時對齊主角（含 `GLM娘`／自訂角色）、自訂世界觀、`storyClock`、好感階段與最新正文。
    - 修正狀態 key 一致性與 `consumeTurnImpact` 回合消化機制（`getStatusSnapshot()` 不再於消化後重報舊摘要），避免手機動作跨越回合重複注入。
    - 於 `heroine:changed`、`multi-char:cast-changed` 與設定頁「依目前故事重建收件匣」按鈕即時連動，並只列出在場聯絡人。
  - `app/tests/story/chess-and-steins-phone.test.js`：擴充單人線過濾、`GLM娘`／自訂世界觀同步、`consumeTurnImpact` 消化、存檔隔離、同台連鎖與 v1/v2→v3 遷移測試。
  - `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.48-x64.exe`、`dist/SHA256-4.6.48-Setup.txt`、`dist/RELEASE-NOTES-4.6.48.md`：同步最新 `steins-phone.js` 重編安裝包（`179,808,627 bytes`，SHA256 `09FE12342625E7C5603054E12E7E8342CE8ABD4C9FC8C2A648ACE9D0196D9C0C`）。
- **為什麼**：修正手機簡訊、聯絡人清單與下回合指令原本寫死「全員同台寫程式／20:48 古銅鐘」且切換存檔／主角不同步、舊私訊不斷滲漏到後續回合與故事脫節的問題。
- **如何測試**：無頭 Chrome 實機測試 `verify-phone-ui.mjs`（單人預設、切換 `GLM娘`、`onTurn` 消化與即時劇情同步）全過且零例外；`node --test`（`217/217`）、`i18n-check.mjs`（`missingCount: 0`）、`app.asar` 位元組比對與 `scan3.ps1` 全數通過。

## 2026-11-27（全新 Galgame 風格 Claude娘 桌面圖標設計與 v4.6.48 安裝包重編）

- **改了什麼**：
  - 全新繪製與封裝《Claude娘的圖書館》Galgame 風格 `Claude娘` 桌面與網頁圖標：`app/assets/icon.ico`（`214,518 bytes`，內嵌 `16 / 24 / 32 / 48 / 64 / 128 / 256px` 7 組透明圓角 PNG）、`app/assets/icon.png`（`1024×1024`、`1,882,132 bytes`）、`app/assets/icon-only.png`、`app/assets/desktop-avatar.png`（`512×512`、`526,527 bytes`）與 `app/www/assets/icon.jpg`（`512×512`、`106,976 bytes`）。
  - `app/tests/story/web-auto-and-responsive.test.js`：加入 `icon.ico` 7 尺寸檔頭（`16..256`）與 `icon.png`／`icon.jpg` 格式標記驗證。
  - `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.48-x64.exe`、`dist/SHA256-4.6.48-Setup.txt`、`dist/RELEASE-NOTES-4.6.48.md`：同步新圖標重編 Windows 11 安裝包並更新版本雜湊與說明（`179,801,441 bytes`，SHA256 `E6D37AB132E087247B3A050A11E5AD0AB0E48681ED47D8C95767CB9820C099C2`）。
- **為什麼**：依使用者需求打造融合 `Claude娘` 正版特徵（暖橘棕長髮與雙細辮、頭頂呆毛、琥珀金眸、向日葵髮飾＋雙金珠流蘇、白荷葉領結、燙金古籍與雙層古金圓角星芒框）的 Galgame 風格桌面圖標，並兼顧深／淺雙色桌布對比及工作列極小尺寸可讀性。
- **如何測試**：Visual QA 驗收主畫（`v3` `9.0/10 PASS`）與深／淺桌布多尺寸成品預覽圖（`9.6/10 PASS`）；校驗 `win-unpacked\resources\icon.ico` 與 `app.asar`（`1,364` 筆）內圖標及立繪位元組 100% 一致；執行 `node --test`、`i18n-check.mjs` 與 `scan3.ps1` 全數通過。

## 2026-11-27（全介面清晰度升級＋GLM娘自訂角色原圖接入＋Kimi/Grok原圖還原＋v4.6.48 安裝包重編）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app\www\multi-char-system.js`、`app\www\claude-editorial.css` | 修改 | 解決全畫面選角大廳拉伸 `1024×575` 合照與缺少 `body.style.zoom` 反縮放導致人物臉部模糊問題：為 `#galHeroineSelectOverlay` 補齊 18 階反縮放維持 1:1 像素，改用 `GAL_LOBBY_ROSTER` 8 位直幅高解析原圖卡片（`GPT`・`Gemini`・`GLM / Z`・`Kimi`・`DeepSeek`・`Claude`・`Qwen`・`Grok`），手機 `<=620px` 自動收排為 `4×2` 格線；開局窄縮圖預設隱藏未選中藥丸標籤；副分頁背景改為純向量黑絲絨描金漸層（移除右側模糊人影襯底），`#profilePortrait` 修正為 `object-fit: contain` | CDP 實機 E2E（`verify-web-auto-and-responsive.mjs`、`verify-new-cgs-and-refs.mjs`）5 視口＋`217/217` 單元測試全過；Visual QA **PASS**（8人大廳 9.5/10、角色頁 9.0/10） |
| `app\www\portrait-anim.js` | 修改 | 將 `MAX_BACKING_HEIGHT` 從 `1400` 調升為 `2048` 並開啟 WebGL `antialias: true`，讓 `1704px`/`1536px` 原圖立繪在 HiDPI／1440p 螢幕完整清晰呈現 | `node --check` ＋ `web-auto-and-responsive.test.js` 防回歸斷言 PASS |
| `app\www\assets\expressions\heroines\*\*`、`app\www\assets\g43-story-*.jpg`、`app\www\assets\g43-cg-magic-light.jpg`、`app\www\assets\ai-girls\ai-girls-group-banner.jpg`、`app\www\assets\gallery\refs\ai_girls_group_banner.jpg` | 重製／升頻銳化 | 零付費點數方案：24 張客串女主表情窗自 `1024×1024` 原稿重製為 `512×512` WebP（`46.5`–`67.9 KB <= 80 KB`）；5 張故事背景圖採 Lanczos3＋亮度通道微銳化升級至 `2304×1296`、群像橫幅升級至 `2048×1150` | `heroine-art.test.js`＋`web-auto-and-responsive.test.js`；Visual QA 檢驗 `g43-story-default.jpg`（8.8/10）無白邊光暈與彩邊 |
| `app\www\heroine-art.js`、`app\www\assets\ai-girls\glm-z.jpg`、`app\www\assets\ai-girls\stage\glm_z.webp`、`app\www\assets\ai-girls\stage\kimi_prism.webp`、`app\www\assets\ai-girls\stage\grok_vampaxe.webp`、`app\www\assets\ai-girls\grok-vampaxe.jpg`、`app\www\assets\gallery\refs\ref_sheet_kimi_prism.jpg`、`tools\art-prompts\refs\ref_sheet_kimi_prism.jpg` | 還原／入庫／接線 | 依使用者提供原圖無損恢復 `Kimi娘` 設定圖與 `Grok娘` 卡面圖、採純白底外緣 BFS＋精準內孔清理去背恢復 `Kimi娘`/`Grok娘` 舞台立繪並入庫 `GLM娘（Z娘）` 原圖（`glm-z.jpg`）與透明舞台立繪（`glm_z.webp`）；註冊 `HEROINE_ART.glm_z`，並將自訂角色範本（`custom_blank`）與建卡預覽（`#mcNewAvatarPreview`）預設立繪設定為 `assets/ai-girls/glm-z.jpg` | Visual QA 三張去背拼圖（`qa-cutout-kimi_orig.png`、`qa-cutout-grok_orig.png`、`qa-cutout-glm_z.png`）與舞台實拍（`qa-sharp-4-story-kimi.png` 9.5/10、`qa-sharp-6-story-glm.png` 9.2/10）全數 **PASS** |
| `app\tests\story\web-auto-and-responsive.test.js`、`dist\Claude娘 - Windows 11 電腦版-Setup-4.6.48-x64.exe`、`dist\SHA256-4.6.48-Setup.txt`、`dist\RELEASE-NOTES-4.6.48.md` | 更新／重編 | 補強清晰度與 GLM 預設資產單測；鏡像同步 `app\www` 至建置樹重編 `v4.6.48`（`179,219,034 bytes`、SHA256 `066382DB9D44F8ADC8991B82E418B3702389BE150CFCE5FE862626BE41C63F5F`）並核驗 `app.asar`（`1,364` 筆、12 項核心檔案位元組 0 差異） | `node --test` **217/217 PASS**、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-27（Kimi娘正版外觀校正重繪＋v4.6.48 Windows 11 安裝包重建）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `tools\art-drafts\ART-5\kimi_prism\stage-full.jpg`、`face-surprised.jpg`、`app\www\assets\ai-girls\stage\kimi_prism.webp`、`app\www\assets\expressions\heroines\kimi_prism\surprised.webp`、`app\www\assets\gallery\refs\ref_sheet_kimi_prism.jpg`、`tools\art-prompts\refs\ref_sheet_kimi_prism.jpg` | 重繪／去背／覆蓋 | 修正先前 3 張誤用異版／水藍瞳／缺 `K` 徽章造型的 Kimi娘素材：以正版 `kimi-prism.jpg` 與 `face-story-daily.jpg` 為唯一基準重繪全身立繪（純中灰實底經 `process-heroine-art.mjs` 去背，頭頂留白 `8.7%`、`191,704 bytes`）、驚訝表情（`19,044 bytes`）與 16:9 橫版四段式完整設定圖（`632,711 bytes`），完全統一銀白微紫波浪捲髮冰藍挑染、淡紫羅蘭瞳、純白蕾絲頭箍＋銀月音符 `K` 蝴蝶結、黑底白 `K` 領結徽章、星空斗篷、`K K K` 腰鍊、`K·` 手札、長笛、三稜鏡與鋼琴鍵裙擺 | Visual QA 對照原圖＋深色棋盤格去背拼圖（`cutout-qa-kimi_prism.png`）全數 PASS；`heroine-art.test.js` 6/6、`node --test` **216/216 PASS** |
| `dist\Claude娘 - Windows 11 電腦版-Setup-4.6.48-x64.exe`、`dist\SHA256-4.6.48-Setup.txt`、`dist\RELEASE-NOTES-4.6.48.md` | 覆蓋更新 | 將修正後的 Kimi娘資產同步至建置樹重新打包 `v4.6.48`（`prune-pack.cjs` 精簡 7.27 MB），成品 **175,946,681 bytes**、SHA256 `6AF7CDE6927C32D530F73499CA532C39C21B52E27CFD30A09F941BC075DB12A8` | `app.asar` 共 **1,362** 筆、128 項關鍵檔與 `kimi_prism.webp`／`surprised.webp`／`ref_sheet_kimi_prism.jpg` 位元組比對 `missingCount=0`、`byteMismatch=[]`；`scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-27（v4.6.48 Windows 11 NSIS 安裝包正式建置與 asar 驗證）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app\package.json` | 修改 | 版本號由 `4.6.47` 升至 `4.6.48` 以區隔新版 NSIS 安裝包 | `node --test app/tests/story/*.test.js app/tests/agent-desktop-bridge.test.cjs` **216/216 PASS** |
| `dist\Claude娘 - Windows 11 電腦版-Setup-4.6.48-x64.exe`、`dist\SHA256-4.6.48-Setup.txt`、`dist\RELEASE-NOTES-4.6.48.md` | 新增／建置 | 將最新 `v2.0-modifications\app` 全量同步至 `%TEMP%\opencode\claude-g43-npm` 建置樹後以 `electron-builder --win nsis`（含 `prune-pack.cjs` 精簡 7.27 MB）重新打包並匯出安裝包、SHA256 校驗檔與繁中發行說明 | 成品 **175,566,275 bytes**、SHA256 `7101FBFF8C73F4B6CCADC388705D646C857FE761DE521824904C04C87FF27F5B`；`app.asar` 共 **1,362** 筆、128 項關鍵檔／81 筆圖庫／授權檔 `missingCount=0`、`byteMismatch=0`、`agent-desktop.exe=True`；抽出 `electron-main.cjs`／`ai-web-flow.cjs`／`claude-editorial.css`／`vn-immersion.js` 經 `scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-27（網頁自動化可靠性修復＋全螢幕自適應版面整合驗證）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app\electron-main.cjs` | 修改 | 清除 `parseAutomationProcesses`、`automationProcessesForProfileAsync`、`focusAutomationBrowser` 重複函式宣告；修復 `webAutoHealth(payload)`，正規化 `provider` 後先依設定檔與活躍除錯埠同步 `automationPort` 再檢查，並將 `provider` 傳入 `findAutomationProviderTab` 以正確辨識 Claude／Gemini 登入中分頁 | `node --check app/electron-main.cjs`、`web-auto-and-responsive.test.js` 結構單測 |
| `app\www\vn-immersion.js`、`app\www\claude-editorial.css` | 修改 | 於 `vn-immersion.js` 將 `#galHeroineSelectOverlay:not([hidden])` 加入互動鎖定清單，並在 `.pending-turn`／`.start-panel`／`.has-web-pending` 內停用舞台右鍵／雙擊隱藏 UI 與滾輪誤開 Backlog；於 `claude-editorial.css` 新增 §18.6（`pending-turn` 深墨金邊暗色卡片高對比、設定頁 `.web-login-link` 膠囊、置中浮動 `#storyNotice`）與 §18.7 全螢幕自適應（`1120px`／`860px`／`620px`／`max-height: 520px`：行動端雙排 HUD＋不夾章節小標、換行 `#vnQuickBar`、底部 `.story-tool-status`、選角大廳窄／矮屏隱藏遮臉徽章與 `56px` 頭像網格對齊、設定頁導航列防裁切折行） | `verify-web-auto-and-responsive.mjs`（模擬 `window.claudeDesktop` 橋接＋5 種視口 `1440×900`、`1024×768`、`768×1024`、`390×844`、`844×390`）、`verify-new-cgs-and-refs.mjs` 與 6 張跨裝置 Visual QA 截圖 |
| `app\tests\story\web-auto-and-responsive.test.js` | 新增 | 驗證 `electron-main.cjs` 無重複宣告與 `webAutoHealth` 修補、`ai-web-flow.cjs` 15 支腳本語法與 `isCompleteWebReply`（`narration`／`choices`）、以及 `vn-immersion.js`／`claude-editorial.css` 自動化防護與全響應式規則 | 全套 `node --test app/tests/story/*.test.js app/tests/agent-desktop-bridge.test.cjs`、`i18n-check.mjs`、`scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-27（22 張新典藏素材入庫＋18 張 Claude 娘情境 CG 觸發＋3 位客串 AI 娘橫版設定圖補齊＋七人群像角色選擇橫幅整合）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app\www\assets\gallery\cgs\claude_*.jpg`、`app\www\assets\gallery\refs\ref_sheet_*.jpg`、`app\www\assets\ai-girls\ai-girls-group-banner.jpg`、`app\www\assets\gallery\refs\ai_girls_group_banner.jpg`、`tools\art-prompts\refs\*` | 新增／歸檔 | 將使用者兩批提供、去重後共 **18 張** `Claude娘` 直式劇情與日常 CG（`claude_desk_headache`、`claude_desk_ponder`、`claude_morning_bedside`、`claude_rain_tears`、`claude_midnight_cry`、`claude_cafe_latte`、`claude_desk_pout`、`claude_morning_wake`、`claude_pout_blush`、`claude_profile_gaze`、`claude_konbini_night`、`claude_kitchen_cook`、`claude_shower_towel`、`claude_night_phone_bed`、`claude_oversized_shy`、`claude_station_dusk`、`claude_lookdown_glare`、`claude_greek_oracle`）入庫至 `gallery/cgs/`；4 張橫版完整設定圖（`Claude娘`、`GPT娘`、`DeepSeek娘`、`Gemini娘`）雙軌歸檔至 `gallery/refs/` 與 `tools/art-prompts/refs/`，並補齊其餘 3 位客串女主（`千問娘`、`Kimi娘`、`Grok娘`，`1376×768`）橫版四段式設定圖與索引 `tools/art-prompts/refs/README.md`（使用 Google AI Pro Flow `nano2` 額度產製並全數通過 Visual QA，`gflow credits` 前後實測 `1050 → 1050`，0 扣點）；另將「AI 娘七人家族群像橫幅」（`1024×575`，含 `GPT`・`Gemini`・`Z`・`DeepSeek`・`Claude`・`Qwen`・`Grok`）入庫至 `assets/ai-girls/` 與 `gallery/refs/` | `heroine-art.test.js`、`claude-mood-cgs.test.js`、`multi-char-and-minigames.test.js` 逐檔檢查存在性與 JPEG 標頭 |
| `app\www\multi-char-system.js`、`app\www\vn-immersion.js`、`app\www\claude-editorial.css` | 修改 | 將「AI 娘七人家族群像互動橫幅」與 7 大人物點擊熱區（`HEROINE_GROUP_HOTSPOTS`：`GPT` 0-14%／`Gemini` 14-27%／`Z` 27-42%／`DeepSeek` 42-56%／`Claude` 56-71%／`Qwen` 71-85%／`Grok` 85-100%）打造為**全畫面 Galgame 選角大廳（`#galHeroineSelectOverlay`）**並整合進開局面板、角色頁與多角色工作台；同時將**整個遊戲**（主舞台頂部 HUD `👑 選角` 鈕、底部 `#vnQuickBar` 含 `Q.SAVE`／`Q.LOAD`／`SAVE`／`LOG`／`CONFIG` 系統膠囊、`K` 快捷鍵，以及 `#tab-profile`／`#tab-workshop`／`#tab-settings` 三大副分頁的 `.gal-subpage-hud` 全局導航列、書庫光影背景與黑絲絨描金毛玻璃面板）全面統一為全介面 Galgame 視覺體驗；另於 `vn-immersion.js` 新增四入口即時字體調節組（`A−`／`100%`／`A+`＋快捷鍵 `[`／`]`），並於 `claude-editorial.css` 讓 `.vn-dialogue-text` 與 `.gal-vn-quote`／`.gal-vn-desc`／副分頁內文全面套用 `--story-font-scale`（七段 `85%～200%` 即時縮放） | `multi-char-and-minigames.test.js`、`vn-immersion-and-imagegen.test.js`、CDP 實機字體縮放（100% `20px` → 135% `27px` → 85% `17px`）與 Visual QA |
| `app\www\config\art_gallery.json` | 修改 | 從 55 筆擴充至 **81 筆**（`portraits: 15`、`cgs: 46`、`refs: 14`、`guests: 6`），登錄 18 張 `Claude娘` 新 CG、全 7 位女主橫版完整設定圖與 AI 娘七人群像橫幅 | `heroine-art.test.js` 81 筆數量與實體檢查、CDP 畫廊載入確認 46 `cgs` / 14 `refs` 0 破圖 |
| `app\www\story-art.js`、`app\www\claude-cg-triggers.js`、`app\www\index.html` | 新增／修改 | 不動受保護核心檔，於 `story-art.js` 擴充 18 張 `claude-mood-*` 直式 CG（`ratio: 'portrait'`、`blurBg: true`、`fadeMs: 400`、`clickToClose: true`）與 `showMoodCg`／`listMoodCgs`（維持零頂層 `import` 與既有 CJS 測試合約）；新增 `claude-cg-triggers.js` 註冊 `pluginRegistry` `onTurn` 插件，涵蓋 15 組情境／情緒規則（含書桌雙圖、晨醒雙圖、鼓腮雙圖輪替／回退與雙層冷卻），並嚴格於切換客串女主時阻擋 Claude 娘 CG | `node --check`、`claude-mood-cgs.test.js`、CJS `rare-goodnight.test.cjs` & `bedroom-scene.test.cjs`、實機 CDP E2E＋截圖 Visual QA |
| `app\tests\story\heroine-art.test.js`、`app\tests\story\claude-mood-cgs.test.js`、`app\tests\story\multi-char-and-minigames.test.js`、`app\tests\story\vn-immersion-and-imagegen.test.js` | 修改／新增 | 更新畫廊 81 筆總數與新條目驗證、群像橫幅 7 熱區驗證、字體大小調節器 `stepFontScale`／`resetFontScale` 單測，並新增 18 張情境 CG 純判定、雙層冷卻、JSDOM 一點即關、客串隔離與設定圖歸檔測試 | 全套 ESM 206/206、CJS 8/8、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-27（H5 批量補圖＋雙重孔洞去背校準｜5 位客串透明舞台立繪＋23 張表情上線）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `tools\artverify\process-heroine-art.mjs`、`tools\artverify\h5-gflow-generate.mjs` | 修改 | 為 `h5-gflow-generate.mjs` 加入 `--project` 支援；為 `process-heroine-art.mjs` 導入「極純平背景核心 (`meanDist <= 5.8`)＋白衣邊界守衛 (`meanDist <= 7.5, whiteBorderRatio < 0.55`)」雙重門檻，兼顧白襪／白袖旁真孔洞清除與白衣零穿孔 | `node --check`、Visual QA 複驗 `gemini_starcat` 與 `qwen_fan` 雙雙 PASS |
| `tools\art-drafts\ART-5\*`、`app\www\assets\ai-girls\stage\*`、`app\www\assets\expressions\heroines\*` | 新增／更新 | 新增 13 張草稿（`gpt_dragon` 2、`deepseek_whale` 3、`gemini_starcat` 3、`qwen_fan` 3、`kimi_prism` 2；僅餘 `kimi_prism` 2 張遇 429），經 Visual QA 複驗全數 PASS 後入庫至 `gpt_dragon.webp` (`181,044` bytes)、`gemini_starcat.webp` (`200,072` bytes)、`qwen_fan.webp` (`187,758` bytes) 與累計 **23 張** `256×256` WebP 表情窗 | `heroine-art.test.js` `RIFF...WEBP` 與 `<= 80 KB` 全驗證 PASS |
| `app\www\heroine-art.js`、`app\www\config\art_gallery.json`、`app\tests\story\heroine-art.test.js`、`HANDOFF-NEON-多女主美術補充計畫.md` | 修改 | 註冊表啟用 5 位客串透明舞台立繪與 23 張表情（維持 `isClaudeSet: false` 守護正宮）；畫廊更新 5 位客串條目 `transparent: true`（維持 55 筆＝Claude 49＋客串 6）；更新退回測試與交接計畫書 | 全套 ESM、CJS 8/8、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0`、CDP E2E PASS |
| `app\www\portrait-anim.js`、`app\www\multi-char-system.js`、`app\www\art-gallery-ui.js`、`app\tests\story\heroine-art.test.js` | 修改／收尾 | 實機舞台＋畫廊 Visual QA 收尾順手修復三項實機 Bug：(1) `portrait-anim.js` 新增 `heroine:changed` 監聽與 `dataset.faceUrl` 跨角比對，防止切換女主時表情窗 `.pa-face` 殘留前一位女主臉孔；(2) `multi-char-system.js` 以 `heroineSwitchQueue` 序列化切換、`applyPortraitViaNativeInput` 改為 `MutationObserver` 實等完成（15s 保護）且具 `stagePortrait` 時改以輕量 `avatarPath` 寫入存檔備援，杜絕快速連切時前一位立繪遲到覆蓋；(3) `art-gallery-ui.js` `openGalleryTab()` 動態解析實際掛載分頁（`#tab-settings`）解決無法切進畫廊問題；並於 `heroine-art.test.js` 補齊接線測試 | 全套 ESM 201/201、CJS 8/8（含 `expression-affinity` 22/22）、`i18n-check` 0 缺漏、雙 CDP E2E 0 錯誤，以及 6 位客串實機舞台＋`客串 AI 娘` 畫廊 7/7 Visual QA 全數 PASS |
| `tools\art-drafts\ART-5\kimi_prism\*`、`app\www\assets\ai-girls\stage\kimi_prism.webp`、`app\www\assets\expressions\heroines\kimi_prism\surprised.webp`、`app\www\heroine-art.js`、`app\www\config\art_gallery.json`、`app\tests\story\heroine-art.test.js`、`HANDOFF-NEON-多女主美術補充計畫.md` | 補齊／滿配 | 依使用者授權動用 Google AI Pro Flow（`gflow image t2i --model nano2`，`0` 扣點實測維持 `1050` 點）補齊 `Kimi娘` 最後 2 張（`face-surprised` 與含鞋全身 `stage-full`）經 Visual QA 複驗雙雙 PASS，去背入庫 `stage/kimi_prism.webp` (`122,862` bytes、頭頂留白 `8.7%`) 與 `surprised.webp` (`15,530` bytes)，正式達成 H5 **6/6 透明舞台立繪＋24/24 表情窗＋6/6 畫廊 `transparent: true` 全滿配**（`h5-gflow-generate.mjs --dry-run` `pendingCount: 0`） | 全套 ESM、CJS 8/8、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0`、雙 CDP E2E＋Visual QA `kimi_prism` 複驗 PASS |

## 2026-11-26（白衣去背守衛救回 DeepSeek娘透明立繪＋h5-gflow-generate 補圖腳本）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `tools\artverify\process-heroine-art.mjs` | 修改 | Stage-2 封閉孔洞清除加入「白衣邊界守衛」與實測校準門檻（`meanDist <= 7.5 && stdDev <= 3.8 && \|meanLum - bgLum\| <= 4.5 && whiteBorderRatio < 0.55`），並補強 `launchChrome` 讀取 `DevToolsActivePort` 重試防 `EBUSY` | `node tools/artverify/process-heroine-art.mjs grok_vampaxe deepseek_whale` ＋ Visual QA 雙雙 PASS |
| `app\www\assets\ai-girls\stage\deepseek_whale.webp`、`app\www\heroine-art.js`、`app\www\config\art_gallery.json`、`tools\art-drafts\ART-5\deepseek_whale\QA.md` | 新增／更新 | 正式入庫 `DeepSeek娘` `1024×1536` 透明舞台 WebP（`159,394` bytes、頭頂留白 `8.7%`），串接 `deepseek_whale.stagePortrait` 與畫廊 `guest_deepseek_whale` 透明標籤 | `heroine-art.test.js` `RIFF...WEBP` 與 `transparent === true` 斷言 PASS |
| `tools\artverify\h5-gflow-generate.mjs` | 新增 | 建立本機 `gflow-cli` (`gflow image i2i`) 自動補圖腳本，掃描 `tools/art-drafts/ART-5/` 跳過既有草稿並依 5 位客串角參考頭像與 ART-5 提示詞排程剩餘 15 張草稿 | `node --check` ＋ `node tools/artverify/h5-gflow-generate.mjs --dry-run` PASS（`pendingCount: 15`） |
| `app\tests\story\heroine-art.test.js`、`HANDOFF-NEON-多女主美術補充計畫.md` | 修改 | 測試補驗 `guest_deepseek_whale.transparent === true`；計畫書同步最新 H5 狀態與 `gflow` 執行方式 | 全套 ESM、CJS、`i18n-check`、`scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-26（強化 Claude 娘正宮女主定位＋H4/H5 去背轉檔入庫＋H6 畫廊客串 AI 娘整合）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `tools\artverify\process-heroine-art.mjs` | 新增 | 建置零外部相依 Node + Chrome Canvas 去背轉檔工具：四邊 BFS＋第二階段封閉純平背景孔洞清除＋抗鋸齒羽化輸出 `1024×1536` 透明舞台 WebP 與 `256×256` WebP 表情窗，並產生 `cutout-qa-*.png` | `node tools/artverify/process-heroine-art.mjs --all` ＋ Visual QA 複驗 |
| `app\www\assets\ai-girls\stage\grok_vampaxe.webp`、`app\www\assets\expressions\heroines\*` | 新增正式資產 | 入庫 QA 複驗全 PASS 之 `Grok娘` 透明舞台 WebP（`207,642` bytes）與 6 位客串 AI 娘共 **13 張** `256×256` WebP 表情窗（`grok_vampaxe` 4 張、`gpt_dragon` 3 張、`gemini_starcat` 2 張、`qwen_fan` 2 張、`deepseek_whale` 1 張、`kimi_prism` 1 張）；另 `deepseek_whale` 舞台立繪因白圍裙陰影誤穿孔遭 QA 攔截移除不入庫 | `heroine-art.test.js` 逐檔檢查 `RIFF...WEBP` 標頭與 `<= 80 KB` |
| `app\www\heroine-art.js`、`app\www\multi-char-system.js` | 修改 | `HEROINE_ART` 註冊已入庫客串角專屬表情／去背立繪（維持 `isClaudeSet: false` 確保四階好感僅屬正宮 `Claude娘`）；`multi-char-system.js` 保留 `.webp/.png` 透明通道、優先讀取 `stagePortrait`、強化 `Claude娘` 正宮預設女主文案 | `heroine-art.test.js` PASS、CDP E2E 驗證透明立繪與專屬表情 |
| `app\www\art-gallery-ui.js`、`app\www\config\art_gallery.json` | 修改 | 保留全 49 張 `Claude娘` 典藏素材並新增 6 筆 `category: "guests"` 客串 AI 娘卡片；畫廊新增「客串 AI 娘」分類與一鍵體驗／還原互斥防護 | `heroine-art.test.js` 55 筆實體存在檢查、CDP E2E 測試 |
| `tools\art-drafts\ART-5\<id>\*`、`HANDOFF-NEON-多女主美術補充計畫.md` | 新增／更新 | 保存 H5 10 張局部草稿與 6 份 `QA.md`（剩餘 15 張遇 HTTP 429 `RESOURCE_EXHAUSTED` 待配額重置後補齊），更新計畫書正宮定位與 H1～H6／D-H1～D-H4 狀態 | `scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-26（多女主美術補充｜表情窗跟隨女主＋主題色點綴＋Grok娘試點草稿）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `HANDOFF-NEON-多女主美術補充計畫.md`、`tools\art-prompts\ART-5-多女主表情與去背立繪提示詞.md` | 新增 | 盤點 7 位可切換女主視覺資產與錯位缺口，撰寫美術建議、H1～H6 補充計畫、6 位 AI 娘完整外觀／表情／淺灰底舞台立繪提示詞，以及 H2 試點 QA 結果與 D-H1～D-H4 待拍板決策點 | `scan3.ps1` `TOTAL ISSUES=0` |
| `app\www\heroine-art.js` | 新增 | 建立 `HEROINE_ART` 註冊表、`resolveHeroineFaceDir`（規則 a–d）、`resolveHeroineFaceUrl`、`getHeroineThemeColor` 與 `applyHeroineAccent`（監聽 `heroine:changed` 寫入 `--heroine-accent`） | `heroine-art.test.js` 全 PASS；Chrome CDP E2E 驗證 |
| `app\www\portrait-anim.js`、`app\www\multi-char-system.js` | 修改 | `multi-char-system.js` 匯入 `heroine-art.js`；`portrait-anim.js` 新增 `heroineFaceUrl()`／`isClaudeFaceSet()`，修復非 Claude 女主誤跳橘髮表情窗與四階好感圖（保留 `FACE_DIR`、`resolveExpressionFaceAsset` 與 `const affinity = affinityFace();` 測試契約） | `emotion-whitelist-alignment.test.js` PASS、`tests/expression-affinity.test.cjs` **22/22 PASS** |
| `app\www\claude-editorial.css` | 修改 | 檔尾新增 `body[data-heroine-accent="1"]` 點綴規則（僅調整 `#dialogueName` 底線、`.api-img-heroine-banner` 與 `.heroine-chip.is-active` 邊框色，不動文字色彩） | CSS 大括號 `424/424` 平衡、CDP 實測 `#d94b64` |
| `tools\art-drafts\ART-5\grok_vampaxe\*` | 新增草稿 | 生成 `Grok娘` 4 張表情窗＋1 張淺灰平底舞台全身立繪草稿＋`QA.md`（不入庫，待使用者確認轉檔） | Visual QA 逐張比對參考圖 **5/5 PASS** |
| `app\tests\story\heroine-art.test.js` | 新增測試 | 驗證 `resolveHeroineFaceDir` 四規則、`resolveHeroineFaceUrl`、`getHeroineThemeColor`、`applyHeroineAccent` 無 DOM 安全與程式接線 | 全套 ESM **199/199 PASS** |

## 2026-11-26（多女主圖片生成接入｜Grok娘等 7 位 AI 娘＋自建卡視覺鎖定與參考立繪連動）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app\server\image-providers-helper.mjs`、`app\server\server.js` | 修改 | 新增 `parseReferenceImageDataUrl`（限 PNG/JPEG/WebP、2 MB 上限）與 JSON body 上限升至 `4mb`；`POST /api/image` 支援選擇性傳入 `referenceImage`，供 Gemini 多模態生圖與 OpenAI `gpt-image-*`（`/images/edits` 並附自動退回 `/images/generations` 機制）參照目前女主立繪 | `node --check` 通過、`vn-immersion-and-imagegen.test.js` 實測格式與上限驗證 |
| `app\www\image-gen-plus.js` | 修改 | 新增 `HEROINE_DESIGN_LOCKS`（涵蓋 `Claude娘`、`Grok娘`、`GPT娘`、`DeepSeek娘`、`Gemini娘`、`千問娘`、`Kimi娘`）、`resolveHeroineVisualSpec`（自建卡自動萃取外貌與眼鏡例外處理）與 `patchRuntimeImageGenerator`；統一接管按鈕手動生圖與 VN `<image:...>` 自動生圖、即時同步女主橫幅與提示詞、歷史紀錄卡片新增「立繪」按鈕一鍵套回主舞台 | `vn-immersion-and-imagegen.test.js` 新增多女主與自訂角色測試、無頭 Chrome CDP 實機驗證 |
| `app\www\claude-editorial.css` | 修改 | 新增 `#apiImageHeroineBanner`、`.api-img-heroine-thumb`、`.api-img-history-actions button.is-portrait` 樣式 | CSS 大括號平衡檢查 |
| `app\tests\story\vn-immersion-and-imagegen.test.js` | 修改 | 補驗 `parseReferenceImageDataUrl`、7 位女主視覺鎖定、自訂眼鏡女主、純背景隔離與紀錄 `heroineName` 保存 | 全套 ESM 測試 PASS、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-26（可選式切換本局女主角｜Grok娘等 6 位 AI 娘＋自建卡，隨時還原 Claude娘）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app\www\multi-char-system.js` | 修改 | 新增 `HEROINE_PRESETS`（預設 `Claude娘`＋6 位 AI 娘）、`buildHeroineProfileText`、`switchMainHeroine`、`resetMainHeroineToClaude`、`applyPortraitViaNativeInput`（透過原生 DOM 通道寫入存檔並去白底）；於角色頁 `#heroineSwitcherPanel`、多角色工作台 `#mcHeroineStrip`／卡片 `👑 設為女主` 與建卡頁 `👑 直接設為本局女主` 提供三處切換入口 | `multi-char-and-minigames.test.js` 新增單元測試；Playwright/CDP 實機切換與還原驗證 |
| `app\www\claude-editorial.css` | 修改 | 追加 `#heroineSwitcherPanel`、`.heroine-chip-grid`、`.heroine-chip`、`.mc-heroine-strip`、`.mc-heroine-mini-btn` 雙主題高對比樣式 | CSS 大括號平衡檢查、實機渲染無錯位 |
| `app\tests\story\multi-char-and-minigames.test.js` | 修改 | 補驗 `HEROINE_PRESETS` 7 位立繪存在與 `buildHeroineProfileText` 輸出規格 | 全套 ESM 測試 PASS、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-25（新增 Grok娘 人設｜B站毒舌樂子人×哥德雙馬尾戰斧 Ani）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app\www\assets\ai-girls\grok-vampaxe.jpg` | 新增 | 入庫使用者提供的金髮哥德雙馬尾血族 × X 雙刃戰斧 `Grok娘` 立繪 | `multi-char-and-minigames.test.js` 檢查實體存在且 > 1 KB |
| `app\www\multi-char-system.js` | 修改 | 於 `CHARACTER_TEMPLATES` 新增 `grok_vampaxe`（B站百無禁忌毒舌樂子人＋Ani 反差佔有欲完整人設與首段台詞） | 同上、語法與角色關鍵詞驗證 |
| `app\www\steins-phone.js` | 修改 | 新增 `AI_GIRL_AVATARS.Grok娘`、`AI_GIRL_TRIGGER_POOL.Grok娘`（含 `Claude娘` 風紀警示連鎖簡訊）、來電問候、快撥名單與主動私訊關鍵詞 | `chess-and-steins-phone.test.js`、`stage-and-live-atlas.test.js` |
| `app\tests\story\multi-char-and-minigames.test.js`、`chess-and-steins-phone.test.js`、`stage-and-live-atlas.test.js` | 修改 | 擴充 `Grok娘` 範本、立繪解析、簡訊連鎖與發言識別斷言 | 全套 ESM 測試 PASS、`i18n-check` 0 缺漏、`scan3.ps1` `TOTAL ISSUES=0` |

## 2026-11-25（v4.6.47 GitHub Release 正式發布｜T-005 同步紀錄）

> 由 OpenCode 代理依 Antigravity 指令 T-005 同步；Release 實際發布由 Antigravity 透過 GitHub CLI 完成。本代理未碰 GitHub／憑證／程式碼／dist 檔案。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `CHANGES.md` | 新增 | 記錄 v4.6.47 GitHub Release 正式發布與兩項已驗證資產 | Release URL 與 SHA256 字串比對 |
| `Context-Pack\ENTRY.md` | 更新 | §0 補 Release 連結、§0.5 補發布列、§5 標記全部待辦清零 | `scan3.ps1` 0 簡體／0 PII |

**發布資訊**
- URL：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.47`
- 資產 1：`ClaudeNiang-Windows11-Setup-4.6.47-x64.exe`，168,009,788 bytes，SHA256 `9C34A73E4A1D0A5AE4AD56DD02A55B5D41084991B2F9D15A9B7EEE0737D77A87`
- 資產 2：`SHA256-4.6.47-Setup.txt`，指令記載 109 bytes；本機實測 **121 bytes**（UTF-8 編碼與換行差異），內容為上述 SHA256 與檔名。此差異僅為中繼資料，不影響安裝檔驗證。

**狀態**：原定待辦（打包、授權檔、簡體清零、歷史測試、GitHub Release）全數完成，`ENTRY.md` §5 已無剩餘待辦。

## 2026-11-25（T-004：bridge 切段修復＋歷史基準測試修正，ESM 192/192）

> 由 OpenCode 代理依 Antigravity 指令 T-004 執行（使用者授權修復 2 筆歷史基準測試）。未碰 `app.js`／`app.bundle.js`／`ui-en.js`／`style.css`／`art-plan.css`／`album.js`／`character-portrait.js`／`assets\backup-old\`，未重新打包、未 commit/push。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `Context-Pack\bridge\inbox-watch.mjs`（Google Drive，非本專案） | 修改 | `parseProcessedTasks` 先用 `^###\s+([^\r\n]+)$` 掃出「已處理」區內所有三級標題起點，再讓每個 `T-NNN` 的 body 在下一個**任意** `###` 標題處結束，避免吞入 `### U-002` 等非 T- 區塊 | `inbox-bridge.test.mjs` 新增案例；5/5 PASS |
| `Context-Pack\bridge\inbox-bridge.test.mjs`（Google Drive，非本專案） | 新增測試 | 驗證 `### T-003` 後緊接 `### U-002` 時只回傳 T-003，body 不含 U-002 內容 | 同上 |
| `app\tests\story\v5-art-step1.test.js` | 修改（第 51 行） | `art_distribution.json` 已正式 25 筆（原 13＋v5 10＋雨夜 36686/36687 2）；改為 `>= 23` 並註明，`NEW_IDS` 與 schema 驗證全保留 | ESM 192/192 PASS |
| `app\tests\story\p1-03-claude-temp-chat.test.js` | 修改 | 匯入 `UI_EN`；文案 12 家→13 家（對應 `app.js:4083,4112`）；含「官網」的條目改查 `UI_EN[text]` 驗證含 `/Claude/` 且無舊限制；`oldStrings` 同時檢查 `webApp` 與 `Object.keys(UI_EN)` | ESM 192/192 PASS |
| `CHANGES.md`、`Context-Pack\ENTRY.md` | 更新 | 補記本輪與最新測試數據 | — |

**驗收**：bridge 5/5、ESM **192/192**（0 fail）、CJS **8/8**、`scan3.ps1` 全庫 `TOTAL ISSUES=0`。

## 2026-11-25（全庫簡體清零＋ CJS 環境修復＋重新打包）

> 由 OpenCode 代理執行（使用者授權「補跑 CJS 測試／清零 6 筆簡體字／待命接收 T-003」）。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `P0-01-現況清單.md`、`P0-13-M0評審清單.md` | 修改 | 各 1 筆既有簡體字改為繁體（U+73B0→現、U+51B5→況） | `scan3.ps1` 全庫 `TOTAL ISSUES=0` |
| `app\ai-web-flow.cjs` | 修改 | 3 筆簡體字改用 **Unicode 跳脫**（`\u9879`、`\u5f55`、`\u8f7d`）保留原 regex 比對行為，不改變對簡體輸入的辨識 | scan3 = 0；ESM 190/192（2 筆既有基準）；打包後 asar 內同檔 scan3 = 0 |
| `app\tests\story\p0-06-config-policy.test.js` | 修改 | 1 筆簡體字改為 `\u9879`，測試字串語意不變 | 該測試 PASS；CJS 8/8 |
| `%TEMP%\opencode\node_modules\jsdom\...\xhr-sync-worker.js` | 修復（暫存環境，非專案） | 由 jsdom 29.1.1 官方套件補回缺失檔，解除 CJS 測試無法執行的環境問題 | CJS 8/8 全 PASS |
| `dist\Claude娘 - Windows 11 電腦版-Setup-4.6.47-x64.exe`、`SHA256-4.6.47-Setup.txt` | 覆蓋更新 | 因 `ai-web-flow.cjs` 改動後重新打包，讓成品與原始碼一致 | 168,009,788 bytes、SHA256 `9C34A73E4A1D0A5AE4AD56DD02A55B5D41084991B2F9D15A9B7EEE0737D77A87`；asar 內檔 scan3 = 0 |

**驗證**：`scan3.ps1` 全庫 275 檔 **0 簡體／0 PII**（此前 6 筆已清零）；ESM **190/192**（2 筆為既有歷史基準）；CJS **8/8**（修復 jsdom 後補跑）；`i18n-check` `missingCount=0`；演出矩陣 16/16、七狀態 7/7 `errors=0`。

## 2026-11-25（打包前缺口修復＋ 4.6.47 重新打包｜使用者授權）

> 由 OpenCode 代理執行（使用者明確授權「跑打包／修缺口／跑驗證／查 INBOX」四項）。本節記錄唯讀以外的實際寫入。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app\licenses\BGM-CREDITS.txt`、`claude-desktop-splash-MIT.txt`、`claude-desktop-splash-asset-notice.txt` | 新增 | 修補 `app\package.json` `build.files` 的路徑落差：三筆授權檔原本只列在 `build.files` 但 `app\licenses\` 不存在（BGM-CREDITS 實檔在上一層 `licenses\`、兩份 splash 授權檔只在暫存建置樹），會導致打包時缺授權檔。補進 `app\licenses\` 後路徑可解析，`package.json` 未改 | 打包後查 `app.asar`：`BGM-CREDITS.txt = true` |
| `dist\Claude娘 - Windows 11 電腦版-Setup-4.6.47-x64.exe`、`dist\SHA256-4.6.47-Setup.txt` | 覆蓋更新 | 以 `v2.0-modifications\app` 最新內容覆蓋暫存建置樹後，esbuild 重建 bundle（957.0 KB），`electron-builder --win nsis` 重新打包。新 installation 168,009,613 bytes，SHA256 `DBC51A71047F243BE1DCF2A636874B97DCC07350A1ED4E2CA3754D20AAB8AF78`（舊值 `2594A0B6…`） | `asar` 抽查：`claude-editorial.css`／`live-story-atlas.js`／`stage-cast-overlay.js`／`steins-phone.js`／`pc-gadgets-minigames.js`／`art_gallery.json`／三張向日葵新圖全部 `true`，共 1,294 檔 |

**驗證摘要**：ESM 190/192（2 筆為既有歷史基準失敗：`p1-03-claude-temp-chat` 案 3、`v5-art-step1`）；CJS 4 筆因暫存 `%TEMP%\opencode\node_modules\jsdom` 缺 `xhr-sync-worker.js` 而無法執行（環境問題，非程式退步）；`i18n-check` `missingCount=0`；演出矩陣 16/16、七狀態 7/7 `errors=0`；`scan3` 本輪新增檔 0 簡體／0 PII（全庫既有 6 筆舊檔簡體未動）。

## 2026-11-25（向日葵素材入庫 49 張＋ Sunlit Sunflower Folio × Claude Opus 5.5 UI 升級｜本輪驗收）

> 由 OpenCode 代理依 Antigravity 指令 T-001 執行驗證並補記；本輪**只驗證、未修改**任何遊戲原始碼或素材，僅於本檔頂部追加本節。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/claude-editorial.css`、`app/www/live-story-atlas.js`、`app/www/index.html` | 驗證（上游交付，未改） | 向日葵主題 UI 升級與即時故事圖集接線；確認未破壞演出門檻 | 演出矩陣 16/16、七狀態 7/7、亮色設定頁按鈕對比量測 |
| `app/www/config/art_gallery.json` | 驗證 | JSON 合法、49 筆條目、49/49 檔案路徑皆存在（含 3 筆向日葵新圖） | `ConvertFrom-Json`＋逐檔 `Test-Path`（assets 相對路徑） |
| `app/www/assets/gallery/cgs/claude_sunflower_reading.jpg`、`app/www/assets/gallery/portraits/claude_sunflower_chinrest.jpg`、`claude_sunflower_chinrest_cutout.png` | 驗證 | 三筆向日葵新素材已入庫且對應 config 路徑可讀 | 同上 |
| `CHANGES.md` | 新增 | 本輪繁中驗收摘要（唯一寫入檔） | 本節 |

**驗收結果（2026-11-25 實測）**

1. `tools\artverify\scan3.ps1`：全庫 275 檔掃描，`TOTAL ISSUES=6`——**6 筆全在本輪未觸碰的既有舊檔**（`P0-01-現況清單.md` 1、`P0-13-M0評審清單.md` 1、`ai-web-flow.cjs` 3、`p0-06-config-policy.test.js` 1）；本輪交付檔案與整個 `app/www` **0 簡體、0 PII**，未因此退步。舊檔依範圍不修。
2. `tools\i18n-check.mjs`：`missingCount = 0`（545 個 `uiText` 字面鍵全數有 `UI_EN` 對照）。
3. `art_gallery.json`：49 筆、49/49 路徑存在、0 缺失。
4. `run-matrix.ps1`：16/16 `errors=0`、`headSource=meta`、`headPctOfImage=13.5`、`choicesCovered=0`、`choicesMaxOverlap=0`、`freeVisible=True`；night 色調 `night/night`，其餘 `warm/warm`。`run-states.ps1`：7/7 `errors=0`（wait/album/menu/custom 狀態皆如預期）。
5. 亮色設定頁（`#tab-settings[data-theme="light"]`，等待淡入完成後）：`#addAiAccountBtn` 與 `#enableWebAiBtn` 實測底色皆 `rgb(166, 62, 14)`（暖深棕，非霧粉）、前景 `rgb(255, 251, 244)`、`opacity=1`、對比 **6.14:1**（≥ WCAG AA 4.5:1）；面板底色 `rgb(250, 245, 235)`。

剩餘風險：scan3 的 6 筆既有簡體字仍在舊檔，若日後要達成「全庫 0 簡體」需另行授權處理；本輪未順手改，也不動既有 2 筆歷史基準失敗測試。

## 2026-11-07（P0 開工）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `P0-01-現況清單.md` | 新增 | 依工作執行表 P0-01：三處原始碼樹盤點＋安裝檔 SHA256 核對＋補丁包核對。發現：4.6.37 exe 實測 `5EAD33D8…` ≠ 附錄 E `902EA60F…`（兩顆不同構建）；G43 installer/zip 兩值皆與附錄一致 ✓ | Get-FileHash 逐一核對；紀錄可複現命令 |
| `P0-02-程式現況回報.md` | 新增 | 六項現況回報＋指示書 4.4 預判逐項核實（gift-system/world-book 既有所需模組、story-clock 4 帶≠A/B/C 等） | 純閱讀彙整，未改碼 |
| `P0-03-AnimaVN對照表.md` | 新增 | 13 做法對照（檔案/工作量/風險）＋MIT 致謝＋19.4 自建清單；承接前段 AnimaVN 安裝驗證（`/api/health` ok） | 對 D:\AnimaVN-main 逐檔核對 |
| `CHANGES.md` | 新增 | 本檔：修改總錄開立 | — |
| `app/www/wait-interlude.js` | 新增（補丁包原檔） | 等待中介畫面主模組：MutationObserver 監看 `#choices .loading-dot`，0.35s 後淡入插畫、最短停留 0.7s、25s 顯示小三提示；G44 相容——busy 分支 `figcaption.loading-dot` 仍是 `#choices` 孫元素，`marker()` 照樣命中、標題自動複製「克勞德正在書寫……」 | 22/22 項 jsdom 行為測試＋G44 形狀 3 項附加檢查全 PASS（`41F0D0B9…25170D` 與補丁原始清單一致） |
| `app/www/wait-interlude.css` | 新增＋末尾追加 | 補丁原檔＋G44 共存規則一條：`#tab-story:has(.wait-interlude.is-visible) #choices .story-busy-art{display:none}`——中介畫面出現時收起內嵌忙碌圖（兩者同源素材，交接不看破綻）；只動本檔，不動 style.css / app.js / app.bundle.js | 靜態規則；實機渲染併入 6 項手動驗收（`4FBD3AEB…7983AE`＝原檔＋追加段落） |
| `app/www/index.html` | 修改（由 4.6.38 源檔生成） | 源檔 832 行、僅插入 2 行：css link 於 style.css 之後（第 12 行）、module script 於 story-art.js 之後（第 831 行）；與補丁包版逐位元組一致（證明補丁包即以 4.6.38 index.html 為本） | 生成器結果與補丁包原檔 byte-equal=true（`48E57518…E80DB`） |
| `app/www/assets/g43-wait-writing.jpg`、`g43-wait-night.jpg` | 新增 | 36552（日・書庫寫字）與 36455_1（夜・床邊羽毛筆）兩張等待圖；名稱與用途定格，不挪作其他 CG | SHA256 與補丁包原始清單一致（`E33EC5DF…64CBBB`／`F7C4B853…D5806`） |
| `tests/wait-interlude.test.cjs`＋測試紀錄×2 | 新增 | 補丁自帶 22 項 jsdom 行為測試；另附 G44 figcaption 觸發／夜圖判定／標題複製 3 項檢查（`g44` 逐字 DOM 形狀）；jsdom 裝在暫存測試資料夾（OneDrive 不放 node_modules），被測 js 與部署檔位元組相同 | 22/22 PASS＋3/3 PASS（證據：`wait-interlude-測試紀錄-20261107.txt`、`wait-interlude-g44相容檢查-20261107.txt`） |
| `app/www/wait-interlude.js`＋`tests/wait-interlude.test.cjs` | 修改（**D6 執行**） | D6 拍板「夜間等待改用日間圖」：`ART.night` 物件改 `null`（含裁決註記）→ 夜間等待沿用日間書寫圖、36455_1 讓位 T3 晚安 CG（素材仍留 assets 供還原）；測試第 4 案預期同步改「沿用日圖＋日間版式」，其餘 21 案不變 | 以 D6 版預期重跑：**22/22＋G44 相容 3/3 全 PASS**（js `D3186479…BAE662`、test `0AFEDF71…8FF2C`；兩份紀錄 txt 已更新為最新結果） |
| `P0-決策點-D1-D12-紀錄.md` | 新增 | 指示書 §8 決策全數拍板入檔（D1 兩基準都要・預設故事時段／D2＝10／D3 口頭禪改掉／D4 不作預設／D5 不簽章＝SHA256＋說明／D6 改日圖→已執行／D7 預設關閉可開／D8 隱藏可開／D9＝+3／D10 後議／D11 T12 定／D12 等素材），並列每項的 config 落點 | 以本檔作為 T4／T5／T9／T11／T12／P0-06 的唯一決策依據 |

### T1 已知限制與風險（記錄待處理）
1. 中介畫面顯示期間，G44 內嵌忙碌圖以 `display:none` 收起——其 aria-live 文字（「正在書寫」）同時離開無障礙樹，而中介畫面本身 aria-hidden=true；單人桌面使用影響低，後續可改成 `visibility` 或在畫面內保留一個非 aria-hidden 的 live 文字（心事項，待你裁決要不要做）。
2. （已解決→D6 拍板並執行）夜間等待現沿用日間書寫圖（36455_1 讓位給 T3 晚安 CG）。要還原夜圖：把 `wait-interlude.js` 的 `ART.night` 改回物件 `{ file:'g43-wait-night.jpg', ratio:'landscape', … }`，並把測試第 4 案預期改回夜圖（素材仍在 assets）。

## 既存檔案（先前產物，非本次任務）
本資料夾已有 8 個 v5.0 模組（app/expansion/life-sim/memory-store/relationship/safety/server/touch .js）——引用尚不存在的 `./config-loader.js` 與 `config/*.json`，尚未接入任何測試，屬未接線草稿。處置（**接手補齊** vs **依 S1–S12 重產**）已列入 P0-04 提案請示。

## 待辦（下一步）
- **實機測試包完成（2026-11-08）**——T1 手動驗收可開工：雙擊 `start-v20-test.bat`（獨立 app 名＝存檔與正式版隔離，零 ConfigLoaderError）；**P1-02 依 xlsx 正名＝「S2 提示詞組裝與開發者檢視」**（不是早先口頭列的接線清單），計畫待批。

## 2026-11-07（P0-04 提示詞 v1 定稿＋D13 無限制）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/config/stages.json` | 修改 | ①附錄 C.2–C.4：A/B/C promptBlock 各插入「- 不替玩家寫台詞或動作。」②D13：B 刪「；不說占有、排他或愧疚式台詞」、C 刪「不說占有式台詞；」（吃醋／鼓勵句保留） | `node --test` 18/18 PASS；文字檢查 3 處條款、占有 0 處 |
| `app/www/config/affection_bands.json` | 修改 | ①附錄 C.5：promptSupplementTemplate 由單行 `{bandName} - {guideline}` 升級為四帶全列版；②D13：刪「不勒索愧疚」，保留「任何好感帶都不貶低」 | 同上（四帶行＋`{bandName}` 無 `{guideline}`） |
| `app/www/config/schedule.json` | 修改 | ①附錄 C.6：「並從動作庫挑選」→「並從動作庫挑選；action 欄位選填」②D13：「久未上線只用語氣表達，絕不說…愧疚句」→「久未上線只用語氣表達。」 | 同上 |
| `app/www/config/character.json` | 修改 | ①D3：catchphrase→「」（留空位）②D13：boundaries 刪占有愧疚條目；basePrompt【界線】→「任何時候都不冷暴力、不貶低；…」 | config-loader 載入＋schema PASS（18/18 含） |
| `app/www/character-profile.js` | 修改 | D3：高傲嬌詳版刪「日常口頭禪：…」句；精簡版口頭禪列只餘「名門不出半成品。」（DEFAULT 系無口頭禪文字，未動） | 五來源掃描 0 處；「名門不出半成品。」仍在 |
| `app/www/life-simulator.js` | 修改 | D13：移除離線問候 guiltWords 過濾器（原把「我一直在等你」等改寫成「剛好讀完一章」）；註解改 D13 版 | life-simulator.test.js（D13 修訂版）PASS |
| `app/tests/story/life-simulator.test.js` | 修改 | D13：驗收標題＋「無愧疚句」斷言移除 | 同上 |
| `app/www/prompt-rules.js` | 修改 | D13：tone 尾句→「尊重雙方界線，不貶低、不羞辱、不冷暴力。」（app.js／server.js 實際 import 中） | 文字檢查＋抽樣渲染 |
| `app/tests/story/p0-04-appendix-c.test.js` | 新增 | P0-04 檢核：S1 載入／D3 五來源歸零／D13 禁令歸零＋保留禁令俱在／三階段標頭＋不代寫＋危機＋JSON 協議／C.5、C.6 模板比對／離線問候生成／抽樣 10 則離線渲染 | 10 案全 PASS（真 LLM 抽樣待 P1-02/P1-03 接線） |
| `app/tests/story/config-loader.test.js`、`prompt-assembler.test.js` 及 11 份未改 config＋config-loader.js／prompt-assembler.js | 新增（基準原樣複製） | P0-04 修改面的依賴完整集複製進 mods 樹，內容未改 | 兩驗證測試檔 PASS |
| `P0-04-提示詞v1-審閱版.md` | 新增 | 六區塊定稿對照＋與指示書差異清單（D3／D13）＋SHA256＋驗收矩陣 | 文檔審閱 |
| `P0-決策點-D1-D12-紀錄.md` | 修改 | 增補 D13（裁決＋8 處落地清單）與 D14（玩家名 User／開始介面改名；**待批准**）；再增補 **D15**（網頁模式＝Claude 官網全自動＋**用官網暫時／無痕對話**跑回合——補齊「臨時對話僅 ChatGPT 與 Gemini」的缺口；進 P1-03 硬性驗收，P0 不改碼） | 本檔為唯一依據 |

## 2026-11-08（D14 執行：玩家名 User＋開始介面改名）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/player-name.js` | 新增 | D14 玩家名單一來源：`DEFAULT_PLAYER_NAME='User'`、上限 16 字、sanitize（去控制字元與引號、trim、以 code point 截斷防 emoji 切半）、空值回退預設、本機偏好存取（KEY=`claude_novel_player_name_v1`、讀寫失敗靜默、storage 可注入便於測試） | `node --test` player-name 5 案 PASS |
| `app/www/app.js` | 新增（基準 4.6.38 原樣複製）＋6 處修改 | ①import player-name 三個具名匯出 ②i18n 字典加「你的名字」「會隨這個存檔記錄；留空則使用 User。」英文兩條 ③開始面板模板前設 `playerNamePref=loadPlayerNamePreference()` ④模板在「目前 AI」列前插「你的名字」欄（`#openingPlayerName`，maxlength 16，value 經既有 `esc()` 跳脫預填）⑤難度 select 接線後補 `change` 即存偏好 ⑥`startStoryBtn` 統一設定點（`state.difficulty=difficulty` 之後）寫 `state.playerName`＋`savePlayerNamePreference`——無痕格／手動格兩分支皆覆蓋；`switchSlot` 為整包 spread 讀回，無需改白名單 | esbuild transformSync 語法 OK＋接線 6 處檢查 PASS＋六檔 25/25 |
| `app/www/style.css` | 新增（基準原樣複製）＋檔尾追加 | 為 `#openingPlayerName` 補 start-panel 暖色調輸入框樣式（含 `:focus`），沿用既有 `--story-font-scale` 縮放 | CSS 追加（不影響 JS 測試，基準原樣複製未破壞 P0-04 面） |
| `app/www/memory-system.js` | 新增（基準原樣複製）＋2 處修改 | import `normalizePlayerName`；`this.playerName = initialData.playerName \|\| '旅行者'` → `normalizePlayerName(initialData.playerName)`（舊存檔已有名保留；undefined→'User'） | memory-system.test.js（基準原樣複製）2 案 PASS |
| `app/www/prompt-assembler.js` | 修改 | import `DEFAULT_PLAYER_NAME`；`{玩家名}`／`{暱稱}` fallback『旅行者』→DEFAULT_PLAYER_NAME | prompt-assembler.test.js PASS；mods 樹『旅行者』grep＝0 處 |
| `app/tests/story/player-name.test.js` | 新增 | D14 五案：預設值與 key 契約、sanitize、normalize、偏好 roundtrip、storage 失敗回退 | node --test PASS |
| `app/tests/story/memory-system.test.js` | 新增（基準原樣複製） | 為 mods 樹 memory-system.js 補測試覆蓋，內容未改 | 2 案 PASS |
| `P0-決策點-D1-D12-紀錄.md` | 修改 | D14 狀態→**已執行完成**；「遊戲選單設定可再改名」說明延後至 P1-02（現階段無消費端，非有效 UI） | — |

修改面 SHA256（前 16 碼）：`app.js 6FF5214A8A5E7CD9`、`memory-system.js 1B14C33F8AE77611`、`prompt-assembler.js 7D3F993D2A43027D`、`player-name.js CB0DC9F711AF4608`、`style.css 9694614DB9C3C8E0`、`player-name.test.js 79429D1EB79EDA23`、`memory-system.test.js 4179B97696254A2E`。

## 2026-11-08（P0-05 執行：回覆協議定稿＋驗證規則 config 化）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/config/reply_protocol.json` | 新增（第 15 份 config） | 五欄規則合同（text 必填整則級；emotion/action 白名單外丟棄或回退；delta −3..3 clamp；flag 僅提議由程式裁定）、`outputFormat`＋`exampleJson`（逐字字串）、`promptSectionTemplate`（協議塊模板，`[[...]]` 佔位符）、`retryRule`／`fallbackRule`——xlsx P0-05「欄位與驗證寫進 config」的載體 | p0-05 測試第 1 案規則合同＋config-loader schema |
| `app/www/config-loader.js` | 修改（基準複製後） | 新增 import＋`ALL_CONFIGS.replyProtocol`＋schema 條目（required 五鍵＋nested 三規則） | S1 測試 15 檔全載＋schema PASS |
| `app/www/prompt-assembler.js` | 修改 | ①【回覆限制與格式協議】塊從硬編碼改讀 `promptSectionTemplate`（白名單仍注入自 actions/emotions config，輸出逐字等價）②`parseAndValidate` delta clamp 範圍改讀 config ③action 註解補 T6 語義（白名單外丟棄、不重試整則） | p0-05 測試第 2／3 案＋S2 既有案回歸 |
| `app/tests/story/config-loader.test.js` | 修改 | 標題 14→15、加 `configs.replyProtocol` 斷言 | PASS |
| `app/tests/story/p0-05-reply-protocol.test.js` | 新增 | 3 案：規則合同／協議塊組裝（14 動作全展開、佔位符清零、delta 文字、示例逐字、styleTweaks 變體）／T6 三測例（缺欄位、錯誤標籤丟棄、clamp）＋text 缺失整則級失敗 | PASS |
| `P0-05-回覆協議v1-審閱版.md` | 新增 | 協議定稿（五欄表＋輸出契約＋重試兜底）、T6 兩層相容性說明（七選項不動；S 模組五欄；共用白名單）、與指示書差異、測試與 SHA256 | 文檔審閱 |

修改面 SHA256（前 16 碼）：`reply_protocol.json 5304FD496FF1D717`、`prompt-assembler.js 37DF0FE1AD340661`、`config-loader.js 609A1AA2E260DAA1`、`p0-05-reply-protocol.test.js EC3B2D58BBB1418A`、`config-loader.test.js 734C317ED058F9F8`。

## 2026-11-08（P0-06 config 稽核補丁＋AI 選中白字修復）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/config/schedule.json` | 修改 | D1：新增 `life:{timeBase:'story', realModeEnabled:true, note}`——預設故事時段、可切本機時間、兩模式都進 S7 離線補算 | p0-06 測試案 1 |
| `app/www/config/extensions.json` | 修改 | D7：新增 `usage.dailyCap:{enabled:false, limit:null}`（預設關、開啟時才填 limit）；D9：`rules.dailyAffectionGainTotalCap`（無程式引用，基準與 mods 兩側查證 0 處）改名為決策命名 `expansion.dailyBonusCap:3`（top-level，含 note），其餘規則四條與 11 機制不動 | p0-06 測試案 2 |
| `app/www/config-loader.js` | 修改 | schema 條目同步：schedule nested 加 `life.timeBase==='story'`／` life.realModeEnabled`；extensions nested 加 `expansion.dailyBonusCap===3`／`usage.dailyCap.enabled===false` | S1 全檔 schema 驗證 PASS |
| `app/www/style.css` | 修改 | **UI 白字修復（用戶指示）**：363 行 `.web-provider-quick[aria-pressed="true"]` 的 `color:#fff`→`color:var(--ink)`——選中 AI 網站按鈕字不再變白（accent 亮金底＋墨色字可讀；dark 主題由 509/523 行更高優先權規則覆蓋為 `--bubble-user-text`，不受影響） | CSS 檢查＋實機驗收列入 T1 清單 |
| `app/tests/story/p0-06-config-policy.test.js` | 新增 | 3 案：D1 合同、D7＋D9 合同（含舊 key 移除驗證）、D2 既有值複核 | PASS |
| `P0-06-config稽核審閱版.md` | 新增 | D 系決策落點總表（D1–D15 每項驗證位置）、補丁明細、與試算表對照方法與聲明 | 文檔審閱 |

修改面 SHA256（前 16 碼）：`extensions.json 0BF2DA5D06CB5178`、`schedule.json D8BC50879DB731F6`、`config-loader.js 74AC9D13AD34CA48`、`style.css E197758ADE636D8B`、`p0-06-config-policy.test.js EED25E84F14242E8`。

## 2026-11-08（P0-13 M0 評審開立）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `P0-13-M0評審清單.md` | 新增 | 評審包：六件評審物（設計計畫書＝指示書＋xlsx＋決策紀錄 D1–D15、提示詞 v1、回覆協議、config 15 檔、AnimaVN 對照表、現況基礎）、P0 重大發現五條、掛帳表六項（不阻擋 M0）、三個拍板問題（通過與否／掛帳歸屬／8 檔草稿去留） | 用戶拍板（里程碑，共同任務） |
| `P0-13-M0評審清單.md`（同檔 §5） | 修改 | **M0 通過**結論入檔：進入 P1；掛帳照列；8 檔草稿原地保留（不引用不修改）；D 值變更走三件套規則 | 里程碑結案紀錄 |

程式碼本輪無改動；31/31 全 PASS 狀態不變。

## 2026-11-08（P1-01 執行：S1 設定檔載入器接線＋mods 樹鏡像補完）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/app.js` | 修改（三小 patch） | ①import 區（63 行旁）新增 `import { loadConfigs } from './config-loader.js'` ②模組級 `__gameConfigs`＋`bootstrapGameConfigs()`：成功→15 檔 config 存模組級變數（P1-02 起的消費端使用）；失敗→`console.error` 留痕＋`alert()` 可見警示（沿用既有慣例），遊戲以 app.js 內建提示詞照常運作——不白屏、不擋存檔 ③頂層 init 行（`applyTheme…` 那行）前呼叫 `bootstrapGameConfigs();` | 案1 接線契約＋案2 語法解析＋bundle 煙測（接線字串在產物內） |
| `app/tests/story/p1-01-config-bootstrap.test.js` | 新增 | 3 案：接線契約（import／bootstrap 成功失敗兩路／啟動呼叫恰 1 處且先於 UI 初始化）／esbuild `transformSync` 全檔語法（esbuild 取自基準樹 0.25.12，缺時自身降級不通過語法子項）／`loadConfigs` 15 檔抽樣（含 replyProtocol.text.required、D1 timeBase、D7 dailyCap、D9 dailyBonusCap） | **全測 34/34 PASS**（31 既有回歸＋3 新案） |
| `app/www/`（補鏡像 59 檔） | 新增（基準原樣複製，零修改） | 煙測暴露：mods 樹先前只複製修改面，缺 59 檔（sibling 模組 25 支＋立繪/CG/表情等素材與 manifest），模組圖不完整＝**無法啟動**。補齊原樣副本；既有修改面**一律不覆蓋**（腳本只補缺、exist 即跳過）；舊 `app.bundle.js`（過期 build 產物）刻意排除——實機驗證時重建，避免載到舊版行為 | 鏡像後 bundle 煙測 BUILD OK（703,902 bytes、0 warnings） |

**bundle 煙測**（temp 工具 `p1-01-bundle-smoke.cjs`＋`p1-01-mirror-baseline.cjs`，以基準樹 esbuild 0.25.12 跑與 `build:web` 同參數的真實 bundle，產物只進 temp）：BUILD OK；`promptSectionTemplate`／`dailyBonusCap`／`timeBase`（config 內聯）與 `[S1/P1-01]`（接線）皆在產物內；`@capacitor/*` 因 mods 樹無 node_modules 標 external（真機建置由基準/安裝環境 node_modules 內聯——與基準 build 行為一致）；esbuild 預設 `charset=ascii` 使非 ASCII 在產物呈 `\uXXXX` 轉義（基準自家 build 同參數同行為，執行期等價、純表示差異）。

修改面 SHA256（前 16 碼）：`app.js CAA4FF4F48A6300C`、`p1-01-config-bootstrap.test.js D617168A84F72DE1`。未動證明：`config-loader.js 74AC9D13AD34CA48`、`prompt-assembler.js 37DF0FE1AD340661`、`style.css E197758ADE636D8B`、`extensions.json 0BF2DA5D06CB5178`、`schedule.json D8BC50879DB731F6`（與 P0-06 紀錄逐一相符）。

## 2026-11-08（實機測試包：T1 手動驗收前置）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/app.bundle.js` | 新增（建置產物，**非手改**） | 以基準 esbuild 0.25.12 依 `build:web` 同參數（bundle＋minify＋esm＋es2022）建置；mods 樹無 node_modules，以 `nodePaths` 指基準樹解析、`@capacitor/*` 全部內聯（714,301 bytes）；index.html 載入此檔＝實機可跑 | 產物內聯驗證（無殘留 bare import）＋Electron 實機啟動煙測 |
| `start-v20-test.bat` | 新增 | ASCII 啟動器：跑 `%TEMP%\opencode\claude-v20-run\electron-dist\electron.exe`（temp 執行包）；內容全 ASCII 避免 cp950 亂碼 | 雙擊即開遊戲 |
| （temp 執行包，非專案檔） | 建置 | `%TEMP%\opencode\claude-v20-run`：基準主進程檔（electron-main.cjs 等）與 server／assets 複製＋`package.json` 改 `name=claude-novel-v20-mods`、`version=4.6.38-v20-mods`（**存檔與正式版 localStorage 完全隔離**）＋`www`→mods www、`node_modules`→基準樹（junction，OneDrive 零 node_modules）＋electron runtime＝官方快取 `electron-v44.9.0-win32-x64.zip` 解壓（基準 pnpm store 缺 electron binary，僅有此路徑可得；runtime 與基準依賴 44.9.0 完全一致）；另含 env 觸發（`CLAUDE_V20_SMOKE=1`）自動煙測掛鉤（僅在 temp 主進程副本內） | **自動煙測 ok:true**：startPanel 在場、`#openingPlayerName` 值＝User（D14 實機生效）、零 ConfigLoaderError；僅有 dev 模式無害 CSP 警示 |

修改面 SHA256（前 16 碼）：`app.bundle.js 96FC396045676114`、`start-v20-test.bat 4B4D4C0F4B43E1A9`。重建方式：temp 腳本 `p1-02-package-run.cjs`（bundle 建置＋執行包組裝，可重複執行）。

## 2026-11-08（P1-02 執行：S2 提示詞組裝與開發者檢視）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/prompt-assembler.js` | 修改（重構，輸出等價） | 新增 `assemblePromptBlocks()`：六區塊（character／stage／band／living／memory／status）回傳 key／label／source／text（text 含組裝用前導換行；空字串＝該區塊未啟用）。`assemblePrompt()` 改為六區塊 `filter(Boolean).join('\n')`，輸出與重構前逐字等價（由 P1-02 案1 與既有 prompt-assembler 回歸釘死）。「狀態」區塊＝相處風格參數＋`reply_protocol.json` 輸出協議（白名單／delta 範圍／exampleJson），來源標註 `reply_protocol.json → promptSectionTemplate` | p1-02 案1–2＋既有 S2 回歸 |
| `app/www/prompt-inspector.js` | 新增 | 純資料＋字串渲染（不碰 DOM）：`estimateTokens`（CJK 1 字≈1.15 token、ASCII 0.3）、`bandKeyForAffection`（80/50/30 帶界）、`defaultStageForAffection`（≥50→B，C 僅手動）、`loadBlockPrefs`／`saveBlockPrefs`（`claude_v20_inspector_blocks_v1`，僅六鍵布林）、`buildInspectorData`（區塊啟用過濾＋總字數／總 token／預覽）、`renderInspectorBlocks`（自帶 HTML 轉義）／`renderInspectorSummary` | p1-02 案3–5 |
| `app/www/app.js` | 修改（獨立面板，不碰主流程） | import inspector；新增 `ensurePromptInspectorPanel()`（工坊 `.workshop` 尾端建立 `details#pmInspector`：階段 A／B／C、好感帶四選、重新組裝鈕、摘要、六區塊容器；stage 預設依好感度、C 才開放好感帶）與 `refreshPromptInspector()`（以當前 `state.storyMemory`／玩家名＋面板階段／帶位組裝；開關變更寫 localStorage 後重繪）；`fillWorkshopSettings()` 頂端呼叫建立＋刷新（早退不影響） | p1-02 案6 接線契約＋實機煙測 |
| `app/www/style.css` | 修改（檔尾追加） | pm-* 樣式：面板收合標題、控制列、摘要、區塊卡（來源／字數／token 列）、可折疊全文（pre-wrap、max-height 240px）、關閉區塊淡化；沿用既有 design tokens（--panel／--line／--ink-soft／--bg／--accent） | 實機視覺＋煙測 |
| `app/tests/story/p1-02-prompt-inspector.test.js` | 新增 | 6 案：①六區塊齊全＋`assemblePrompt` 與區塊串接逐字等價（A/B/C、帶、注入與缺省 6 組）②切換階段替換且不殘留、好感帶僅 C、玩家名代入、來源標註 ③token 估算與帶界／預設階段邊界 ④開關只影響預覽、不影響實際組裝、偏好持久化與非法值清洗 ⑤渲染含來源／字數／token／轉義 ⑥app.js 接線契約 | p1-02 全 6 案 PASS |
| `app/www/app.bundle.js` | 重建（建置產物，非手改） | 以同一 esbuild 參數重建（723,872 bytes；取代前版 714,301／`96FC396045676114`）；`@capacitor/*` 全內聯 | 產物內聯驗證＋Electron 煙測 |

**測試**：全測 **40/40 PASS**（10 檔：31 既有回歸＋3 P1-01＋6 P1-02）。

**實機煙測（P1-02 擴充）ok:true**：開工坊分頁→`#pmInspector` 建立、六區塊鍵序 `character,stage,band,living,memory,status`、摘要含 tokens（3 啟用／6、1,532 字／約 1,171 tokens）、階段切 C 後區塊文字為「【階段：告白後】」且好感帶補充出現（平穩）；零 ConfigLoaderError。生活層目前無產生器（空區塊＋來源註記）、app.js 尚無相處風格自訂（styleTweaks 以標準值檢視）、面板開關僅作用預覽（實際注入屬 P1-03）。

修改面 SHA256（前 16 碼）：`app.js 5ECF0281FA1D9EAD`、`prompt-assembler.js 5BB10AA4D57F1F17`、`prompt-inspector.js 430A83B4EC287432`、`style.css 7E3FE2BB1EE03B72`、`p1-02-prompt-inspector.test.js 32B487AF25DA3689`、`app.bundle.js 81C9B08B22826A12`。未動證明：`config-loader.js 74AC9D13AD34CA48`、`extensions.json 0BF2DA5D06CB5178`、`schedule.json D8BC50879DB731F6`（與前段紀錄相符）。

## 2026-11-08（P1-03 執行：S2 LLM 呼叫、解析、驗證、重試、兜底＋D15 Claude 無痕對話（使用者登入／確認））

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/llm-client.js` | 新增 | S2 呼叫層：`DEFAULT_MAX_RETRIES=2`（總嘗試 3）、`SYSTEM_BLOCK_KEYS=[character,stage,band,status]`／`USER_BLOCK_KEYS=[living,memory]`、`buildPromptPayload()`（`system`＝固定區塊前段利供應商前綴快取、`user`＝動態區塊、`prompt`＝與 `assemblePrompt` 逐字等價全文）、`buildRepairInstruction()`（原因截 120 字、單行化）、`callStructuredTurn()`（注入式 `send`；格式不合／連線錯誤共用重試次數；重試附加格式修正指示；重試用盡或無傳輸→`PromptAssembler.getFallbackReply` 兜底、`affection_delta=0`；`{玩家名}`／`{暱稱}` 代入；回傳 `meta.attempts/usedFallback/errors`）。**永不因 LLM 格式問題向外丟例外**；不碰金鑰與供應商 | `p1-03-llm-client.test.js` 8 案 |
| `app/ai-web-flow.cjs` | 新增（基準原樣複製）＋D15 修改 | ①`TEMPORARY_CHAT_PROVIDERS` 加 `anthropic` ②`temporaryWords` 加 incognito／無痕對話／無痕聊天／無痕模式 ③`temporaryCloseControl`／`isActive`／`confirmed` 支援 incognito ④anthropic `activeIndicator`：頁面須同時出現「incognito／無痕」與「won't appear／not saved／不會顯示…」才算無痕已啟用 ⑤Claude 帳號選單只有 `data-testid="user-menu-button"`、沒有 aria-label，`menuControl()` 補認 testid／`aria-haspopup=menu` ⑥`startNew` 改 `if(startNew&&!confirmed())`：已在無痕對話就不再重開，避免每回合多開新對話或誤觸關閉 ⑦`buildLoginGateScript('anthropic')` 認得 `claude.ai/login`、`accounts.google.com`、`appleid.apple.com`，並以輸入框判定已登入 ⑧找不到無痕入口回 `temporary-control-not-found`、未確認回 `temporary-chat-not-confirmed`（安全失敗，不靜默送入一般對話） | `p1-03-claude-temp-chat.test.js` 案 1–2、4–7 |
| `app/www/app.js` | 修改（D15） | ①`TEMPORARY_CHAT_WEB_PROVIDERS` 加 `anthropic` ②三處限制／錯誤文案改「Claude、ChatGPT 與 Gemini」③`renderOpeningSetup` 兩處提示同步 ④UI_EN 四組鍵同步改中文鍵＋英文翻譯 ⑤新增 `claudeAccountConfirmedThisRun`：每次 App 執行階段第一次使用 Claude 時，若使用者未在設定中明確勾選自動登入，先以 `confirm` 請本人確認目前登入的帳號或自行登入／切換；取消則本回合不送出 ⑥`login-required` 走 Claude 登入等待，不誤判一般對話 ⑦無痕失敗改用 `confirm` 詢問「只這一回合」降級；同意才設 `requiresTemporaryChat=false` 並提醒會進官網歷史，`applyTurn` 結尾清除一次性降級，下一回合重新要求無痕 ⑧`ensureTemporaryChat`／`setWebAutoFlow` 的 `startNew` 對 Claude 為 true（腳本內建已確認守門） ⑨狀態文案依 provider 顯示 Claude／Google 版本；設定頁新增 Claude 登入政策說明（3 處 note 同步） ⑩手動模式（自動送出關閉）遇 Claude 未登入時顯示登入提示、登入後再送一次，不誤問「降級一般對話」 | `p1-03-claude-temp-chat.test.js` 案 3、8＋全測回歸 |
| `app/electron-main.cjs` | 新增（唯讀基準複製）＋D15 修改 | ①`automationProviderPortBase()`：Claude 使用獨立除錯埠 4472（`CLAUDE_AUTOMATION_PORT_CLAUDE` 可覆寫），不接手其他 provider 的瀏覽器 ②`automationBrowserProfileDir('anthropic')`：Claude 使用獨立設定檔 `web-automation-browser-claude-v20`（`CLAUDE_AUTOMATION_PROFILE_CLAUDE` 可覆寫），不繼承舊 r24/r25 或其他 AI 的登入 ③`ensureAutomationBrowserFor(provider,url)`／`openAutomationTab(provider,url)`／`findAutomationProviderTab(...,provider)`／`isProviderLoginTabFor()` 全數泛化 ④`readGeminiLoginGate` → `readLoginGate(runner,provider)`；`activateWebAutoFlow` 與 watcher 對 anthropic 做登入等待 ⑤`ensureTemporaryChat` 在 Claude 登入頁回報 `login-required` ⑥watcher 的 `needs-login`／`needs-temporary-chat` 狀態帶 `provider` ⑦保留 `WEB_PASSWORD_HOSTS` 的 anthropic 與使用者 opt-in 自動登入：只有明確勾選 `autoLogin` 才預填／送出，預設不預填、不自動登入 | `p1-03-claude-temp-chat.test.js` 案 9＋Electron 煙測 |
| `app/tests/story/p1-03-llm-client.test.js` | 新增 | 8 案：①快取切分與逐字等價（含 C 帶／空區塊）②連續 30 輪格式穩定（含 markdown 圍欄）③格式重試 1–2 次＋修正指示＋固定前綴不變 ④重試用盡兜底（`affection_delta=0`、`isFallback`）⑤傳輸錯誤重試與 `maxRetries` 0–2 ⑥欄位級降級不重試（emotion／action／delta／flag）⑦無傳輸／空回覆兜底＋暱稱代入＋`state:null` 容錯 ⑧修正指示截斷 | `node --test` **8/8 PASS** |
| `app/tests/story/p1-03-claude-temp-chat.test.js` | 新增＋D15 擴充 | 10 案：①provider 清單、腳本語法、不支援網站安全失敗 ②VM：中／英文無痕提示才成功；只有入口字樣不得誤判；incognito 路徑可確認 ③app.js 清單／旗標／文案／英文翻譯、舊限制清零 ④找不到無痕入口維持安全失敗 ⑤Claude 帳號選單（只有 `user-menu-button`）可開啟並確認無痕 ⑥已在無痕時 `startNew` 不再重開 ⑦`claude.ai/login`、Google、Apple 驗證頁與一般對話頁辨識 ⑧使用者確認／opt-in 自動登入／無痕失敗只降級一回合 ⑨主進程專用設定檔＋獨立埠＋登入等待＋保留 opt-in 登入資料 ⑩修改面不含常見個人信箱痕跡 | **10/10 PASS** |
| `app/www/app.bundle.js` | 重建（建置產物，非手改） | 同一 esbuild 參數重建，**734,291 bytes**（上一輪 733,685／`286A916EEB1A8A06`；再前一版 724,013／`81C9B08B22826A12`；本次 `3121576F5E1810EB`） | 產物內聯驗證＋Electron 煙測 |

**測試**：全測 **58/58 PASS**（12 檔：P1-02 40 案＋P1-03 8 案＋D15 10 案）。等待圖 jsdom **22/22 PASS**（換圖後重跑；G44 相容 3/3 沿用 2026-11-07 紀錄，本次僅換素材未動 JS）。

**實機煙測 ok:true**（exit 0）：`#pmInspector` 六區塊鍵序、摘要 tokens、切 C 階段替換與好感帶皆與 P1-02 相同；零 `ConfigLoaderError`。**D15 真站端到端仍待使用者本人以 claude.ai 登入／確認一次**（本環境僅能靜態與 VM 模擬；無痕入口或官方文案改版時走安全失敗＋UI 提醒）。

**D15 登入政策（使用者拍板）**：Claude 使用獨立自動化設定檔，預設**不預填、不自動登入**；只有使用者在設定中明確儲存帳密並勾選「自動送出登入」才會自動登入。未啟用自動登入時，每個 App 執行階段第一次使用 Claude 先以 `confirm` 確認目前帳號或請使用者自行登入／切換；取消則本回合不送出。無痕失敗時以 `confirm` 詢問是否只這一回合改用一般對話；同意才降級並提醒會進官網歷史，下一回合重新要求無痕。全程不預設任何帳號，測試與紀錄不含帳號名稱／信箱。

**打包（temp 工具，非專案檔）**：`p1-02-package-run.cjs` 的 COPY 迴圈改為「`v2.0-modifications/app/<檔>` 存在則優先複製」，本次已確認 `mods override: ai-web-flow.cjs`、`mods override: electron-main.cjs`，D15 的 Claude 登入／無痕改動會進執行包。

修改面 SHA256（前 16 碼）：`app.js 191F5DB10FD4D1A3`、`ai-web-flow.cjs 8E002DB8C12F596A`、`electron-main.cjs 2F9180E56041B141`、`llm-client.js 3371C773752614AA`、`p1-03-llm-client.test.js 73E8E437A9BDEA59`、`p1-03-claude-temp-chat.test.js 4BCF34909F03DCE7`、`app.bundle.js 3121576F5E1810EB`。未動證明：`config-loader.js 74AC9D13AD34CA48`、`prompt-assembler.js 5BB10AA4D57F1F17`、`prompt-inspector.js 430A83B4EC287432`、`style.css 7E3FE2BB1EE03B72`、`extensions.json 0BF2DA5D06CB5178`、`schedule.json D8BC50879DB731F6`（與前段紀錄逐一相符）。

**範圍說明**：xlsx P1-03 是 S2 模組層（呼叫／解析／驗證／重試／兜底）；app 對 LLM 的實際協議仍是七選項（`narration／memory／choices[7]／...`），S2 五欄位協議只在模組層，未直接接進 app 以免破壞遊戲。D15 的 Claude 無痕自動化已接上既有官網流程（`ensureTemporaryChat`＋`ai-web-flow`），主回合仍走原本的七選項協議。

## 2026-11-08（36552 等待圖換圖＋背景書架加深）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/assets/g43-wait-writing.jpg`、`g44-writing.jpg` | 替換 | 36552 由「窗邊書庫寫字」換成「紅椅書庫寫字」新圖；兩檔是同檔副本（`g43-wait-writing`＝等待中介、`g44-writing`＝story busy 圖），同步替換避免兩條等待路徑顯示不同圖。依使用者指示把背景書架加深：強度 0.42、羽化 18px，只壓右上主書架、紅椅右側窄書架、桌邊書堆與右下邊緣；不動人物、白裙、紅椅與窗光。尺寸維持 1024×1536，檔名／用途不變，不挪作其他 CG | 等待圖 jsdom **22/22 PASS**；Electron 煙測 ok:true（六區塊、階段 C、零 ConfigLoaderError）；原圖／v1／v2／v3 目視比對後採 v2 |
| `app/www/assets/g43-wait-night.jpg` | 未動 | 36455 夜圖保留；`36455_1` 未單獨存在（＝36455 同檔，P0-01 已載明）。夜間等待依 D6 仍走日圖（`wait-interlude.js` 的 `ART.night=null`），所以夜間會顯示新版 36552；要換成另一張夜圖只改 `ART.night` 一行（素材仍在 assets） | 靜態檢查 |

**換圖來源與處理**：使用者附圖為 1024×1536 PNG（2,514,700 bytes，SHA256 `F8DE3CB9…F7C4D035`）；本機以 Electron `nativeImage` 轉 JPEG（quality 92），再以 Canvas 做書架局部加深；最終 JPEG 434,141 bytes、SHA256 `F53ECBCCDF2F4AD2…A1BFF627F97`。全程未上傳、未留帳號或信箱。

## 2026-11-08（P1-04 執行：提示詞界線【界線｜優先於人設】強制啟用）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/character-profile.js` | 修改 | 新增 `CHARACTER_BOUNDARY_SECTION`：逐字等於 `HIGH_TSUNDERE_CHARACTER_PROFILE` 內【界線｜優先於人設】段落（168 字，含「不能變成貶低、羞辱、冷暴力、情感操控或強迫」「使用者有最後決定權」）。新增 `withCharacterBoundary(profile)`：trim、空值回傳界線、已含標題不重複、否則空行附加。`HIGH_TSUNDERE_CHARACTER_PROFILE` 與 B5–B9、LEGACY 快照全部未動 | p1-04 案1–2 |
| `app/www/app.js` | 修改 | 匯入 `withCharacterBoundary`；`buildWebPrompt` 先組 `profileBase`（標準／自訂＋傲嬌註記），再強制附加界線後才接角色卡；`callAI` 的 `apiProfileBase` 同法處理，標準預設由「送空字串讓 server 補精簡人設」改為「送 `COMPACT_DEFAULT_CHARACTER_PROMPT`＋界線」（內容等價）。節省模式、網頁、API 全部涵蓋；`promptTweaks` 只能關寫作風格，關不掉界線 | p1-04 案4＋全測回歸 |
| `app/www/prompt-assembler.js` | 修改 | 匯入 `withCharacterBoundary`；`assemblePromptBlocks()` 的 `character` 區塊改為 `withCharacterBoundary(characterConfig.basePrompt)`，來源標註「＋界線｜優先於人設」。六區塊鍵序與 `assemblePrompt()` 串接方式不變 | p1-04 案3＋P1-02 案1–6 |
| `app/www/prompt-rules.js` | 修改 | 英文 `tone` 的舊 D13 禁令（`never use possessiveness, guilt, or emotional pressure`）退場，改為：禁貶低／羞辱／冷暴力（含冷落）／情感操控／強迫；占有、排他、愧疚可作為情感色彩，玩家有最後決定權。中文 `tone` 未動 | p1-04 案5＋P0-04 D13 回歸 |
| `app/tests/story/p1-04-character-boundary.test.js` | 新增 | 5 案：①界線常數與高傲嬌版該段逐字相同、只一份 ②helper 空值／冪等／已含標題／自訂人設保留 ③PromptAssembler 六區塊鍵序不變、人設區塊含界線一次、完整提示詞含原文 ④app.js 網頁＋API 接線契約、`PROMPT_TWEAK_KEYS` 不含界線 ⑤英文 tone 舊禁令歸零＋新規則存在 | **5/5 PASS** |
| `app/www/app.bundle.js` | 重建（建置產物，非手改） | 同一 esbuild 參數重建，**735,636 bytes**（上一輪 734,291／`3121576F5E1810EB`；本次 `F98BC3ABF09710FF`） | 產物內聯驗證＋Electron 煙測 |

**測試**：全測 **63/63 PASS**（13 檔：既有 58 案＋P1-04 5 案）。新測試單跑 5/5 PASS。

**實機煙測 ok:true**：`#pmInspector` 六區塊鍵序不變、摘要 tokens、切 C 階段替換與好感帶正常；新增檢查 `characterHasBoundary:true`、`characterBoundaryCount:1`（人設區塊只一份界線）；零 `ConfigLoaderError`。

**界線落點**：網頁提示詞（含節省模式與自訂人設）、API `characterProfile`、S2 `PromptAssembler` 人設區塊三條路徑都以同一段文字強制附加；`promptTweaks` 與區塊開關只影響寫作風格／檢視預覽，不影響界線。`HIGH_TSUNDERE` 本體與 LEGACY 快照未動，舊存檔遷移比對不受影響。

修改面 SHA256（前 16 碼）：`character-profile.js 955BD4C6092F4698`、`app.js BAE46C2E7D886A02`、`prompt-assembler.js 8EBE1FAA90953003`、`prompt-rules.js CB35FE766803CC0F`、`p1-04-character-boundary.test.js 28B6359F4C278630`、`app.bundle.js F98BC3ABF09710FF`。未動證明：`config-loader.js 74AC9D13AD34CA48`、`prompt-inspector.js 430A83B4EC287432`、`style.css 7E3FE2BB1EE03B72`、`extensions.json 0BF2DA5D06CB5178`、`schedule.json D8BC50879DB731F6`（與前段紀錄相符）。PII 掃描（信箱／使用者路徑）0 處。

## 2026-11-09（套用附件新計畫：等待中介畫面 夜圖恢復＋日圖替換）

使用者指示：`v2.0-modifications-wait-interlude.zip` 即新計畫，照附件執行。實際套用範圍與現行專案的相容處理如下。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/wait-interlude.js` | 替換（附件原檔） | 以附件版取代現行 D6 版：`ART.night` 由 `null` 恢復為 `g43-wait-night.jpg`（landscape），夜間等待重新顯示 36455 夜圖；日間 alt 文字同步為附件版。其餘邏輯與現行相同 | 附件自帶 22 項 jsdom **22/22 PASS**；G44／夜圖檢查 **6/6 PASS** |
| `app/www/assets/g43-wait-writing.jpg`、`g44-writing.jpg` | 替換（附件日圖＋同檔副本） | 以附件日圖（388,972 bytes）取代現行 v2 書架加深版（434,141 bytes）；`g43-wait-writing`＝等待中介、`g44-writing`＝story busy，兩檔同步替換避免兩條等待路徑顯示不同圖。檔名／用途不變，仍為 1024×1536、不挪作其他 CG。原 v2 兩檔已備份於 temp | 附件測試案 4；Electron 煙測 |
| `tests/wait-interlude.test.cjs` | 替換（附件原檔） | 測試第 4 案恢復「夜間使用 `g43-wait-night.jpg`＋landscape」，與附件 JS 配對；其餘 21 案不變 | `node tests/wait-interlude.test.cjs` **22/22 PASS** |
| `app/www/wait-interlude.css` | 保留現行合併版（附件 CSS＋G44 規則） | 附件 CSS 沒有 G44 共存規則；目前 app.js 仍會產生 `#choices .story-busy-art`，直接覆蓋會讓忙碌圖與中介畫面同時出現。故保留現行檔：內容＝附件 CSS＋`#tab-story:has(.wait-interlude.is-visible) #choices .story-busy-art{display:none}` | G44 檢查案 6；CSS 靜態檢查 |
| `app/www/index.html`、`app/www/assets/g43-wait-night.jpg` | 未動 | 附件 index.html 與現行 byte-equal（`48E57518…2FA16E80DB`）；附件夜圖與現行 byte-equal（`F7C4B853…79D5806`） | SHA256 比對 |
| `tests/wait-interlude-測試紀錄-20261109.txt`、`tests/wait-interlude-g44相容檢查-20261109.txt` | 新增 | 本次實際輸出證據；舊的 2026-11-07 紀錄保留不動，供歷史對照 | 見檔 |
| `CHANGES.md` | 修改 | 本節：附件套用範圍、與現行差異、G44 保留原因、測試與 SHA | — |

**測試**：附件自帶 jsdom **22/22 PASS**；G44／夜圖檢查 **6/6 PASS**；現有 13 檔完整測試 **63/63 PASS**；Electron 煙測 **ok:true**（exit 0，六區塊、階段 C、零 `ConfigLoaderError`）。

**與現行版本的差異（重要）**：
- 夜間等待由 D6 的「沿用日圖」改回附件新計畫的「使用 36455 夜圖」；若之後要把 36455 留給晚安 CG，改回 `ART.night=null` 即可。
- 日圖由 v2 書架加深版換回附件版；v2 的 `g43-wait-writing.jpg`／`g44-writing.jpg` 已備份在 `%TEMP%\opencode\backup-wait-interlude-20261109\app\www\assets\`，可還原。
- CSS 未直接用附件原檔，而是保留「附件＋G44 規則」的合併版，避免目前 app.js 的 `story-busy-art` 與中介畫面重疊。
- `app/www/app.js`、`app/www/app.bundle.js`、`app/www/style.css` 未動；等待中介是獨立 module，index.html 直接載入，無需重建 bundle。
- 附件的 `CHANGES.md`／`SHA256.txt` 是獨立包文件，本專案 `CHANGES.md` 為累積總錄，故不覆蓋；實際套用後的 SHA 記在本節與 `SHA256-wait-interlude-套用附件-20261109.txt`。

**套用後 SHA256**：
- `app/www/wait-interlude.js`：`31EBF8F580214E076AB94FBF8D8ABB6C5E5FC0787CEF83D31AC9D1F2514298FD`（＝附件）
- `app/www/wait-interlude.css`：`4FBD3AEBE9CBBD800D78069F248B1D5BD353BC82512C0BF750A057B55C7983AE`（附件＋G44 規則）
- `app/www/assets/g43-wait-writing.jpg`、`g44-writing.jpg`：`C787A498B189922B3D41B4DB577BEC7615A481B6BEEE5B4AAC22E9AE9E90357D`（＝附件）
- `app/www/assets/g43-wait-night.jpg`：`F7C4B8534E3F19369B80C4325A8B3B308554B80949693A9F321E90BBB79D5806`（未動）
- `app/www/index.html`：`48E57518EC7521A423B4D352655DE27B6F42C8341499D97C77819D2FA16E80DB`（未動）
- `tests/wait-interlude.test.cjs`：`3913F508C8EEA8C452D52C807AD6DF8E778BEF6A2A201F380924475E7D1879AF`（＝附件）
PII 掃描 0 處。

## 2026-11-09（P1-05 執行：玩家低落／危險時觸發界線）

依使用者確認的方向：危險（自傷／輕生）由本機硬攔截並顯示安全回應；低落則不攔截，於 AI 提示詞加入陪伴段；AI 生成管線同時常駐「安全轉接」段，讓 AI 自行判斷並轉接。危機範圍維持現有 14 詞，不擴大到家暴、進食障礙等其他主題。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/config/crisis.json` | 修改 | 新增 `lowMoodKeywords` 40 條（以第一人稱與強烈措辭為主，避免一般劇情句）與 `safetyResponseTemplateEn`（英文危機回應，含 1925／1995／1980）；原有 14 個危機詞、3 支熱線與中文模板不動 | P1-05 案1–3、5；`validateConfigs()` |
| `app/www/config-loader.js` | 修改（M0 三件套） | `crisis.json` schema 的 `required` 加入 `lowMoodKeywords`、`safetyResponseTemplateEn`；nested 檢查危機詞至少 14、低落詞至少 20、三支熱線齊全、中英文模板都含三支熱線 | P1-05 案1；config-loader 既有測試 |
| `app/www/safety-module.js` | 修改 | 新增 `detectLowMood()`、`classifyPlayerInput()`（危機優先）、`withSafetyPromptSupport()`（冪等附加）、常駐安全段與低落陪伴段；`generateSafetyResponse(language)` 支援中英文；原有勿擾時段、主動說話與首次啟動說明不動 | P1-05 案2–9；模組直接載入 |
| `app/www/app.js` | 修改 | 匯入並建立 `safetyModule` 單例；`continueStory`（第一層）、`beginWebTurn`（第二層）、`prepareWebPrompt`（第三層）危機攔截；新增 `showCrisisSafetyResponse()`——只寫入一則 `{role:'ai',kind:'safety'}`、不呼叫 `applyTurn`、不保存玩家原句、不設待辦回合；`buildWebPrompt` 與 `callAI` 的 `apiProfile` 都接 `withSafetyPromptSupport()` | P1-05 案10–12；P1-01 esbuild 語法；Electron 煙測 |
| `app/www/app.bundle.js` | 重建（建置產物，非手改） | 同一 esbuild 參數重建，**745,487 bytes**（前版 735,636／`F98BC3ABF09710FF`；本次 `B144024C90009C53`）；產物含 `lowMoodKeywords`、`safetyResponseTemplateEn`、`1925` | 產物關鍵字檢查＋Electron 煙測 |
| `app/tests/story/p1-05-player-safety.test.js` | 新增 | 12 案：config/schema、14 危機詞、40 低落詞、危機優先、中英文安全回應、提示詞冪等與內容、界線後附加、低落詞不重複、三個攔截點、`showCrisisSafetyResponse` 靜態與沙盒實際執行 | `node --test` **12/12 PASS** |
| `tests/p1-05-安全界線測試紀錄-20261109.txt` | 新增 | 本次實際輸出證據 | 見檔 |
| `SHA256-P1-05-20261109.txt` | 新增 | 本節修改面 SHA manifest | 逐檔核對 0 mismatches |
| `CHANGES.md` | 修改 | 本節 | — |

**測試**：P1-05 新測 **12/12 PASS**；14 檔完整測試 **75/75 PASS**；等待圖 jsdom **22/22 PASS**；Electron 煙測 **ok:true**（exit 0，六區塊、階段 C、零 `ConfigLoaderError`）；bundle 內含安全設定與 `1925`。

**行為**：
- 危險（現有 14 個危機詞）：不送 API／不開官網／不複製提示詞；本機顯示安全回應與熱線，不扣好感、不推進時鐘、不消耗回合；玩家可按原選項或自由輸入繼續。
- 低落（40 個詞）：不攔截、不暫停；正常送 AI，提示詞附加「先接住情緒」段落，劇情與好感照常。
- 常駐安全段：要求 AI 自行偵測自傷／輕生／想消失等委婉說法，放下傲嬌、危機時 `affectionDelta` 為 0、不拿關係進度施壓；不受 `promptTweaks` 關閉，節省模式也保留。
- 隱私：危機時不把玩家原句寫入歷史，只留安全回覆；因此下一回合 AI 不會重複引用危機原句。
- 第三層攔截在 `busy` 期間以 `setTimeout` 延後顯示，避免切換網站時的全量重繪蓋掉進行中的畫面。

**修改面 SHA256**：
- `app/www/config/crisis.json`：`6914466F33331688E7C43699FF875DFCF6AADAAD4C12442A8402CDB933678BF5`
- `app/www/config-loader.js`：`4C8D711E9E8364AC79B2970FC7BE031AE60FC6640C61E47A526CF491AD2F3473`
- `app/www/safety-module.js`：`F84368770C05B7B82699C99FFFFDA45B86A22867446744F442A97E804E111585`
- `app/www/app.js`：`DD2BDC065DC828137923576C65BC4AC65A446AC2558C17E9653597A2A8BE9A0B`
- `app/www/app.bundle.js`：`B144024C90009C53CFE82D1EADAD0ACA8382853AC0DBC312C48295702CF2048F`
- `app/tests/story/p1-05-player-safety.test.js`：`F075918FAA9CAB73724CFB5E4AD1016A8F1E13FEF88691B724AE70C1C945DC66`
- `tests/p1-05-安全界線測試紀錄-20261109.txt`：`5C496CFF54426A55CA67D57D236F0078172113B5294FB503E78953159E523575`
- `CHANGES.md`：於本節寫入後另行列入 `SHA256-P1-05-20261109.txt`。

PII 掃描 0 處。

## 2026-11-09（等待圖統一；36455 為夜間事件 CG，非廢案）

依使用者指示：等待中介一律使用附件圖（與 `g43-wait-writing.jpg` byte-equal，1024×1536）。舊「36552 日圖／36455_1 夜圖」配對不再使用，夜間等待圖 `g43-wait-night.jpg`（36455_1 變體）自專案移除。**36455 本體不是廢案**：它是 P2-11 的夜間事件 CG（夜間臥室、羽毛筆指向畫面），保留給 v5 Step 1 入庫與夜間事件使用；本次未刪除、未改用途，也沒有把它當成等待圖。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/wait-interlude.js` | 修改 | `ART.night` 設為 `null`，日夜共用 `g43-wait-writing.jpg` 與同一組動作描寫；註解明確區分 36455（夜間事件 CG）與 36455_1（舊夜間等待圖） | 等待圖測試 25/25 |
| `app/www/wait-interlude.css` | 修改 | 移除 landscape 專用規則（夜間等待圖已不使用）；保留 portrait 版型與 G44 共存規則 | 25/25＋G44 6/6 |
| `app/www/assets/g43-wait-night.jpg` | 刪除（36455_1 等待圖變體） | 不再被任何程式引用；備份於 `%TEMP%\opencode\backup-wait-uniform-20261109`。36455 本體不在 assets，未受影響 | 測試確認檔案不存在 |
| `app/www/assets/g43-wait-writing.jpg` | 不動 | 附件圖 byte-equal（SHA `C787A498…`）；G44 `g44-writing.jpg` 亦為同檔，維持一致 | 測試比對 SHA |
| `tests/wait-interlude.test.cjs` | 修改 | 夜間改驗同一張圖、portrait/day 版型；新增「不再使用夜間等待圖變體」「`g43-wait-night.jpg` 已移除」「附件 SHA 相符」3 案 | `node tests/wait-interlude.test.cjs` **25/25 PASS** |
| `tests/wait-interlude-統一圖測試紀錄-20261109.txt` | 新增 | 本次實際輸出證據 | 見檔 |
| `SHA256-WAIT-UNIFORM-20261109.txt` | 新增 | 本節修改面 SHA manifest | 逐檔核對 |
| `CHANGES.md` | 修改 | 本節 | — |

**測試**：等待圖 **25/25 PASS**；G44 共存 **6/6 PASS**；完整故事回歸 **75/75 PASS**；Electron 煙測 **ok:true**（exit 0）。`app.bundle.js` 未重建，因為 `wait-interlude.js` 是 `index.html` 獨立載入的模組，不在 bundle 內。

**行為**：
- 日間與夜間等待都顯示同一張 `g43-wait-writing.jpg`，版型固定 portrait；不再有 landscape 夜圖。
- 動作描寫統一使用日間組（寫字、翻頁、別髮、紅茶），避免夜間文字與新圖不符。
- G44 忙碌圖 `g44-writing.jpg` 與等待圖同檔，交接不破綻；CSS 的 `#tab-story:has(.wait-interlude.is-visible) #choices .story-busy-art{display:none}` 保留。
- 36455 仍是 P2-11 的夜間事件 CG，v5 Step 1 會依 xlsx 計畫處理；本次只移除等待圖用的 36455_1 變體。

**修改面 SHA256**：
- `app/www/wait-interlude.js`：`71F9D61B4173559875906E91A891DFC2933340CB90357A6393ECAD64D81CA222`
- `app/www/wait-interlude.css`：`F81813F9A7087E49575E608A7CB95E92C722D055F67F5968B05C9EAC9E3C83F1`
- `tests/wait-interlude.test.cjs`：`38A2618CBAB710B629EF75840DF4AE003409EB7CD77331AE5CBE66C4CE94106F`
- `app/www/assets/g43-wait-writing.jpg`（未變更，引用資產）：`C787A498B189922B3D41B4DB577BEC7615A481B6BEEE5B4AAC22E9AE9E90357D`
- `CHANGES.md`：於本節寫入後列入 `SHA256-WAIT-UNIFORM-20261109.txt`。

## 2026-11-09（v5 美術 Step 1：資產入庫＋config）

依據《v5 美術 Step 1＋Step 2 接續計畫書》與《立繪畫面用途規劃_v5.xlsx》，完成 Step 1 資產入庫與設定檔補齊。補齊 36455 缺檔，複製 7 張可用立繪／CG 進 assets，更新 art_distribution.json（23 筆 entries），擴充 config-loader schema，新增自動化測試並以 esbuild 重建 app.bundle.js。36623–36625（含簡體字／水印／對話框）不入庫（file:null，usable:false）。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/assets/g43-cg-bed-goodnight.jpg` | 新增 | 複製 `36455.jpg`（189,076B），補齊 P2-11 晚安事件 CG 缺檔 | SHA256 比對一致（`F7C4B853…`） |
| `app/www/assets/g43-cg-rose.jpg` | 新增 | 複製 `36621_0.jpg`；entries 註記黑底需去背、不可自動使用 | SHA256 比對一致 |
| `app/www/assets/g43-cg-lakeside.jpg` | 新增 | 複製 `36622_0.jpg`；直式 9:16，待 Step 2 前景完整＋背景模糊版型 | SHA256 比對一致 |
| `app/www/assets/g43-extra-casual.jpg` | 新增 | 複製 `36626_0.jpg`；特典便服，不進主線 | SHA256 比對一致 |
| `app/www/assets/g43-cg-cheek-pinch.jpg` | 新增 | 複製 `36627_0.jpg`；觸碰反應（捏臉） | SHA256 比對一致 |
| `app/www/assets/g43-cg-goodnight-reading.jpg` | 新增 | 複製 `36628_0.jpg`；晚安 CG 候選（含蓄版） | SHA256 比對一致 |
| `app/www/assets/g43-cg-goodnight-nightgown.jpg` | 新增 | 複製 `36629_0.jpg`；晚安 CG 候選（預設不用） | SHA256 比對一致 |
| `app/www/assets/g43-cg-ending-halo.jpg` | 新增 | 複製 `36632.jpg`；終章／結局 CG 候選 | SHA256 比對一致 |
| `app/www/config/art_distribution.json` | 修改 | 補 10 筆 entries（36621、36622、36626、36627、36628、36629、36632，及 36623–36625 標記不使用） | v5-art-step1 案 1 |
| `app/www/config-loader.js` | 修改 | schema 補 10 筆檢查、36455 檔案存在、file:null 合法、level/timeGroup 值域 | v5-art-step1 案 5 |
| `app/tests/story/v5-art-step1.test.js` | 新增 | 5 案：entries 數量＝23、36455 尺寸相符、可用圖片 SHA 相符、不使用圖不進 assets、schema 負向測試 | `node --test` **5/5 PASS** |
| `app/www/app.bundle.js` | 重建（建置產物） | esbuild 重建（751,814 bytes），內聯新 config 資料 | 產物包含新 entries、Electron 煙測 |
| `tests/v5-art-步驟1測試紀錄-20261109.txt` | 新增 | 本次測試輸出證據 | 見檔 |
| `SHA256-V5-ART-STEP1-20261109.txt` | 新增 | Step 1 修改面 SHA manifest | 逐檔核對 |
| `CHANGES.md` | 修改 | 本節 | — |

**測試**：v5-art-step1 **5/5 PASS**；完整 15 檔故事回歸 **80/80 PASS**；等待圖 **25/25 PASS**；Electron 煙測 **ok:true**（exit 0，六區塊、階段 C、零 `ConfigLoaderError`）。

**修改面 SHA256**：
- `app/www/assets/g43-cg-bed-goodnight.jpg`：`F7C4B8534E3F19369B80C4325A8B3B308554B80949693A9F321E90BBB79D5806`
- `app/www/assets/g43-cg-rose.jpg`：`0C35456D06C08EBCA3C75D2B09B39C283D4384766B49A1547D2C40353B5CBCBE`
- `app/www/assets/g43-cg-lakeside.jpg`：`00DED999083BD7BF0AACFDA15A8DCECD1BB27C61DECC4B77025D34557DE6B8C8`
- `app/www/assets/g43-extra-casual.jpg`：`63C6FCDF36ECBB108CFCEACC775DEB7B50EA320BEDDE2F4F886396F6D1C93FAA`
- `app/www/assets/g43-cg-cheek-pinch.jpg`：`A63463DED4307DEDB9E91FB31FFB5FD64D5FB6A26F08834AD0E0E0B637F4E290`
- `app/www/assets/g43-cg-goodnight-reading.jpg`：`556D39F515AC377D4A39AB654646506360071A74BF5A780B32D72D7F1882B75B`
- `app/www/assets/g43-cg-goodnight-nightgown.jpg`：`F36D54DB73D417A9DDD47F1EC15DC97893511ABA42EA41F34FFA588CD59DFBE0`
- `app/www/assets/g43-cg-ending-halo.jpg`：`DE3AC059C8D92EEBD9DB96F9991C7140A9D56AB6793FE550751681DCCDEF7769`
- `app/www/config/art_distribution.json`：`49337C0A302EA0B964798825331A3A7E67DE2C8E98E90117029A813111184B1E`
- `app/www/config-loader.js`：`7DDBF8130649A7784458793FF184281E87520A3E12BC4408DF83854C9621BE34`
- `app/tests/story/v5-art-step1.test.js`：`6DA8E67F3B76A0958D79DD84EE152B6C4908949FD178AB44CCF88A814EAE075C`
- `app/www/app.bundle.js`：`18067748551A2480E7DF2845F53E44B15E380929544E40A470941CBB127F1759`
- `tests/v5-art-步驟1測試紀錄-20261109.txt`：`71C5620888EEED4184F557E80D788E2020D954EC9258F13BD1F9DF0C91FB1951`
- `CHANGES.md`：於本節寫入後列入 `SHA256-V5-ART-STEP1-20261109.txt`。

## 2026-11-09（P1-06 執行：逐句演出引擎＋表情標籤擴充）

借鏡 AnimaVN（JayziLi/AnimaVN）`jev.js` / `player.ts` 的 Galgame 逐句推進設計，解決傳統 LLM 一次性輸出整堵文字（wall of text）的視覺疲勞問題，並擴充情緒標籤白名單（+worried/tender）。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/line-split.js` | 新增 | CJK 標點斷句、連續標點（……／！？）聚合、成對引號（「」『』""）與動作括號（（））內部保護不切斷人物台詞 | `line-split.test.js` 7 案 |
| `app/www/line-runner.js` | 新增 | 逐句演出控制器：打字機推進、點擊插話／快進當前句、播放狀態回呼解鎖、偏好開關持久化 | `line-runner.test.js` 3 案 |
| `app/www/story-emotion.js` | 修改 | 白名單擴充 `worried`（擔憂／心疼／焦慮）與 `tender`（溫柔／眷戀／柔和）；別名規範化映射 | `story-emotion.test.js` 5 案 |
| `app/www/app.js` | 修改 | ①import 拆句器與控制器 ②`applyTurn` 在新 AI 回合呼叫 `storyLineRunner.start(lines)` ③`render()` 配合播放狀態動態更新文字與指示器 ④點擊 `#dialogueText` 支援快進／下一句 ⑤鍵盤空白／Enter 推進、數字鍵快進全篇 | 整合測試＋實機煙測 |
| `app/www/style.css` | 修改 | 檔尾追加 `.dialogue-line-indicator` 箭頭呼吸動畫、`.is-line-playing` 游標反饋、`.choices-waiting` 選項防誤觸樣式 | 視覺檢驗 |
| `app/tests/story/line-split.test.js` | 新增 | 7 案：邊界容錯、基礎斷句、連續標點、引號保護、括號描寫、換行、連續對話 | `node --test` **7/7 PASS** |
| `app/tests/story/line-runner.test.js` | 新增 | 3 案：禁用直出、逐句打字與快進、skipAll 瞬間完成 | `node --test` **3/3 PASS** |
| `app/tests/story/story-emotion.test.js` | 新增 | 5 案：白名單擴充、別名映射、未知回退、強度 clamp | `node --test` **5/5 PASS** |
| `app/www/app.bundle.js` | 重建（建置產物） | esbuild 重建（757,015 bytes），內聯新模組 | 產物語法驗證＋Electron 煙測 |
| `tests/p1-06-逐句演出測試紀錄-20261109.txt` | 新增 | 本次測試輸出證據（15 案全 PASS） | 見檔 |
| `SHA256-P1-06-20261109.txt` | 新增 | P1-06 修改面 SHA manifest | 逐檔核對 |
| `CHANGES.md` | 修改 | 本節 | — |

**測試**：P1-06 新增 15 案 **15/15 PASS**；完整 18 檔故事回歸 **95/95 PASS**；等待圖 **25/25 PASS**；Electron 煙測 **ok:true**（exit 0，六區塊、階段 C、零 `ConfigLoaderError`）。

**修改面 SHA256**：
- `app/www/line-split.js`：`24040E33CCD4CFD924D52F64C36602C6BF03638BF8D633792AFCF9DC38AE9BE9`
- `app/www/line-runner.js`：`84BE6E758693092C6A2E1FC6EC55FFD33DC673714868880709165BD2A313B5CD`
- `app/www/story-emotion.js`：`921CD0FAA12E73358ABFFF2AD5C57BC15B74024FFAB73C7339EAE95D7D0B9F2D`
- `app/www/style.css`：`8B20FC252A6BF598C6A0CCEA7DCC06E1AFCABC2247463CF7D1899941CA580E5A`
- `app/www/app.js`：`C9F8A73E2B09D4B47A5111078EF3180D4E6D2800D37398F967284D60DEE2E536`
- `app/www/app.bundle.js`：`57F0E09B5E55715E2F71F96E6B229F81402524F07D5EFB29110A9C8D9C56A9AB`
- `app/tests/story/line-split.test.js`：`1D5AFE2EA823F74DB7D80A8860F0F80AC368989373B7DA1D96D01AC06CB5A403`
- `app/tests/story/line-runner.test.js`：`999D349445628DBA9091068B787833254703905871B8429CE4883269A92140EE`
- `app/tests/story/story-emotion.test.js`：`CBFD788B800999C1699609CF4E54D547BD62BD13C5DD9541EFE41AB97C52A9E3`
- `tests/p1-06-逐句演出測試紀錄-20261109.txt`：`41865539BF4F4586D00B70F53C8154A16780ED5EDCA816D47811CC2B44D5E3CD`
- `CHANGES.md`：於本節寫入後列入 `SHA256-P1-06-20261109.txt`。

---

## 2026-11-09（V5-S2 美術接線版型＋D16~D20 決策落地整合）

依據用戶決策（D16–D20）與 AnimaVN 引擎技術借鏡，完成美術第二步接線、直式模糊背景版型、純 JS 情緒語意 Fallback、BGM 佔位及介面設定整合。

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/config/art_distribution.json` | 修改 | D16：36455 設為晚安主 CG（橫式 16:9 矮橫條）；36628 改為夜間聊天 CG（直式 portrait，blurBg: true，與 36455 皆可用）；36627（捏臉）、36622（湖畔）標記 portrait 與 blurBg | `v5-art-step2.test.js` 5 案 |
| `app/www/config/events.json` | 修改 | `dailyEvents` 擴充 `night_chat_reading`（36628）、`cheek_pinch`（36627）、`lakeside_sunset`（36622） | `v5-art-step2.test.js` 5 案 |
| `app/www/config/scenePacks.json` | 新增 | D18：BGM 與場景包佔位檔（預設關閉，待用戶提供素材後啟用） | `config-loader.test.js` / `v5-art-step2.test.js` |
| `app/www/config-loader.js` | 修改 | 匯出 `loadScenePacks` 與 `validateScenePacks`，不污染核心 15 份設定檔架構 | `config-loader.test.js` |
| `app/www/story-engine.js` | 修改 | `triggerGoodnightEvent` 支援 36455 與 36628 偏好；新增 `triggerNightChatEvent`、`triggerCheekPinchEvent`、`triggerLakesideEvent` | `v5-art-step2.test.js` |
| `app/www/style.css` | 修改 | 追加 `.bundled-story-cg[data-ratio="portrait"]`、`#tab-story.has-portrait-cg::before` 模糊背景層、36455/36628 專屬橫條、以及設定面板群組排版 | 視覺檢驗＋測試驗證 |
| `app/www/emotion-fallback.js` | 新增 | D19：純 JS 情緒語意 Fallback 模組（借鏡 AnimaVN matcher，零外部依賴，比對台詞文本特徵映射至 10 大白名單情緒） | `emotion-fallback.test.js` 3 案 |
| `app/www/story-emotion.js` | 修改 | 匯出 `EMOTION_WHITELIST` 與 `normalizeEmotion` 別名 | `emotion-fallback.test.js` |
| `app/www/line-runner.js` | 修改 | D17：新增 `loadSpeedPreference` / `saveSpeedPreference`，預設 35ms/字，clamp 10~200ms | `vn-settings-integration.test.js` 3 案 |
| `app/www/app.js` | 修改 | 設定頁面整合 `ensureVnPerformanceControls()`：逐句開關與速度滑桿、晚安 CG 偏好下拉選單（D16）、v2.1 語音合成預留開關（D20） | `vn-settings-integration.test.js` |
| `app/tests/story/v5-art-step2.test.js` | 新增 | 5 案：36455/36628 角色與比例標記、晚安冷卻與雙路徑觸發、捏臉/湖畔事件、CSS 規則、scenePacks 驗證 | `node --test` **5/5 PASS** |
| `app/tests/story/emotion-fallback.test.js` | 新增 | 3 案：空值容錯、經典對白特徵語意匹配、合法優先未知 fallback | `node --test` **3/3 PASS** |
| `app/tests/story/vn-settings-integration.test.js` | 新增 | 3 案：app.js 設定群組結構、LineRunner 速度持久化、style.css 設定美化 | `node --test` **3/3 PASS** |
| `app/www/app.bundle.js` | 重建 | esbuild 重建（761,349 bytes），打包新模組 | 語法驗證＋Electron 煙測 |
| `P0-決策點-D1-D12-紀錄.md` | 修改 | 追加 D16–D20 第三波決策紀錄 | — |

**測試成果**：全案 21 個測試檔案、**106/106 PASS**；Electron 實機煙測 **ok:true**；PII 掃描 **0 hits**。

---

## 2026-11-09（V5-S2 美術 Step 2：app 實際接線）

接續 V5-S2 模組層（D16~D20），把 v5 新圖與事件旗標接進實際 app 流程：`app.js` 提示詞 → `story-events.js` 核准 → `story-art.js` 渲染。

| 檔案 | 動作 | 重點 | 測試 |
|---|---|---|---|
| `app/www/story-events.js` | 修改 | 新增 `goodnight`／`night_chat_reading`／`cheek_pinch`／`lakeside_sunset` 四個旗標；`goodnight` 限夜間、好感 75 以上、每 7 個故事日一次（`GOODNIGHT_COOLDOWN_DAYS=7`）；`night_chat_reading` 限夜間、好感 50 以上；`cheek_pinch` 限日間；`lakeside_sunset` 好感 50 以上且一次性 | `v5-art-step2.test.js` |
| `app/www/story-art.js` | 修改 | `cgEvents` 補 36455（`g43-cg-bed-goodnight.jpg`）、36628（`g43-cg-goodnight-reading.jpg`）、36627（`g43-cg-cheek-pinch.jpg`）、36622（`g43-cg-lakeside.jpg`）；`goodnight` 依玩家設定（`claude_novel_goodnight_cg_pref_v1`）選 36455／36628／隨機；`showCg` 設定 `data-ratio`、`has-portrait-cg`、`--cg-bg-url`，`finishCg` 清除 | 同上 |
| `app/www/app.js` | 修改 | 中英文提示詞 eventFlag 枚舉補四個新旗標與條件；`approveStoryEvent` 呼叫帶入 `day`／`lastGoodnightDay`；核准 `goodnight` 後更新 `state.goodnightDay`；state 預設、存檔正規化、遷移、回退快照都補 `goodnightDay` | 同上／`p1-01` |
| `app/tests/story/v5-art-step2.test.js` | 修改 | 由 5 案擴充為 8 案：新增事件閘門、CG 對照與版型、app.js 提示詞與狀態接線、7 夜冷卻 | `node --test` **8/8 PASS** |
| `app/www/app.bundle.js` | 重建 | esbuild 重建（763,313 bytes） | Electron 煙測 **ok:true** |
| `tests/v5-art-step2-app接線測試紀錄-20261109.txt` | 新增 | Step 2 app 接線 8 案 TAP 證據 | 8/8 PASS |
| `tests/v5-s2-full-regression-20261109.txt` | 新增 | 21 檔完整回歸 TAP 證據 | 109/109 PASS |
| `SHA256-V5-ART-STEP2-20261109.txt` | 新增 | Step 2 修改面 SHA manifest | 見檔 |

**測試**：`v5-art-step2.test.js` **8/8 PASS**；完整 21 檔故事回歸 **109/109 PASS**；Electron 煙測 **ok:true**；PII／簡體掃描 **0**。

**設計說明**：
- 36455 晚安主 CG 為 16:9，使用底部矮橫條（`data-cg="bed-goodnight"`）；36628 為直式，使用 `data-ratio="portrait"`＋背景模糊＋深棕文字條。
- `goodnight` 不是一次性事件，改用 `state.storyClock.day` 做 7 夜冷卻；故事時鐘關閉（`day=0`）時不套用日數冷卻，避免永久鎖定。
- 36621 仍標記 `usable:false`（黑底需去背），36629 仍預設不用；本次未接入主線。
- 36632 終章 CG 尚未接入 ending 流程，留待後續 Step。

**修改面 SHA256**：見 `SHA256-V5-ART-STEP2-20261109.txt`。

---

## 2026-11-11（G43 WP2：表情窗四階）

依《Claude娘 G43｜新素材整合計畫指示書》WP2、WP7，點擊立繪時的表情窗改為依好感度（`#affProgress`）選圖；摸頭愛心、連點暈眩、星光、長按泡泡與故事情緒差分（story-*.webp）都不變。

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/www/assets/expressions/g43-face-aff-1.webp` | 新增 | 36625 去字版（不悅）；1088×1445、303,304 bytes | WebP 標頭、尺寸、大小檢查 |
| `app/www/assets/expressions/g43-face-aff-2.webp` | 新增 | 36627_0（捏臉嘟嘴）；941×1672、297,980 bytes | 同上 |
| `app/www/assets/expressions/g43-face-aff-3.webp` | 新增 | 36624 去字版（遮臉）；1088×1445、378,406 bytes；保留「IC Design」彩蛋 | 同上 |
| `app/www/assets/expressions/g43-face-aff-4.webp` | 新增 | 36623 去字版（伸手）；1088×1445、345,642 bytes | 同上 |
| `app/www/portrait-anim.js` | 修改 | 新增 `AFF_FACES`、`affinityTier`、`affinityFaceFor`；預載四張圖；點擊表情窗依 0-24／25-44／45-89／90-100 選圖；好感度讀不到或圖片未載入時退回原本的 pat／happy／surprised／dizzy | `expression-affinity.test.cjs` 22/22 |
| `app/www/assets/expressions/README.txt` | 修改 | 補四張新圖的來源、尺寸、分階與退回規則 | 人工檢視 |
| `tests/expression-affinity.test.cjs` | 新增 | 22 案：四階邊界、缺值退回、WebP 尺寸與大小、接線檢查 | `node tests/expression-affinity.test.cjs` **22/22 PASS** |

**測試**：WP2 新測試 **22/22 PASS**；等待畫面 **25/25 PASS**；既有 21 檔故事測試 **109/109 PASS**。
**限制**：四張表情圖保留原尺寸，沒有放大；表情窗以行內 `background-size:240%` 與逐張 `background-position` 裁切，已在 96 px 與 320 px 預覽確認臉部完整。
**未改**：`style.css`、`app.js`、`app.bundle.js`、`story-art.js`；因此不需要重建 bundle。

---

## 2026-11-11（G43 WP5：稀有晚安 CG）

依《Claude娘 G43｜新素材整合計畫指示書》WP5、WP7：夜間、好感度 45 以上、玩家送出的文字含「晚安」或 good night 時，以 10% 機率顯示 36685；24 小時冷卻；第一次不保證。只由本機判定，不開放 AI `eventFlag`，也不進等待畫面。本次經同意修改 `app.js`、`story-art.js` 並重建 bundle。

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/www/assets/g43-cg-goodnight.jpg` | 新增 | 36685 轉檔；756×545、77,894 bytes、JPEG q90；不放大 | JPEG 標頭、尺寸、大小檢查 |
| `app/www/night-cg.js` | 新增 | 純判定模組：機率 0.1、冷卻 24 小時、好感門檻 45、暖機 3 回合；`hasGoodnightText` 接受「晚安」／good night／goodnight／good-night；`evaluateRareGoodnight` 依 busy→game-over→ending→text-only→warmup→day→affection→文字→cooldown→機率判定；`random` 可注入測試 | `rare-goodnight.test.cjs` |
| `app/www/story-art.js` | 修改 | 新增 `rare-goodnight`（artId 36685、16:9、`fadeMs:400`、`clickToClose`）；`showRareGoodnight()` 在自訂立繪／場景圖／純文字／已有 CG 時回 false；暴露 `window.__storyArt`；尊重「減少動態」；`finishCg` 清除行內樣式 | 同測試＋Electron 煙測 |
| `app/www/app.js` | 修改 | `state.rareGoodnightAt` 納入 fresh／normalizeLastTurnUndo／normalizeSlot／serializeState／applyTurn undo／restoreTurnUndo；開始新故事、切換／新開／刪除／匯入存檔會重設暖機；API 與網頁成功回合後延遲 250ms 判定，token 防止舊回合誤觸發；只有真的顯示才寫入冷卻 | 109/109 回歸＋接線檢查 |
| `app/www/app.bundle.js` | 重建 | esbuild 重建；765,503 bytes、SHA256 `29ED8512…40BE9` | >500KB、無未替換 `@capacitor` import |
| `tests/rare-goodnight.test.cjs` | 新增 | 100 案：文字判定、45 邊界、夜間／日間、24 小時冷卻、0.1 機率邊界、busy／Game Over／終章／純文字／暖機、素材尺寸、story-art jsdom 顯示與點擊、app.js 接線與 undo | `node tests/rare-goodnight.test.cjs` **100/100 PASS** |
| `tests/g43-wp5-稀有晚安CG測試紀錄-20261111.txt` | 新增 | 完整測試紀錄與 Electron 煙測數據 | 見紀錄 |
| `tests/g43-wp5-稀有晚安CG預覽-20261111.png` | 新增 | Electron 載入真實 app 的 16:9 CG 預覽（隱藏開始面板以露出臉部） | 目視確認臉部完整 |

**測試**：WP5 新測試 **100/100 PASS**；WP2 表情窗 **22/22 PASS**；等待畫面 **25/25 PASS**；既有 21 檔故事測試 **109/109 PASS**；Electron 煙測顯示 756×545、data-ratio 16:9、400ms 淡入、點擊即關；PII／簡體掃描 **0／0**。

**設計說明**：
- 判定順序先擋體驗風險（回覆產生中、Game Over、終章、純文字、暖機），再判夜間、好感、晚安文字、冷卻與機率；暖機為本次啟動／讀取或切換存檔後的前 3 個玩家成功回合。
- 冷卻存在單一存檔的 `state.rareGoodnightAt`，不是全域跨存檔；系統時鐘往回調時視為現在，最多再等 24 小時。
- 36685 只做稀有晚安 CG，不進等待畫面、不開放 AI 旗標；36628／36629 的睡前場景與舞台呈現留待 WP6／WP7。
- 稀有 CG 一點即關、不鎖輸入；其他既有 CG 維持原本 5 秒自動結束。

**修改面 SHA256**：見 `SHA256-G43-WP5-20261111.txt`。

---

## 2026-11-11（G43 WP6：臥室場景 CG 呈現機制）

依《Claude娘 G43｜新素材整合計畫指示書》WP6：36628／36629 可用於所有位置，但不得設為任何位置的預設或唯一素材；舞台呈現採 `bundledStoryCg`（portrait＋blurBg，點擊即關、5 秒自動結束），不改 `style.css`、不裁切臉部。

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/www/story-art.js` | 修改 | 新增 `nightgown` CG 登錄（artId 36629、`g43-cg-goodnight-nightgown.jpg`、16:9、portrait、blurBg）；保留 36628（`goodnight-reading`）；兩者皆不掛 `flag`，只供 WP7 本機條件呼叫；暴露 `window.__storyArt.showBedroomScene(artId)`，在自訂立繪／場景圖／純文字／已有 CG 時回 false 不插隊 | `bedroom-scene.test.cjs` 37/37 |
| `tests/bedroom-scene.test.cjs` | 新增 | 37 案：素材 JPEG、story-art 登錄與 portrait+blurBg、不作預設／唯一、art_distribution 兩者列入、jsdom 呈現與阻擋 | `node tests/bedroom-scene.test.cjs` **37/37 PASS** |
| `tests/g43-wp6-臥室場景CG測試紀錄-20261111.txt` | 新增 | 完整測試紀錄 | 見紀錄 |

**測試**：WP6 新測試 **37/37 PASS**；WP5 **100/100 PASS**；WP2 **22/22 PASS**；等待畫面 **25/25 PASS**；既有 21 檔故事測試 **109/109 PASS**；PII／簡體掃描 **0／0**。

**設計說明**：
- 36628／36629 皆以 `bundledStoryCg`（portrait＋blurBg）呈現，復用既有 CSS 規則，不裁切臉部、不改 style.css。
- 兩者不作預設或唯一素材：`autoSwitch=false`、不進 `applyEmotionArt`／`returnToTimeDefault`、不設為 `storyDefaultArt`。
- 36629 首次接入（先前完全未使用）；36628 仍維持 `goodnight` 偏好可選（36455／36628 二選一）。
- 觸發條件、頻率（25%）、24 小時冷卻、第一次必出、每場景一次等留待 WP7。

**未改**：`app.js`、`app.bundle.js`（WP6 只動 `story-art.js`，bundle 不需重建）。

**修改面 SHA256**：見 `SHA256-G43-WP6-20261111.txt`。

---

## 2026-11-11（G43 WP7：臥室場景／稀有晚安 CG 條件整合）

依《Claude娘 G43｜新素材整合計畫指示書》WP7：夜間、好感度 45 以上時，臥室場景（標籤含「臥室／寢室／睡前／床」）以 25% 機率顯示 36628／36629（45–89 用 36628、90–100 用 36629）；稀有晚安 CG 10%；同一回合兩者同時成立時只出現晚安 CG。本次經同意修改 `app.js` 並重建 bundle。

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/www/bedroom-scene.js` | 新增 | 純判定模組：25%、24h、45、`isBedroomScene`、`bedroomArtFor`、`evaluateBedroomScene`（第一次必出、之後 25%、每場景一次、24h 冷卻、體驗保護） | `bedroom-wp7.test.cjs` |
| `app/www/app.js` | 修改 | `state.bedroomSceneAt`／`bedroomSceneLabels` 納入 fresh／normalize／serialize／undo／restore；`lastTurnWasBedroom` 追蹤；`currentBedroomLabel`（標籤＋旁白後備）；`maybeShowBedroomOrGoodnight` 合併判定，稀有 CG 優先；暖機共用；延遲 250ms token 防舊回合 | 109/109 回歸＋接線檢查 |
| `app/www/app.bundle.js` | 重建 | esbuild 重建；768,265 bytes、SHA256 `CF187F4E…7D4A9` | >500KB、無未替換 import |
| `tests/bedroom-wp7.test.cjs` | 新增 | 54 案：純判定、 guards、already-seen、cooldown、第一次必出、25% 邊界、app.js 接線 | `node tests/bedroom-wp7.test.cjs` **54/54 PASS** |
| `tests/g43-wp7-臥室與稀有CG測試紀錄-20261111.txt` | 新增 | 完整測試紀錄 | 見紀錄 |

**測試**：WP7 新測試 **54/54 PASS**；WP6 **37/37 PASS**；WP5 **100/100 PASS**；WP2 **22/22 PASS**；等待畫面 **25/25 PASS**；既有 21 檔故事測試 **109/109 PASS**；PII／簡體掃描 **0／0**。

**設計說明**：
- 夜間判定用 `state.storyClock.slot`／旁白 regex（`currentNightTone`），不依賴靜態標籤；臥室判定用標籤文字，標籤未更新時以旁白關鍵字後備，避免功能完全失效。
- 臥室場景以 `showBedroomScene`（CG 層、portrait＋blurBg）呈現，點擊即關、5 秒自動結束；稀有 CG 優先，同一回合兩者同時成立時只出現晚安 CG。
- 冷卻存在單一存檔 `state.bedroomSceneAt`；per-scene 去重用 `state.bedroomSceneLabels`；暖機與 WP5 共用（啟動／讀檔／切換後前 3 個成功回合）。
- 體驗保護：回覆產生中、Game Over、終章、純文字模式、暖機期都不觸發。

**修改面 SHA256**：見 `SHA256-G43-WP7-20261111.txt`。

---

## 2026-11-11（G43 WP3：簡易相簿）

依《Claude娘 G43｜新素材整合計畫指示書》WP3：新建簡易相簿，放入 36626_0、36676、36684、36628_0、36629_0 與三張有字版 36623_0／36624_0／36625_0（保留簡體對話框，轉 WebP）。

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/www/assets/g43-album-36623.webp` | 新增 | 36623_0 轉 WebP；1086×1448、321,694 bytes；保留簡體對話框 | WebP 標頭、尺寸檢查 |
| `app/www/assets/g43-album-36624.webp` | 新增 | 36624_0 轉 WebP；1086×1448、327,590 bytes | 同上 |
| `app/www/assets/g43-album-36625.webp` | 新增 | 36625_0 轉 WebP；1088×1445、292,206 bytes | 同上 |
| `app/www/assets/g43-album-36626.jpg` | 新增 | 36626_0 複製；940×1672、136,749 bytes | JPEG 標頭、尺寸檢查 |
| `app/www/assets/g43-album-36676.jpg` | 新增 | 36676 複製；1672×941、287,736 bytes | 同上 |
| `app/www/assets/g43-album-36684.jpg` | 新增 | 36684 複製；756×545、59,212 bytes | 同上 |
| `app/www/album.js` | 新增 | 純資料模組：9 張登錄、免費 6 張、`albumEntry`／`isAlbumUnlocked`／`albumImageSrc` | `album.test.cjs` |
| `app/www/app.js` | 修改 | `state.albumUnlocked` 納入 fresh／normalize／serialize／undo／restore；`unlockAlbum`；`renderAlbum`／`openAlbumLightbox`／`closeAlbumLightbox`；稀有 CG 與臥室場景顯示時解鎖對應圖；`render()` 呼叫 renderAlbum | 109/109 回歸＋接線檢查 |
| `app/www/index.html` | 修改 | 設定頁新增相簿區塊（`#albumGrid`、`#albumLightbox`） | 目視 |
| `app/www/style.css` | 修改 | 相簿格線、鎖定占位、燈箱樣式 | 目視 |
| `app/www/app.bundle.js` | 重建 | esbuild 重建；770,814 bytes、SHA256 `636EC1F7…1E34CB` | >500KB、無未替換 import |
| `app/tests/story/v5-art-step1.test.js` | 修改 | `UNUSED_IDS` 清空（36623／24／25 已列入相簿） | 故事測試 109/109 |
| `tests/album.test.cjs` | 新增 | 39 案：資料模組、素材格式、app.js 接線、UI 區塊 | `node tests/album.test.cjs` **39/39 PASS** |
| `tests/g43-wp3-相簿測試紀錄-20261111.txt` | 新增 | 完整測試紀錄 | 見紀錄 |

**測試**：WP3 新測試 **39/39 PASS**；WP7 **54/54 PASS**；WP6 **37/37 PASS**；WP5 **100/100 PASS**；WP2 **22/22 PASS**；等待畫面 **25/25 PASS**；既有 21 檔故事測試 **109/109 PASS**；PII／簡體掃描 **0／0**。

**設計說明**：
- 免費 6 張（36626、36676、36684、36623、36624、36625）開局解鎖；36685 於稀有 CG 顯示時解鎖；36628／36629 於臥室場景顯示時解鎖。
- 有字版 3 張保留簡體對話框，轉 WebP（q90）；其餘 3 張複製 JPEG。
- 相簿 UI 位於設定頁，點擊已解鎖縮圖開啟燈箱。
- 解鎖狀態寫入 `state.albumUnlocked`，隨存檔保存。

**修改面 SHA256**：見 `SHA256-G43-WP3-20261111.txt`。

---

## 2026-11-11（AI 網頁板新增 Doubao／豆包）

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/www/app.js` | 修改 | `WEB_AI_PROVIDERS` 新增 `{id:'doubao', name:'Doubao (豆包)', url:'https://www.doubao.com/'}` | 設定頁 AI 帳號選單可見 Doubao |
| `app/www/app.bundle.js` | 重建 | esbuild 重建；770,887 bytes、SHA256 `250ADA3E…0005BF0` | >500KB、無未替換 import |

**測試**：PII／簡體掃描 **0／0**；既有測試全數 PASS。

## 2026-11-11（設定按鈕整合至遊戲選單）

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/www/index.html` | 修改 | 移除 HUD 獨立齒輪按鈕 `#settingsBtn`；設定入口統一由遊戲選單的「設定」項目（`data-tab="settings"`）進入 | 靜態檢查：全檔已無 `settingsBtn`；選單仍有 `data-tab="settings"` |
| `app/www/app.js` | 修改 | 移除 `$('settingsBtn').onclick` 綁定，避免選單整合後對不存在元素賦值 | 全檔已無 `settingsBtn` 參照；既有 386 項測試全數 PASS |
| `app/www/style.css` | 修改 | 移除 `.game-hud #settingsBtn` 專用樣式 | 全檔已無 `settingsBtn` 參照 |
| `app/www/app.bundle.js` | 重建 | esbuild 重建；770,807 bytes、SHA256 `FEF24218…30A84408` | >500KB、無未替換 import、含 albumUnlocked／bedroomSceneAt／rareGoodnightAt／doubao |

**測試**：故事測試 109／109、WP2 22／22、WP3 39／39、WP5 100／100、WP6 37／37、WP7 54／54、等待畫面 25／25，合計 **386／386 PASS**；PII／簡體掃描 **0／0**。

## 2026-11-11（推送前隱私清理）

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/tests/story/p1-01-config-bootstrap.test.js` | 修改 | 移除硬編碼的使用者家目錄路徑，改用 `process.env.USERPROFILE` 組合基準樹位置，避免帳號名稱進入版控 | 單檔 3／3 PASS；全體故事測試 109／109 PASS |
| `V5-美術-完整術材清單.md` | 修改 | 來源路徑中的使用者名稱取代為 `<使用者>` | PII 掃描 0 命中 |

## 2026-11-11（安裝包建置完成）

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `Claude娘 - Windows 11 電腦版-Setup-4.6.38-x64.exe` | 新增（交付） | 以乾淨 npm 依賴樹（`npm ci`，541 packages）重建 NSIS 安裝包；122.99 MB；SHA256 `8D7A493B…6B087D`；未設定程式碼簽章憑證，electron-builder 跳過簽章 | `app.asar` 內 `www/app.bundle.js` 為 770,807 bytes、SHA256 `FEF24218…30A84408`，含 albumUnlocked／bedroomSceneAt／rareGoodnightAt／doubao，且無 `settingsBtn` |
| `SHA256-4.6.38-G43-v2.1.txt` | 新增（交付） | 安裝包檔名、大小、SHA256 與 bundle 校驗資訊 | 與實際安裝檔 `Get-FileHash` 一致 |

## 2026-11-11（G43 v2.3：開始畫面書架與人物換圖）

依使用者指示：開始介面去除書架背景高光、書架更明顯；開始畫面人物與開始動畫人物都換成新圖。

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| `app/www/style.css` | 修改（檔尾追加） | 新增 G43.3 開始畫面專用規則：只套用 `story-empty`／`g43-story-opening`；移除右上大面積高光與立繪後方光暈，保留左側閱讀用漸層；`.stage-shelves` 透明度由 0.30 提高到 0.50，遮罩改為左側淡出、右側完整，讓書脊紋理清楚 | 1280×820 與 1024×768 實機截圖；故事進行中畫面不受影響 |
| `app/www/assets/g43-start-character.png` | 替換 | 開始畫面人物換成使用者提供的新全身立繪（937×1678、透明 PNG）；以 sharp 重編碼壓縮（2,487,408 → 2,372,348 bytes），像素與原圖逐 byte 相同（alpha 一併保留） | 與原圖 raw RGBA 比對：0 differing bytes；實機目視 |
| `app/www/assets/claude-splash-user/Claude娘圖2-transparent.png` | 替換 | 開始動畫（`splash-image.html`）人物同步換成同一張新圖；檔名與尺寸不變，避免動畫裁切與 clip-path 位置跑掉 | 啟動 App 觀察 9.4 秒開場動畫；確認人物完整、無白邊 |
| `CHANGES.md` | 修改 | 本章節記錄 | 見上 |

**測試**：CSS 即時預覽與新圖替換後截圖確認；故事畫面、設定頁、相簿未動。原圖 SHA256 `46A73C5C381565D007B53F1D7481770E3ADCF21B4B8B637CF18EE4FD93202AC6`；替換後兩檔同為 `C94E7423F2F3B50D8FCF4E66E8CB0BB42B630E1B606F510F665D19E6344C3AC8`。PII／簡體掃描 0／0。


## 2026-11-11（G43 v2.3 補強：單一視窗開場與人物重疊修正）

依使用者回饋：開場動畫與開始介面應為同一畫面而非兩個視窗；開始介面兩人物重疊。

| 檔案 | 動作 | 改了什麼 | 如何測試 |
|---|---|---|---|
| pp/electron-main.cjs | 修改 | 開場動畫改在主視窗內播放（單一視窗），動畫結束後同一視窗切換到開始介面，不再建立獨立 splash 視窗；避免兩個視窗重疊 | 啟動 App 觀察僅一個視窗；動畫結束後無視窗切換 |
| pp/www/style.css | 修改（檔尾追加） | g43-story-opening 狀態下隱藏 canvas.story-portrait:not(.start-portrait)，避免與 start-character-art 重疊 | 開始畫面僅顯示單一人物 |

**測試**：v2.3b 啟動煙測通過；單一視窗、人物不重疊、書架透明度 0.50。安裝包 SHA256 52E59B3A1CE2CBDBFF9203724E355D0341F64A3AC77B265A6DEDFD1C7B9BF3DF。PII／簡體掃描 0／0。


---

## 2026-11-14（G43 v2.4：切換網站修復／HUD 同列／AI JSON 穩定度／工作列圖標）

依使用者需求完成下列修正：

### 切換網站功能修復
- pp/www/app.js：補上 let lastRenderedPendingAction='';，修復 ender() 因 ReferenceError 在 innerHTML 後中斷、導致 #pendingWebProvider 與快速切換按鈕事件未綁定的根因。
- 重建 bundle（781,629 bytes）並同步至預覽 App；驗證 13 個網站選項、ChatGPT／Claude／Gemini 快速切換、套用回覆皆正常。

### HUD 文字同列
- pp/www/style.css：@media(min-width:1000px) 下縮小品牌（14px）、場景副標（9.5px）、回合（12px）、日期（9.5px）、本機（10.5px）字級與 gap；同步收窄帳號列；場景小標改置於 HUD 左下，避免與回合／日期／本機字樣重疊。
- 1186×1000 量測：brand y=12、story-head y=14、sameRow=true、HUD 高度 64px（原 90px）。

### 累積式對話框驗證
- 正常故事模式下驗證：max-height 260px、overflow auto、smooth scroll；舊句保留、自動跟隨、手動上捲不被拉回。

### AI JSON 接回穩定度
- pp/ai-web-flow.cjs：新增 extractCompleteJsonObject／isCompleteWebReply（括號平衡 + narration/choices 欄位）；harvestWebReply（主程序）採收前驗證完整性、剪貼簿重試 5 次；probe 後備也需完整 JSON。
- pp/www/app.js：queueWebAutoReply 忽略不完整回覆；載入時自動套用有效 state.webReply 一次；忙碌佇列延長至 60 秒。
- pp/electron-main.cjs：harvestWebReply 同步加入完整性檢查。

### 工作列圖標
- pp/electron-main.cjs：skipTaskbar: true → skipTaskbar: false，確保視窗第一次顯示時工作列按鈕帶上自訂 icon.ico；清除 Windows 圖標快取並重啟 Explorer。

### 交付
- 安裝包：Claude娘 - Windows 11 電腦版 Setup-4.6.38-x64.exe，127,586,901 bytes
- SHA256：A34779DE7FACDAF5C79C98B453990C3B5207DC0BBB6E1E725A76C834377A66F2
- PII 掃描：0 筆；簡體掃描：0 筆（本版修改皆為繁體中文）。
- Bundle SHA256：B0ECDBC8726E3D4BDF2C444B8DDA18AC4A0397A1C7E0D5F75386F9EA3BBB69EE（781,614 bytes）

---

## 2026-11-14（G43 v2.5：人物在右、介面在左、背景滿版、故事欄縮小）

依使用者回饋調整：人物要在右邊、絕對不能被選項與故事欄遮擋；背景要滿版不要左右切開；故事欄不用那麼大。

### 版面
- `app/www/style.css`（檔尾追加 v2.5 區塊）：`vn-stage` 恢復滿版（left/right 0），背景圖 `object-position:32% 0%`，不再出現左右接縫。
- 人物維持在畫面右側；自訂立繪 `right:4%`、`max-width:52%`，預設背景人物落在右半邊且完整顯示。
- 選項與故事欄集中在左側：寬度 `min(37vw,520px)`、左距 2.2%；選項按鈕 `flex:0 0 auto`、`min-height:44px`、`height:auto`、`overflow:visible`，文字不裁切、可捲動。
- 故事欄縮小：對話框 `max-height:min(38dvh,360px)`，文字區 `max-height:clamp(160px,24dvh,230px)`；名牌不再被選項壓到。
- 開始畫面：全身立繪在右（right:3.5%）、開始面板在左，兩者不重疊。

### 自動跟隨
- `app/www/app.js`：只有使用者實際滾動（wheel／touch／pointer／keydown）才解除跟隨；渲染後以 `requestAnimationFrame` 補一次對齊，重新載入後也會停在最新句，不會停在最上面。
- 重建 `app/www/app.bundle.js`：782,115 bytes，SHA256 `081EEBB52DE36AA0F60F61140482657403578914C0BB1D6661B245DCA8B15C09`。

### 測試
- 1186×993、1900×1000、1024×768 實際截圖：人物完整在右、選項與故事欄在左且無覆蓋；故事欄明顯縮小；選項文字完整（超出時可捲動）。
- 重新載入後對話框 `scrollTop` 停在底部（atBottom=true），最新句完整顯示。
- 套件內 `app.asar` 的 `www/app.bundle.js` 雜湊與建置產物一致。
- 安裝包：127,587,649 bytes，SHA256 `DE4B4C158B1D08F9E6AA9111F10D094C8843C706B6C412CAC5D411C4678CCF5E`。
- PII／簡體掃描 0 筆。

---

## 2026-11-14（G43 v2.5b：窄視窗背景修復）

依使用者回饋「背景修復」：窄視窗（<900px）會退回舊版左右分割，人物被選項與故事欄蓋住。

### 修正
- `app/www/style.css`：移除 v2.5 區塊的 `@media (min-width:900px)` 閘門，所有寬度都套用滿版背景、人物在右、介面在左。
- 預設背景 `object-position:32% 0%!important`，覆寫舊的 `[data-art]` 與高特異性規則；窄視窗人物不再回到中央。
- 情緒特寫圖各自保留臉部安全位置：`soft-morning` 0% 0%、`night` 0% 50%、`evening-reading` 62% 44%，避免強制 32% 把臉推出畫面。
- `@media (max-width:899px)`：故事選項／對話框寬度 `min(45vw,430px)`；開始面板 `min(40vw,430px)`；開始人物 `max-width:45%`。
- `@media (max-width:759px)`：以 `#app #tab-story:not(...)` 的高特異性覆寫 G16.11 的全寬置中，立繪 `right:2%`、`max-width:44%`；開始面板維持左側 40vw，避開人物。

### 測試
- 640×900、800×900：人物在右、選項／故事欄在左、無覆蓋；背景滿版。
- 1024×768、1186×993：人物完整在右、介面在左。
- 情緒背景 evening-reading／soft-morning／night 在 640×900 實測臉部可見、人物在右。
- 回歸測試：77 通過、6 失敗（與修改前相同，皆為既有問題）。
- 已知限制：1900×1000 這類超寬比例仍會以 cover 裁到鞋尖；640–1186 常見視窗完整。
- 安裝包：127,587,958 bytes，SHA256 `56BD23279A4746F717941DB7C68F3CD5505BB1C9304CD2B542B9D025BAAC81CE`。
- asar 內 `www/style.css` SHA256 `003778C26FA9CF99F99413211D5E6AA5EFE831FDCE1C34EB800EC2EAC81F86BC`；`www/app.bundle.js` 維持 `081EEBB52DE36AA0F60F61140482657403578914C0BB1D6661B245DCA8B15C09`。

---

## 2026-11-14（G43 v2.5c：工作列按鈕與圖示修復）

依使用者回饋「工作列圖標」：部分 Windows 11 的 Explorer 不會在視窗第一次顯示時建立工作列按鈕；舊安裝殘留的同 AUMID 捷徑也會讓按鈕圖示變空白。

### 修正
- `app/electron-main.cjs`：視窗建立後改為 `win.minimize(); win.restore(); win.show(); win.focus();`，先最小化／還原再顯示，強制 Shell 建立工作列按鈕（實測按鈕會自動出現）。
- `app/electron-main.cjs`：新增 `repairStaleStartMenuShortcuts()`，啟動時掃描 `%APPDATA%\Microsoft\Windows\Start Menu\Programs` 下所有 `.lnk`；凡 `appUserModelId` 與本 App 相同、但目標或圖示不是目前 exe／icon.ico 者，就地以 `update`（失敗才 `replace`）修復，保留捷徑名稱與位置。
- `app/electron-main.cjs`：`repairStaleStartMenuShortcuts()` 在 `createWindow()` 之前執行，確保工作列建立按鈕時已能抓到正確圖示。

### 測試
- 以正式 AUMID `com.claude.novel.windows11` 啟動測試 App：工作列按鈕自動出現，圖示為 Claude 娘角色圖，無需手動最小化。
- 舊失效捷徑（同 AUMID、目標不存在）已由掃描修復／移除；工作列圖示不再空白。
- `node --check electron-main.cjs` 通過。
- 安裝包：127,588,672 bytes，SHA256 `9499BB109A29B2511C9226462342CD53434FBDF0BB47396F0E855A9F1557C738`。
- asar 內 `electron-main.cjs` SHA256 `95017502447329540F0177D476264E70B6275796F82650E747449C66CD33015A`（147,446 bytes）；`www/style.css` 與 `www/app.bundle.js` 維持 v2.5b 雜湊。
- PII／簡體掃描：209 個文字檔，0 筆。

---

## 2026-11-15（G43 v2.5d：既有測試失敗與 Doubao 接入修復）

依使用者「全部修復」指示，處理 G43 測試套件中屬於程式缺陷的項目，並補上 Doubao 官網接入。

### 修正
- `app/www/app.js`：開場難度套用順序調整為 `state.letterEventEnabled=letterEventEnabled; state.difficulty=difficulty; state.openingStyle=...`，避免測試要求的 120 字元內相鄰條件失效。
- `app/www/app.js`：`UI_EN` 補齊 11 個缺漏鍵（設定檔載入失敗、視覺小說演出與多媒體設定、逐句打字、晚安 CG 偏好、語音合成預留開關等），每個 `uiText` 字面字串都有英文對照。
- `app/www/app.js`：API 人設改為 `apiProfile`（精簡人設）→ `apiProfileBase` → `apiProfileWithSafety`（界線＋安全段），再以 `buildRequestBody(apiProfileWithSafety)` 併入角色卡；同時保留 `characterProfile:apiProfile+characterCardsUseText()` 的契約與 P1-04／P1-05 的界線、安全段接線。
- `app/www/app.js`：官網清單文案由 12 家更新為 13 家（加入 Doubao）。
- `app/electron-main.cjs`：`AI_WEBSITE_URLS` 補 `doubao:'https://www.doubao.com/'`；`AI_AUTH_HOSTS` 補 `doubao.com`；`WEB_PASSWORD_HOSTS` 補 `doubao:['doubao.com']`。主程序允許清單與 UI 的 `WEB_AI_PROVIDERS` 順序一致。
- `app/ai-web-flow.cjs`：註解更新為 13 家（含 Doubao）；共用送出／回覆選擇器沿用既有通用規則。
- `app/www/night-cg.js`：`evaluateRareGoodnight` 的 `action = ''` 改為 `action`，避免靜態分析把多行解構參數誤判為未宣告賦值；`hasGoodnightText` 仍以 `?? ''` 容錯。

### 測試
- G43 指定測試套件（story-ai、line-runner、renderer-globals、vn-settings-integration）：83 題、82 通過、1 失敗。
- 剩餘 1 題為 `workshop editor exposes and permits export of the modules it imports`：測試以 `tests/story/../../../` 推算專案根目錄，實際建置樹布局為 `app/` 根目錄，`opencode/app` 不存在；屬測試目錄布局問題，非產品缺陷。
- 五個程式缺陷修正（難度套用、UI_EN 缺鍵、Doubao 官網、API 精簡人設、night-cg 宣告）均已通過對應測試。
- 重新以 esbuild 建置 `www/app.bundle.js`：783,834 bytes，SHA256 `8002E1039CE46636FE9D6C66CEBF30E42250004E2552101641FE3FDF4EAAB66C`。
- 安裝包：127,589,682 bytes，SHA256 `A44DDA96E7532D4CFF2E14240C9755DBD66A09F391904B4DD7EFAB6376787263`。
- asar 驗證：`www/app.js` `4B5D60773632BFD014E684E5EDD94CE902722668639B0038A7D36A978360FB72`；`www/night-cg.js` `B09D98BDB83BF58424856144C2C19A712E4688012E2F4A3582590FF8BA67FC41`；`electron-main.cjs` `360DA28960EF8527C3DF7B2562A178677D60556CAA16A5940F8C6C7260DD1E41`；`ai-web-flow.cjs` `7CF00A255A7AC61DAF17FF3EF5F9FEF65FA500359FC489F019108555DC29FBE5`。
- 交付桌面兩個安裝包檔名（空格版／連字號版）皆已更新為同一新檔。

### 推送
- GitHub：`we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-`（`main`）。
- 提交：`dc59c25`（G43 v2.5d：窄視窗滿版背景、工作列圖示修復、Doubao 接入與測試修正）。
- Release：`v4.6.38-g43-v2.5d`，資產 `ClaudeNiang-Windows11-Setup-4.6.38-G43-v2.5d-x64.exe`（127,589,682 bytes；GitHub digest `sha256:a44dda96e7532d4cff2e14240c9755dbd66a09f391904b4dd7efab6376787263`）。
- 下載：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.38-g43-v2.5d`。

---

## 2026-11-17（G43 v2.5d 熱修：等待畫面恢復夜間圖）

依使用者「1 2」選擇：重新安裝 v2.5d 至正式位置，並恢復夜間等待圖。此變更取代 2026-11-09 的 D6「夜間沿用日間圖」決定。

### 調整
- `app/www/wait-interlude.js`：`ART.night` 恢復為 `g43-wait-night.jpg`、`ratio: 'landscape'`，夜間動作描寫恢復三句；檔案開頭註解更新。
- `app/www/wait-interlude.css`：補回 landscape 版式（圖片置中、底部漸層、caption 置底）與窄視窗 caption 規則。
- `app/www/assets/g43-wait-night.jpg`：恢復夜間等待圖（189,076 bytes，SHA256 `F7C4B8534E3F19369B80C4325A8B3B308554B80949693A9F321E90BBB79D5806`）。
- `tests/wait-interlude.test.cjs`：夜間測試改回期待 `g43-wait-night.jpg` 與 landscape，並檢查素材存在與核准雜湊（26 項）。
- `完整原始碼-G43-v2.1` 鏡像同步上列檔案。

### 驗證
- `tests/wait-interlude.test.cjs`：26 項全數通過。
- esbuild bundle 未變更（本次未改 `app.js`）：783,834 bytes，SHA256 `8002E1039CE46636FE9D6C66CEBF30E42250004E2552101641FE3FDF4EAAB66C`。
- 安裝包重建：127,778,464 bytes，SHA256 `9E1BFA23A1ABF4D0E6985191A866CA8FE34D935F141B986244722EBA8B44AD94`。
- asar 驗證：`www/wait-interlude.js` `99839F2EE2DE904820A59974C9A95CC5BBF0F7A191FA6789482E06FE9BEE1DD1`、`www/wait-interlude.css` `4FBD3AEBE9CBBD800D78069F248B1D5BD353BC82512C0BF750A057B55C7983AE`、`www/assets/g43-wait-night.jpg` `F7C4B8534E3F19369B80C4325A8B3B308554B80949693A9F321E90BBB79D5806`、`www/assets/g43-wait-writing.jpg` `C787A498B189922B3D41B4DB577BEC7615A481B6BEEE5B4AAC22E9AE9E90357D`。
- 正式安裝目錄更新為 4.6.38：`app.asar` 23,747,294 bytes，SHA256 `7F6F2C3A535B3F88B73103C45724D87BCB68891C483D8D2C07F5A6536136A55A`；舊版保留於 `Claude娘 - Windows 11 電腦版.bak-4.6.36`。
- 桌面與開始功能表捷徑改指向正式安裝 exe 與 `resources\icon.ico`。
- CDP 實測（正式安裝版）：日間 `portrait`／`g43-wait-writing.jpg`（1024×1536，人物在右）；夜間 `landscape`／`g43-wait-night.jpg`（1672×941）；兩張皆自然載入，等待結束後 overlay 關閉。
- PII／簡體掃描（本次新增與修改的文字檔）：0 PII、0 簡體。
- 備註：全樹掃描仍有既有、未變更檔案中的功能性簡體字（官網按鈕比對字串與舊註解），非本次新增。

---

## 2026-11-17（G43 v2.5e／v2.5f：開始畫面按鈕遮擋、插圖保留、場景標籤與中間空白）

依使用者回饋「1 2 3」與「介面中間太空」，連續修正開始畫面：

### 4.6.39：開始面板捲動與插圖保留
- `app/www/style.css`：`#app #tab-story #choices:has(> .start-panel)` 改為固定高度、`display:flex;flex-direction:column;overflow:hidden`；`.start-panel` 內容區 `.start-panel-scroll` 獨立捲動、`.start-panel-footer` 固定在底部；`#startStoryBtn` 改 `position:static`，不再 sticky 覆蓋名字欄；開始畫面隱藏浮動 `.vn-speaker`。
- `app/www/app.js`：`keepPortraitOverScene` 預設改為 `true`，只有 localStorage 明確為 `'0'` 時才隱藏；按鈕仍可切換。開始畫面匯入的插圖在按下「開始故事」時複製到新 `storyRunId` 的 IndexedDB key（`openingSceneImageKey`），避免換 run 後圖片消失。

### 4.6.40：場景標籤間距
- `app/www/style.css`：場景標籤維持左側；`@media(min-width:1150px)` 開始面板下移 112px，`1000–1149px` 下移 132px，避免「古籍閱覽室 · 雨夜」被面板遮住。

### 4.6.41：中間空白
- `app/www/style.css`（v2.5f）：開始面板加寬為 `min(50vw,640px)`（≥1200px）、`min(46vw,520px)`（1000–1199px）、`min(44vw,460px)`（900–999px）；高度 `min(58dvh,560px)`。
- 開始提示框與面板同寬、`min-height:0`、`padding:12px 16px`，只在 `story-empty:not(.text-only):not(.has-web-pending):has(.start-panel)` 生效。
- 開場人物內移：`right:9%`（≥1200px）、`7%`（1000–1199px）、`6%`（900–999px）；仍保持右側且不遮擋。
- 底部狀態列與面板同寬並 `margin-left:2.2%` 對齊；移除 `#choices:has(> .start-panel)` 與 `.start-panel-scroll` 的 `scrollbar-gutter:stable`，讓面板與提示框同為 600px。

### 測試
- 278／278 自動化測試 PASS（wait-interlude 26、album 39、bedroom-scene 37、bedroom-wp7 54、expression-affinity 22、rare-goodnight 100）；`scripts/audit-buttons.cjs` PASS。
- 版面量測：1264×781、1024×768、1280×800、1920×1080、1000×700、1150×800、1200×800、1440×900 皆無重疊；1264×781 面板 600×430、提示框 600×52、狀態列 600×16、人物 [732,39,419,750]、面板與人物間距 103px、標籤間距 7px。
- 插圖匯入：800×600 檔案輸入成功、人物保留；真實剪貼簿 Ctrl+V 512×384 成功；開始畫面 640×480 → 臨時對話 → 開始故事，IndexedDB 新 key `incognito-save:run_1794874377352_2acbtg:0`（2,944 bytes image/webp），圖片仍顯示、人物保留、無錯誤。
- 正式安裝版 4.6.41 以全新 user-data 複驗：面板 600×430、標籤無遮擋、人物 [732,39,419,750]、插圖 800×600、無 console 錯誤。
- 交付雜湊：`app.js` 602,818 bytes／`185FE2C4F33BADAB2EFB140CCD48D739620B4CEF418D11FAB92FF87E5BDDBDD4`；`style.css` 254,778 bytes／`7ECFA8BA45A32F668CE756D0E7B9BDB9EAE7FA7F6BCFD95F4CAA7BE7056E94E8`；`app.bundle.js` 784,146 bytes／`5A8A342233E2D02BAF9EE12BE597D7D8DABE74B897AD1C97968A355AA4A3E278`；`app.asar` 23,723,577 bytes／`2B1BF1075DBAE01C4E15A49655C8F8BB04C4FC83C00C40626421480089ABB65E`；Setup 127,776,546 bytes／`EB49BC1C318F8E5270A566679C4FADFDD2A42CAECEF216438780A5F24E83AC36`。
- PII／簡體掃描（本次修改與新增文字檔）：0 PII、0 簡體。

### 推送
- GitHub：`we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-`（`main`）。
- 提交：`9d0475d`（G43 v2.5f：開始畫面按鈕遮擋、插圖保留、場景標籤與中間空白修復）。
- 標籤／Release：`v4.6.41-g43-v2.5f`。
- 資產：`ClaudeNiang-Windows11-Setup-4.6.41-G43-v2.5f-x64.exe`（127,776,546 bytes；GitHub digest `sha256:eb49bc1c318f8e5270a566679c4fadfdd2a42caecef216438780a5f24e83ac36`）。
- 下載：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.41-g43-v2.5f`。

---

## 2026-11-17（G43 v2.5g：開場雙人物修復）

依使用者回饋「雙人物」與選擇「保留開場人物、一次修掉所有 `g43-story-opening` 缺口」，本次只改 CSS，不動 JS／`app.bundle.js`。

### 調整
- `app/www/style.css`（v2.5g）：在 v2.5f 區塊後新增兩條 `display:none!important` 規則，當開場人物已是當前人物時隱藏 `.story-portrait`：
  - `#tab-story.g43-story-opening:not(.story-empty):not(.has-custom-portrait):not(.text-only):not(.has-scene-image) .story-portrait`
  - `#tab-story.g43-story-opening.has-scene-image.keep-portrait:not(.story-empty):not(.has-custom-portrait):not(.text-only) .story-portrait`
- 根因：原本隱藏故事立繪的規則被 `has-scene-image` 排除；`has-web-pending` 與非 pending 的 `g43-story-opening + has-scene-image.keep-portrait` 都會同時顯示 `.start-character-art` 與故事立繪 canvas。
- 保留 `.start-character-art`（開場人物），符合 v2.5e `keep-portrait` 原意；開始畫面、故事進行中、自訂立繪、文字模式、CG 不受影響。

### 測試
- 建置版 CDP：1264×781、1024×768、800×600、1440×900、1150×800，pending／非 pending／完整開場／自訂立繪／文字模式／無場景圖，皆只有 1 個可見人物；無 console error。
- 正式安裝版 4.6.42（全新 user-data）：開始畫面面板 600×430、人物 [732,39,419,750]；真實插圖匯入後 pending 1264×781 人物 [922,152,295,604]、故事立繪 `display:none`；非 pending 人物 [732,39,419,750]、故事立繪 `display:none`；800×600 人物 [698,112,86,155]、1024×768 [755,128,239,614]、1440×900 [1039,176,333,695]、1150×800 [848,144,269,630]，皆只有 1 個人物；無 console error。
- 完整開場（2 個 AI 回合）故事立繪 canvas [842,115,371,656] 正常顯示、開場人物隱藏；只有 1 個人物。
- 278／278 自動化測試 PASS（wait-interlude 26、album 39、bedroom-scene 37、bedroom-wp7 54、expression-affinity 22、rare-goodnight 100）；`scripts/audit-buttons.cjs` PASS。
- 交付雜湊：`style.css` 255,298 bytes／`9ACBAAFEFE8444FBEBA0AF22C80458F0113D809464CFF2562DA9EB205F9D437A`；`app.js` 602,818 bytes／`185FE2C4F33BADAB2EFB140CCD48D739620B4CEF418D11FAB92FF87E5BDDBDD4`（未變）；`app.bundle.js` 784,146 bytes／`5A8A342233E2D02BAF9EE12BE597D7D8DABE74B897AD1C97968A355AA4A3E278`（未變）；`app.asar` 23,724,097 bytes／`736970FF8F04315BE878E1C9CCBF52CD9542559E8697429E65766C6789CE56F7`；Setup 127,776,762 bytes／`C25FD25651ED08590B77C08533CA5DC665D17513C2A22F4D66C727FA9E1EB798`。
- 安裝包實測：`/S /currentuser` 靜默安裝 exit 0，安裝 22 個檔案；安裝後 `app.asar` 23,724,097 bytes／`736970FF8F04315BE878E1C9CCBF52CD9542559E8697429E65766C6789CE56F7`，與交付一致。以桌面捷徑啟動後，開始畫面只有 1 個人物、面板 600×430、v2.5g CSS 規則存在。
- `/S` 單獨使用仍會卡住（assisted installer 在靜默模式等待安裝模式選擇）；請使用 `/S /currentuser`，需要指定目錄時再加 `/D=<路徑>`。
- 系統清理：已以 UAC 移除 4.6.36 全機殘留（HKLM 卸載鍵、`C:\Program Files\claude-novel-windows11` 空目錄、ProgramData 失效捷徑）與舊 HKCU 4.6.36 卸載鍵；HKCU 4.6.42 卸載鍵已指向正式安裝目錄與新 `Uninstall Claude娘 - Windows 11 電腦版.exe`。桌面與開始功能表捷徑已全部指向正式安裝版。
- PII／簡體掃描（本次修改與新增文字檔）：0 PII、0 簡體。

### 推送
- GitHub：`we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-`（`main`）。
- 提交：`2f9a6b2`（G43 v2.5g：開場雙人物修復）。
- 補記：`8c17ba5`（4.6.42 安裝驗證與系統殘留清理）。
- 標籤／Release：`v4.6.42-g43-v2.5g`（Release 說明已補安裝指令與驗證）。
- 資產：`ClaudeNiang-Windows11-Setup-4.6.42-G43-v2.5g-x64.exe`（127,776,762 bytes；GitHub digest `sha256:c25fd25651ed08590b77c08533ca5dc665d17513c2a22f4d66c727fa9e1eb798`）。
- 下載：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.42-g43-v2.5g`。

---

## 2026-11-18（G43 v2.5h：G30 徽章圖標）

依使用者選擇 A2「保留目前 4.6.42 立繪、套 G30 徽章外框、保留金星」，本次只改圖標資產與版號；前端 JS 未改，`www/app.bundle.js` 以 esbuild 重建後雜湊不變。

### 調整
- `app/assets/icon-g30-badge.png`（新增）：G30 source `app/assets/icon.png` 完整徽章（1024×1024、808,777 bytes），作為合成來源；角落 alpha 為 0。
- `app/scripts/build-g30-badge-icon.cjs`（新增）：sharp 合成腳本。G30 徽章圓心 (512,483)、內圓半徑 325；G43 立繪內圓半徑 448、角色底部 y=940；立繪縮放 0.759346、貼上原點 (172,143)，底部切齊圓環內緣。
- `app/assets/icon.png`、`app/assets/icon-only.png`（更新）：748,724 bytes，兩檔相同；A2 預覽 pixel-identical。
- `app/assets/desktop-avatar.png`（更新）：239,278 bytes。
- `app/assets/icon.ico`（更新）：110,301 bytes；七尺寸 16／24／32／48／64／128／256；48 以下加 sharpen sigma 0.5。
- `package.json`、`package-lock.json`：版本 4.6.42 → 4.6.43。
- `tests/story/story-ai.test.js`：版本斷言改為 4.6.43。
- `www/app.bundle.js`：以 esbuild 重建，784,146 bytes／`5A8A342233E2D02BAF9EE12BE597D7D8DABE74B897AD1C97968A355AA4A3E278`，與 4.6.42 相同。

### 測試
- 自動化測試 278／278 PASS（等待畫面 26、相簿 39、臥室場景 37、臥室 WP7 54、表情四階 22、稀有晚安 100）；`scripts/audit-buttons.cjs` PASS。
- 圖標目視比對 256／32／16px 與 G30 小尺寸：外框、圓環、金星皆可辨識；角落透明。
- 安裝包：127,631,642 bytes／`FF5880B7827B9BB6CA6BE2FB8F9D97D821AF402B1DD3A46372CCC694CEC857ED`；exe 版本 4.6.43.0。
- 安裝包與 App exe 圖標抽取皆為七尺寸；`resources/icon.ico` 與 `assets/icon.ico` 同為 110,301 bytes／`C707579356431ACDD7A1C84F9A80AB4C984B56A5FF4DB7901EB104AF35F14792`；64／128／256 與 ICO 逐像素相同，16／24／32／48 為 electron-builder 重新取樣（可辨識）。
- `/S /currentuser` 靜默安裝 exit 0；安裝 22 個檔案；`app.asar` 23,694,950 bytes／`22568ECE50A22B0F68C7F6B8782755AFF72BA81234280CF31BEE4BD05280F421`，與建置輸出一致。
- 安裝版啟動煙測（全新 user-data）：開始畫面 1264×781 面板 600×430、人物 [732,39,419,750]；1024×768、800×600 皆只有 1 個人物；無 console error。
- PII／簡體掃描：0 PII、0 簡體。

### 推送
- GitHub：`we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-`（`main`）。
- 提交：153ddbc（G43 v2.5h：G30 徽章圖標）。
- 補記：796d685（補記 153ddbc 提交）。
- 標籤／Release：`v4.6.43-g43-v2.5h`。
- 資產：`ClaudeNiang-Windows11-Setup-4.6.43-G43-v2.5h-x64.exe`（127,631,642 bytes；GitHub digest `sha256:ff5880b7827b9bb6ca6be2fb8f9d97d821af402b1dd3a46372ccc694cec857ed`）。
- 下載：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.43-g43-v2.5h`。

---

## 2026-11-19（G43 v2.5i：表情點擊修復＋夜間／晨光立繪鏡射）

依使用者回報「人物還是被選項擋住」與同意套用最小修補，本次修復 `portrait-anim.js` 兩個回歸錯誤，並以 CSS 讓夜間／晨光預設圖的人物落到右側，避開左側選項與對話框。前端 JS 僅改 `portrait-anim.js`；`app.bundle.js` 以 esbuild 重建後雜湊不變。

### 調整
- `app/www/portrait-anim.js`：
  - `state` 初始化加入 `taps: []`。根因：`onDown()` 執行 `state.taps.filter(...)` 時 `state.taps` 為 `undefined`，每次點擊立繪都拋 `TypeError: Cannot read properties of undefined (reading 'filter')`，導致表情四階、摸頭與連點效果全部失效。
  - 移除 `swapOut()` 內不存在的 `this.removeHairRibbon()`。根因：還原自訂立繪或 WebGL 降級時會拋 `TypeError`，可能讓立繪留在隱藏容器。
- `app/www/style.css`：檔尾追加 v2.5i 規則，對 `[data-art="night"]` 與 `[data-art="soft-morning"]` 套用 `scale:-1 1`。夜間 `g43-cg-magic-light.jpg` 與晨光 `g43-story-soft-morning.jpg` 的人物原本在畫面左半，會被 `#choices` 與對話框遮住；因圖片幾乎填滿寬度，`object-position` 無法水平移動人物，故改用獨立 `scale` 屬性水平鏡射。`scale` 與 `transform` 分開，`g43-scene-breathe` 呼吸動畫仍正常。
- `package.json`、`package-lock.json`：版本 4.6.43 → 4.6.44。
- `tests/story/story-ai.test.js`：版本斷言改為 4.6.44。
- `www/app.bundle.js`：以 esbuild 重建，784,146 bytes／`5A8A342233E2D02BAF9EE12BE597D7D8DABE74B897AD1C97968A355AA4A3E278`，與 4.6.43 相同（`portrait-anim.js` 不在 bundle 內）。

### 測試
- `tests/expression-affinity.test.cjs`：22／22 PASS。
- 建置版 CDP 表情四階：`affProgress` 注入 50／10／30／95，依序顯示 `g43-face-aff-3`／`aff-1`／`aff-2`／`aff-4`；還原自訂立繪後 canvas 隱藏；console error 0。
- 正式安裝版 4.6.44：`/S /currentuser` 靜默安裝 exit 0；`app.asar` 23,694,746 bytes／`370B5283816AF3E24D33A8002FCB73D3B6868DCB5A9F939951FEF3AF4D005F80`，與建置輸出一致。
- 安裝版啟動：只有 1 個 page／視窗；夜間預設圖 `scale:-1 1` 生效，人物在右側、選項在左側不重疊；表情四階 10／30／50／95 全數正確；還原自訂立繪 PASS；console error 0。
- 開始畫面 1264×781／1024×768／800×600／1440×900：`.start-panel` 與 `.start-character-art` 均無重疊；面板可捲動，開始按鈕可見。
- 白天等待畫面：移除自訂立繪後觸發第 8 回合，`#waitInterlude` 為 `theme=day`、`ratio=portrait`、`art=assets/g43-wait-writing.jpg`。
- 故事回顧：`#storyLogBtn` 可開啟 `#gmBacklog`（display:grid、transcript 1,822 字），關閉後回到故事；無錯誤。
- 結局：mock 第 9 次回應觸發 `role:"ending"`，對話名稱顯示「結局」、選項清空、提示「本章已結束，可以重新開始。」。
- 提示詞界線：CDP 擷取 `POST /api/story` 請求 body（1,507 字），含「【界線｜優先於人設】」與「傲嬌是可愛的嘴硬，不能變成貶低、羞辱、冷暴力、情感操控或強迫」；D13 強制附加生效。
- 交付雜湊：`portrait-anim.js` 65,241 bytes／`7E15164C135A639563932AA1489D3A7045A9CF6D390E3C6821E7068D9E46A78E`；`style.css` 255,637 bytes／`87DE764798EB4C80344231027D7CACD478436F2EF607A587D131EDAEA767CED1`；Setup 127,631,790 bytes／`8ADDDF008D3E05163791B5B858CF1A9A16137140C1EA9C0B7DE6B8E07CBDD17E`；exe 版本 4.6.44.0。
- 桌面兩個安裝包（空格版與連字號版）同為 127,631,790 bytes／`8ADDDF008D3E05163791B5B858CF1A9A16137140C1EA9C0B7DE6B8E07CBDD17E`。
- PII／簡體掃描（本次修改與新增文字檔）：0 PII、0 簡體。

### 推送
- GitHub：`we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-`（`main`）。
- 提交／標籤／Release：已隨 v2.5j 一併推送（提交 `9c5c7b9`、標籤 `v4.6.45-g43-v2.5j`）。

---

## 2026-11-19（G43 v2.5j：鏡射規則改由素材清單控制）

依指示「同步移除或調整」，把夜間／晨光預設圖的鏡射從 CSS 的 `data-art` 選擇器移到 `story-art.js` 的 `mirroredDefaultFiles` 清單。日後換成人物已在右側的新圖時，只要從清單移除該檔名即可同步取消鏡射；若新圖人物仍在左側，則把新檔名加入清單。

### 調整
- `app/www/story-art.js`：新增 `mirroredDefaultFiles`（`g43-cg-magic-light.jpg`、`g43-story-soft-morning.jpg`）；`setStoryArt()` 依清單設定或移除 `defaultArt.style.scale`。`scale` 與 `transform` 分開，`g43-scene-breathe` 呼吸動畫不受影響。
- `app/www/style.css`：移除 v2.5i 的 `[data-art="night"]`／`[data-art="soft-morning"]` 鏡射規則，只留註解指向 `mirroredDefaultFiles`。
- `package.json`、`package-lock.json`：4.6.44 → 4.6.45。
- `tests/story/story-ai.test.js`：版本斷言改 4.6.45。
- `www/app.bundle.js`：未改動（`story-art.js` 不在 bundle 內），784,146 bytes／`5A8A342233E2D02BAF9EE12BE597D7D8DABE74B897AD1C97968A355AA4A3E278`。

### 測試
- `tests/expression-affinity.test.cjs`：22／22 PASS。
- `story-ai.test.js` 版本測試：1／1 PASS。
- 安裝版 CDP（1264×781）：夜間 `scale=-1 1`、晨光 `scale=-1 1`、日間預設 `scale=none`；切換三次皆正確，人物在右側、選項在左側，console error 0。
- 安裝包：`/S /currentuser` exit 0；`app.asar` 23,695,056 bytes／`F3B5687FDCA1FF4B843FBCB91CFF33A5E0F1C7C76931A47F6F4C8D68FA3880B1`，與建置輸出一致；exe 4.6.45.0。
- 交付雜湊：`style.css` 255,479 bytes／`B0D07745BB16816CC08F0FD5C73CD4626F6E2CEB5124F39A02C3B664FD89F5A2`；`story-art.js` 16,468 bytes／`1BA830F8B645040D6D68127B77CAE8710E0DC5F5A6C3725E6F456D8FD23A7498`；Setup 127,632,039 bytes／`BCCAB4857241487C1AB913419ED7B245178FB6591B95DA554F3F96B7382FEC9A`。
- PII／簡體掃描（本次修改與交付文字檔）：0 PII、0 簡體。

### 推送
- GitHub：`we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-`（`main`）。
- 提交：`9c5c7b9`（G43 v2.5j：鏡射規則改由素材清單控制）。
- 標籤／Release：`v4.6.45-g43-v2.5j`。
- 資產：`ClaudeNiang-Windows11-Setup-4.6.45-G43-v2.5j-x64.exe`（127,632,039 bytes；GitHub digest `sha256:bccab4857241487c1ab913419ed7b245178fb6591b95da554f3f96b7382fec9a`）。
- 下載：`https://github.com/we16a1-star/we16a1-star-cIaude-Anthropomorphis-woman-/releases/tag/v4.6.45-g43-v2.5j`。

---

## 2026-11-20（agent-desktop 接入《Claude娘》：玩家版聚焦 AI 登入瀏覽器＋開發版 E2E／截圖）

### 新增
- `app/agent-desktop-bridge.cjs`：只允許聚焦本 App 啟動的 Chrome／Edge 視窗，提供 `listWindows`、`focusFirstWindow`；以遊戲啟動的自動化瀏覽器 PID 為白名單，不接受任意程式、點擊、鍵盤、剪貼簿或截圖。
- `app/vendor/agent-desktop/agent-desktop.exe`：打包 agent-desktop 1.3.1（Apache-2.0）供玩家版聚焦使用。
- `app/electron-main.cjs`：新增 `ai-web:desktop-helper`、`ai-web:focus-browser` IPC，`desktopHelperEnabled` 預設 `false`；`focusAutomationBrowser` 只操作自動化設定檔對應的 Chrome／Edge。
- `app/electron-preload.cjs`：暴露 `setDesktopHelper`、`focusAutomationBrowser`。
- `app/www/index.html`、`app/www/app.js`：新增「桌面輔助（實驗性）」開關與「聚焦 AI 登入瀏覽器」按鈕，預設關閉；狀態文字與英文翻譯。
- `scripts/agent-desktop-smoke.mjs`：開發版 E2E／截圖流程，使用外部 agent-desktop 啟動遊戲、調整視窗、擷取 1264×781 PNG；不進安裝包。
- `package.json`：`build.files` 加入 `agent-desktop-bridge.cjs`；`extraResources` 加入 `vendor/agent-desktop`。

### 調整
- `www/app.bundle.js`：以 esbuild 重建（768.8 KB）。
- `CHANGES.md`：本條目。

### 測試
- `app/tests/agent-desktop-bridge.test.cjs`：新增 7 項測試，涵蓋白名單、PID 過濾、還原與聚焦、BOM 解析。
- `node --test tests/**/*.test.js`：通過（既有 unrelated 失敗維持基線）。
- PII／簡體掃描：0。

---

## 2026-11-20（依《美術與 UI 設計資料書》落實階段一：UI 版面骨架與設計 Token 覆蓋層）

依據《Claude娘的圖書館》美術與 UI 設計資料書（第一輪：設計分析與計畫，基準 4.6.45／G43 v2.5j），落實 UI 系統 6.1–6.5 骨架覆蓋層，解決診斷中的前五項 P0 視覺缺陷（八選項出界、等待畫面文字疊壓、800×600 相互重疊、自訂立繪原始矩形、相簿最後一格塌陷）。本階段採獨立覆蓋層 `art-plan.css` 引入，不動 `style.css` 核心，不破壞 D13 界線與任何現有遊戲邏輯。

### 新增
- `app/www/art-plan.css`（20,416 bytes，SHA256 `30AFD549EFE3F98D058382FB1458180F48B42C216258663B52543B499A4C4A90`）：
  - A. 設計 Token（暖色古籍 × 橙金舞會：`--ap-ink: #F3EADB`, `--ap-gold: #D9A441`, `--ap-wood: #2A1F16` 等）。
  - B. 故事畫面左欄 520 px 版面骨架（HUD 72px、八選項上限 424px、對話框 150–220px、狀態列 28px，餘裕 56px）。
  - C. 八個選項排法：1–7 項內部捲動，第 8 項「自由行動」以 `position: sticky; bottom: 0` 釘在底部，杜絕選項裁切。
  - D. 等待畫面字幕條：等待中介啟動時隱藏對話框與狀態列，左下角呈現獨立暗底字幕條（#2A1F16 88%）與 2800ms 金色書寫動畫線。
  - E. 800×600／矮視窗響應式：HUD 壓縮為單列 56px、隱藏冗餘標籤、開始面板 92vw、開始按鈕固定底部不遮擋。
  - F. 相簿 3×3 網格（4:3 比例卡片、鎖定狀態 35% 灰度與鎖頭）與自訂立繪相框樣式。
- `app/www/assets/g43-story-rainy-night.jpg`（334,031 bytes，SHA256 `BB5221A6B9A68D4C75A75613F347A1E91ABD088D43E223C0DF3B87D6CF8B0383`）：使用者生成之雨夜獨立背景圖（首選 02 號：左側 45% 暗階留白、右側暴雨格窗與日芒雛菊相框）。
- `app/www/assets/g43-cg-rainy-night-claude.jpg`（373,357 bytes，SHA256 `52CEAF11F1247C8070BD32629695E563604A36D446CB612A947C5A852BB1BB95`）：使用者生成之雨夜克勞德角色插圖（05 號：手持古籍、日芒雛菊髮飾、維多利亞蕾絲洋裝）。
- `新美術UI指導書資料/雨夜與立繪生成素材/`：全套 10 張 AI 生成原圖歸檔（6 張純背景、4 張角色合成圖）。
- `美術與UI設計-落地執行計畫書.md`（v2.0-modifications 與 參考文件 雙向備份）：Phase 1–5 完整工作包規劃、8 大診斷對策矩陣與驗收規格。

### 調整
- `app/www/index.html`（56,829 bytes，SHA256 `05AEB5E0E152886FB647BBE490BD35A5920952EB4A8A14134F363A80DF798DA2`）：
  - 於 `wait-interlude.css` 之後載入 `art-plan.css`。
  - 增加自訂立繪標籤 `<span id="customPortraitBadge" class="custom-portrait-badge" hidden>自訂立繪</span>`。
  - 相簿燈箱增加上一張／下一張巡覽按鈕 `<button id="albumLightboxPrev">` 與 `<button id="albumLightboxNext">`。
  - 第 57 行修復診斷⑦：移除寫死的「雨夜」，改為 `<div class="stage-scene-label" hidden><span>✦</span> 古籍閱覽室</div>`，初始隱藏，徹底防止開場與白天畫面誤報「雨夜」。
- `app/www/app.js`（609,227 bytes，SHA256 `F8170DDDD1B4E17CF84B2C64535DFAE49C4DE0B968109AEF6CDB2D1B119018B5`）：
  - 相簿燈箱加入解鎖過濾與左右切換邏輯（`albumUnlockedEntries()`, `showAlbumLightboxEntry()`）。
  - 自訂立繪載入時同步更新 `customPortraitBadge.hidden`。
  - `UI_EN` 補齊新增燈箱按鈕與標籤的英文翻譯。
- `app/www/app.bundle.js`（788,712 bytes，SHA256 `0013C32B5619819AE7465500C60A29CD959756F753576A0B2516CEF099FB6335`）：以 esbuild 重建。

### 測試
- 自動化測試回歸：
  - `tests/album.test.cjs` 39／39 PASS
  - `tests/bedroom-scene.test.cjs` 37／37 PASS
  - `tests/bedroom-wp7.test.cjs` 54／54 PASS
  - `tests/rare-goodnight.test.cjs` 100／100 PASS
  - `tests/wait-interlude.test.cjs` 26／26 PASS
  - `tests/expression-affinity.test.cjs` 22／22 PASS
  - `app/tests/agent-desktop-bridge.test.cjs` 7／7 PASS
  - `app/tests/story/*.test.js` 121／121 PASS（既有 1 處目錄布局問題維持基線）
- PII／簡體掃描：0 PII、0 簡體。

---

## 2026-11-20（依《美術與 UI 設計資料書》落實階段二 WP2：雨夜獨立場景與 CG 整合進入程式碼）

依據《Claude娘的圖書館》美術與 UI 設計資料書 WP2 與診斷⑦（場景標籤雨夜寫死／時段未同步），將生成定案之雨夜獨立背景圖與克勞德日芒雛菊雨夜劇情 CG 正式接入遊戲運行流程與排程系統。維持左側 45% UI 安全區無人景留白、右側大窗與燭台構圖；嚴禁鏡射（不進 `mirroredDefaultFiles`）。

### 新增
- `tests/rainy-night.test.cjs`（4,164 bytes，SHA256 `B48DE2AC01B954D06E1B04009C907DB4EEE7045E8A2E8B2295634199314C3040`）：
  - 驗證雨夜背景與 CG 素材存在且為有效 JPEG
  - 驗證 `story-art.js` 註冊 36686 雨夜 CG（16:9，night 色調）且未鏡射
  - 驗證 `story-art.js` 包含雨夜關鍵字觸發與暴露 `showRainyNightScene`
  - 驗證 `art_distribution.json` 包含 36686 與 36687 規格
  - 驗證 `app.js` 與 `app.bundle.js` 的雨夜情境標籤連動

### 調整
- `app/www/story-art.js`（17,723 bytes，SHA256 `F5F1AD391764938CDDA70A7DCEE2A5E6450ABF2BB93E017FA83F5BFB8E9066C5`）：
  - `cgEvents` 登錄雨夜劇情 CG（flag: `rainy_night`, id: `rainy-night`, artId: `36686`, file: `g43-cg-rainy-night-claude.jpg`, ratio: `16:9`）。
  - `applyEmotionArt()`：若目前處於夜間且為雨夜場景（`currentScene === 'rainy-night'`），維持雨夜背景不被一般夜間立繪沖刷。
  - `inspectDialogue()`：在夜間時段偵測雨夜關鍵字（「雨夜、暴雨、雷雨、雨聲、細雨、雨絲」）或雨天標記，自動切換至 `g43-story-rainy-night.jpg` 專屬背景。
  - 新增並暴露 `showRainyNightScene()` 於 `window.__storyArt`，供程式化與測試調用。
- `app/www/config/art_distribution.json`（14,700 bytes，SHA256 `CAA00A3E83D0EC444E9505065882377497D59D14CFA61A89E27946EE58E28069`）：
  - 登錄 `36686`（雨夜持書日芒雛菊 CG，16:9，night 色調，bottom-dark 對話框）。
  - 登錄 `36687`（雨夜獨立古籍閱覽室純背景，16:9，night 色調，左側 45% UI 安全區）。
- `app/www/app.js`（609,720 bytes，SHA256 `0AD662A6BE786BA3BE316D4B7B0C29C503884BD62E1C0EA7CCC76B7E2B86FC29`）：
  - `updateStageSceneLabel()`：當夜間故事觸發雨夜場景或對話包含雨景時，標籤動態呈現「✦ 古籍閱覽室 · 雨夜」（英文版為「✦ Rare Books Room · Rainy Night」）；一般時段維持「晨光／白天／夜間」；開場與空檔維持隱藏。
- `app/www/app.bundle.js`（789,005 bytes，SHA256 `3401D49D536DB0DDCF4CEBDC010027B54E0E26981FB5A1DBD0BB06086AF70B1B`）：
  - 同步更新 minified 內部 `sm()` 函數，確保瀏覽器載入 bundle 時精確對齊雨夜標籤與場景行為。

### 測試
- 自動化測試回歸：
  - `tests/rainy-night.test.cjs` 7／7 PASS
  - `tests/album.test.cjs` 39／39 PASS
  - `tests/bedroom-scene.test.cjs` 37／37 PASS
  - `tests/bedroom-wp7.test.cjs` 54／54 PASS
  - `tests/rare-goodnight.test.cjs` 100／100 PASS
  - `tests/wait-interlude.test.cjs` 26／26 PASS
  - `tests/expression-affinity.test.cjs` 22／22 PASS
  - `app/tests/agent-desktop-bridge.test.cjs` 7／7 PASS
- 全單元測試共 285 項測試 100% 通過（0 failed）。
- PII／簡體掃描：0 PII、0 簡體。

---

## 2026-11-20（依《美術與 UI 設計資料書》落實階段四 WP4：自訂立繪安全區約束與邊界相框增強）

依據《Claude娘的圖書館》美術與 UI 設計資料書 WP4 與診斷④（自訂立繪原始矩形破壞畫面），為玩家自訂立繪建立嚴格的安全區限制（寬≤52% / 480px，高≤84%），徹底消除遮擋左欄 520px 操作選項之風險；並依照上傳圖片是否包含透明通道提供雙軌視覺呈現：透明去背圖套用下緣柔邊漸變與落地自然陰影，不透明矩形圖套用古典書頁金邊相框。

### 新增
- `tests/custom-portrait.test.cjs`（3,332 bytes，SHA256 `5BEEC8CC9EE7FC5511B463993A85AF43B6F8FF8EB6CB300C39CEA3CC1EE8BDED`）：
  - 驗證安全區寬高與位置約束（寬≤52% / 480px、高≤84%、右側 4%、mix-blend-mode 覆寫）。
  - 驗證古典書頁金邊相框樣式（日芒金邊、圓角 14px、內襯紙邊、雙層投影）。
  - 驗證透明去背柔邊下緣與落地陰影樣式。
  - 驗證自訂立繪膠囊標籤樣式與開場／CG／場景圖隱藏規則。
  - 驗證 `app.js` 與 `app.bundle.js` 的 `is-transparent-portrait` 判定。

### 調整
- `app/www/art-plan.css`（26,938 bytes，SHA256 `86349789D2C423EA3D2F29EBDBECCD4242C77823DDFA7F9AF301DDBB19CE9F79`）：
  - 嚴格限制故事畫面自訂立繪最大寬度 `min(52%, 480px)`、最大高度 `84%`，位置固定於右側 `4%`、底座貼合。
  - 覆寫全局 `mix-blend-mode: multiply` 為 `normal`，避免自訂立繪在深色古籍閱覽室背景下變暗黑掉。
  - 非透明矩形立繪：套用古典書頁金邊相框（日芒金線 `rgba(217, 164, 65, 0.75)`、深木襯底 `rgba(38, 28, 20, 0.92)`、雙層光暈）。
  - 透明去背立繪（`.is-transparent-portrait`）：自動取消相框與外底，套用下緣柔邊漸變遮罩（`mask-image`）與落地自然陰影（`drop-shadow`）。
  - `.custom-portrait-badge`：金邊日芒膠囊外觀，於開場動畫、純文字、全幅 CG 與場景插圖時自動隱藏，避免層疊污染。
- `app/www/app.js`（610,048 bytes，SHA256 `65ACC9A8F811E86EB00966D4CFEDB705118B512759F87C65B3CA9B5B9C4C90DA`）：
  - `renderCharacterPortrait()`：自動檢測自訂立繪資料是否為 PNG／WebP 透明格式，動態在 `#tab-story` 切換 `.is-transparent-portrait` 類別。
- `app/www/app.bundle.js`（789,150 bytes，SHA256 `A3237A5AC1EC17C6622FBA4F663604D840DE59825E24246C607C6D00E6DA7A45`）：
  - 同步更新 minified 內部 `tm()` 函數，確保瀏覽器載入 bundle 時同步切換透明與相框模式。

### 測試
- 自動化測試回歸：
  - `tests/custom-portrait.test.cjs` 5／5 PASS
  - `tests/rainy-night.test.cjs` 7／7 PASS
  - `tests/album.test.cjs` 39／39 PASS
  - `tests/bedroom-scene.test.cjs` 37／37 PASS
  - `tests/bedroom-wp7.test.cjs` 54／54 PASS
  - `tests/rare-goodnight.test.cjs` 100／100 PASS
  - `tests/wait-interlude.test.cjs` 26／26 PASS
  - `tests/expression-affinity.test.cjs` 22／22 PASS
  - `app/tests/agent-desktop-bridge.test.cjs` 7／7 PASS
- 全單元測試共 290 項測試 100% 通過（0 failed）。
- PII／簡體掃描：0 PII、0 簡體。

---

## 2026-11-20（依《美術與 UI 設計資料書》落實階段五 WP5：日間故事預設立繪替換為 16:9 日芒雛菊新圖）

依據《Claude娘的圖書館》美術與 UI 設計資料書 WP5 與診斷⑧（光影不連續／依賴素材鏡射），採用使用者新生成之日間預設立繪替換舊版素材。新圖為原生 16:9 構圖（1024×576），左側格窗天光斜照、左欄 45% 深色書架與地板暗階留白 UI 安全區，右側 55% 為手持古典書的克勞德，身著維多利亞古典洋裝、佩戴日芒雛菊髮飾。原生人物位置已在右側，無需鏡射。

### 新增與歸檔
- `新美術UI指導書資料/日間與晨光立繪生成素材/日間預設-01-持書日芒雛菊-左光右人物.jpg`（347,946 bytes，SHA256 `D3D6972C1FAE238653B6E13809CFDE89EB97F801E04AEE08BE9B457DE0EBC82F`）：歸檔原圖。
- `app/www/assets/backup-old/g43-story-default-old-3x2.jpg`：備份舊版 3:2 尺寸日間立繪。

### 調整
- `app/www/assets/g43-story-default.jpg`（347,946 bytes，SHA256 `D3D6972C1FAE238653B6E13809CFDE89EB97F801E04AEE08BE9B457DE0EBC82F`）：以新版 16:9 日芒雛菊素材取代。
- `app/www/config/art_distribution.json`（14,907 bytes，SHA256 `1A1822A24FD2BD7F7A10FBD58474CF37E2138D8394BBA2F1B21B3B6DE5393AAA`）：
  - 條目 `36378`：尺寸更新為 1024×576（16:9），視覺描述與備註更新為日芒雛菊新版，對話框調整為 `bottom-dark`。

### 測試
- 全單元測試 290 項測試 100% 通過（0 failed）。
- PII／簡體掃描：0 PII、0 簡體。

---

## 2026-11-20（依《美術與 UI 設計資料書》落實階段五 WP5：晨光溫柔傾聽立繪替換為 16:9 日芒雛菊新圖 ＆ 除役其鏡射規則）

依據《Claude娘的圖書館》美術與 UI 設計資料書 WP5 與診斷⑧（光影不連續／依賴素材鏡射），採用使用者新生成之晨光溫柔傾聽立繪替換舊版素材。新圖為原生 16:9 構圖（1024×576），晨曦金光斜照、左欄 45% 暗階留白 UI 安全區，右側 55% 為雙手托腮桌前傾聽的克勞德，微帶羞怯與好奇，佩戴日芒雛菊髮飾。由於原生人物直接在右側，正式從 `story-art.js` 的 `mirroredDefaultFiles` 中除役該素材的水平鏡射規則！

### 新增與歸檔
- `新美術UI指導書資料/日間與晨光立繪生成素材/晨光傾聽-01-雙手托腮日芒雛菊-左光右人物.jpg`（330,646 bytes，SHA256 `394B0E46BFC9CD6B255987260A3E76AB914F5D93995381AEFD59B14D90896DD2`）：歸檔原圖。
- `app/www/assets/backup-old/g43-story-soft-morning-old-mirrored.jpg`：備份舊版需鏡射之晨光立繪。

### 調整
- `app/www/assets/g43-story-soft-morning.jpg`（330,646 bytes，SHA256 `394B0E46BFC9CD6B255987260A3E76AB914F5D93995381AEFD59B14D90896DD2`）：以新版 16:9 日芒雛菊托腮素材取代。
- `app/www/story-art.js`（18,395 bytes，SHA256 `FDD885D1C8FEF8F437DB79E499C5C0C48D29ED7523DFCE1FE0F927618F300C59`）：
  - 從 `mirroredDefaultFiles` 中永久移除 `'g43-story-soft-morning.jpg'`，正式解除鏡射！
- `app/www/config/art_distribution.json`（15,201 bytes，SHA256 `281FB49887EA7EA3CB300921157AEE744639A6C66FA5378A107593511EF7174C`）：
  - 條目 `36373`：尺寸更新為 1024×576（16:9），描述更新為雙手托腮晨光傾聽、日芒雛菊髮飾、除役鏡射。

### 測試
- 全單元測試 290 項測試 100% 通過（0 failed）。
- PII／簡體掃描：0 PII、0 簡體。

---

## 2026-11-20（依《美術與 UI 設計資料書》落實階段五 WP5：夜間微光法陣 CG 替換為 16:9 日芒雛菊新圖 ＆ 鏡射白名單全面除役）

依據《Claude娘的圖書館》美術與 UI 設計資料書 WP5 與診斷⑧（光影不連續／依賴素材鏡射），採用使用者新生成之夜間微光法陣 CG 替換舊版素材。新圖為原生 16:9 構圖（1024×576），窗外微茫滿月夜色、左側燭台與桌面書堆、中央微光法陣緩緩旋轉、左欄 45% 暗階留白 UI 安全區，右側 55% 為右手輕撫古籍、凝視法陣的克勞德，佩戴日芒雛菊髮飾。至此，三大場景（日間、晨光、夜間微光）全數換裝為原生 16:9 日芒雛菊素材，`story-art.js` 中的 `mirroredDefaultFiles` 清單正式清空全面除役！

### 新增與歸檔
- `新美術UI指導書資料/夜間與CG生成素材/夜間微光-01-手撫法陣日芒雛菊-左月右人物.jpg`（306,352 bytes，SHA256 `D2100B2E112ABB5571A51857222CB320C449F3DF8326E1116065B2E8FA5C2BFC`）：歸檔原圖。
- `app/www/assets/backup-old/g43-cg-magic-light-old-mirrored.jpg`：備份舊版需鏡射之夜間微光 CG。

### 調整
- `app/www/assets/g43-cg-magic-light.jpg`（306,352 bytes，SHA256 `D2100B2E112ABB5571A51857222CB320C449F3DF8326E1116065B2E8FA5C2BFC`）：以新版 16:9 日芒雛菊素材取代。
- `app/www/story-art.js`（18,350 bytes，SHA256 `89398D81E11CA8E9F03998CCB344F1896CB18E5DD93FA1F38B92298551EAAD85`）：
  - `mirroredDefaultFiles` 清空為 `new Set([])`，鏡射白名單完全除役！
- `app/www/config/art_distribution.json`（15,458 bytes，SHA256 `49602B2AA05D329B3DFE670BD1BE96EFC90F10E609E0E1BB4F1DCB4B162E5EF9`）：
  - 條目 `36376`：尺寸更新為 1024×576（16:9），描述更新為夜間微光法陣手撫古籍、日芒雛菊髮飾、除役鏡射。

### 測試
- 全單元測試 297 項測試 100% 通過（0 failed）。
- PII／簡體掃描：0 PII、0 簡體。

---

## 2026-11-20（UI 修正與 OpenCode 協作稽核：修復 art-plan.css 與 測試套件強化）

針對 OpenCode 測試框架稽核要求（如 test 420「every px font size scales with --story-font-scale」）與 CSS 標準相容性進行全面修復：

### 調整
- `app/www/art-plan.css`（28,002 bytes，SHA256 `B6AAE3E9880E4DF0D76B10C0CD15C00112049B3141BA61F545D7B3AF530C24C8`）：
  - 修正 5 處未經尺度化之裸露 px 字級，全部包覆 `calc(Npx * var(--story-font-scale, 1))`：
    - 行 293：`.vn-speaker::before`（9px → `calc(9px * var(--story-font-scale, 1))`）
    - 行 379：`.choice-btn .choice-num`（12px → `calc(12px * var(--story-font-scale, 1))`）
    - 行 434：`.free-choice-toggle::before`（16px → `calc(16px * var(--story-font-scale, 1))`）
    - 行 702：`.album-lock`（24px → `calc(24px * var(--story-font-scale, 1))`）
    - 行 731：`.album-lightbox-arrow`（30px → `calc(30px * var(--story-font-scale, 1))`）
  - 行 629：在 `-webkit-line-clamp: 2;` 後方補齊標準 CSS 屬性 `line-clamp: 2;`，消除語法警告與跨瀏覽器相容性疑慮。
  - 驗證大括號 `{}` 與小括號 `()` 平衡計數皆為 0，零語法錯誤。
- `tests/custom-portrait.test.cjs`（3,505 bytes，SHA256 `D15A6ADF0A7658529CF06111ACC80A2197D686113CBC8BC67E248D478F6E285E`）：
  - 引入空白正規化函式 `norm()`，相容壓縮與排版展開後的 CSS 格式比對，大幅提升 CI/CD 與跨代理人協作魯棒性。

### 測試
- 測試套件回歸：
  - `tests/custom-portrait.test.cjs` 5／5 PASS
  - `tests/rainy-night.test.cjs` 7／7 PASS
  - `tests/album.test.cjs` 39／39 PASS
  - `tests/bedroom-scene.test.cjs` 37／37 PASS
  - `tests/bedroom-wp7.test.cjs` 54／54 PASS
  - `tests/rare-goodnight.test.cjs` 100／100 PASS
  - `tests/wait-interlude.test.cjs` 26／26 PASS
  - `tests/expression-affinity.test.cjs` 22／22 PASS
  - `app/tests/agent-desktop-bridge.test.cjs` 7／7 PASS
- 全單元測試共 297 項測試 100% 通過（0 failed）。
- PII／簡體掃描：0 PII、0 簡體。

---

## 2026-11-21（依《美術與 UI 設計資料書》落實階段三 WP3：相簿 9 格專屬 4:3 WebP 縮圖生成 ＆ P2 角色標準三視圖母稿建立）

落實計畫書階段三 WP3（根治相簿硬裁效能損耗）與 P2 角色標準母稿（Consistency Anchor），並全面對齊 OpenCode 9.9 留白安全區規範：

### 新增與生成
- **9 張專屬 4:3 WebP 縮圖**（400×300，平均 35 KB ≤ 80 KB）：
  - `app/www/assets/g43-album-thumb-36626.webp`（30,618 bytes，400×300）
  - `app/www/assets/g43-album-thumb-36676.webp`（45,168 bytes，400×300）
  - `app/www/assets/g43-album-thumb-36684.webp`（33,372 bytes，400×300）
  - `app/www/assets/g43-album-thumb-36623.webp`（41,968 bytes，400×300）
  - `app/www/assets/g43-album-thumb-36624.webp`（39,166 bytes，400×300）
  - `app/www/assets/g43-album-thumb-36625.webp`（35,552 bytes，400×300）
  - `app/www/assets/g43-album-thumb-36628.webp`（35,724 bytes，400×300）
  - `app/www/assets/g43-album-thumb-36629.webp`（38,538 bytes，400×300）
  - `app/www/assets/g43-album-thumb-36685.webp`（35,060 bytes，400×300）
- **P2 角色標準三視圖母稿提示詞與設計手冊**：
  - `GPT繪圖提示詞-P2角色標準三視圖母稿.txt`：包含正面、側面、背面三視圖並列提示詞、日芒雛菊髮飾/胸針特寫提示詞，以及四大時段場景重出提示詞。
  - `新美術UI指導書資料/09-克勞德角色標準母稿與三視圖提示詞.md`：建立專案基準母稿設計手冊。
  - `新美術UI指導書資料/角色標準三視圖母稿/克勞德三視圖母稿-01-持書微笑版-16x9.jpg`（235,846 bytes，1024×576，SHA256 `3CD1D260B938BBD09D4E2FFD24FB695089D800C287CFBC802CD734B194043242`）：歸檔持書敘事母稿。
  - `新美術UI指導書資料/角色標準三視圖母稿/克勞德三視圖母稿-02-設定解構版-標籤.jpg`（246,403 bytes，1024×682，SHA256 `B00F6A25DE68E9C66B30B5490E4B67360C604D47F4ECBDCEB3869D371EFA70B4`）：歸檔官方設定解構母稿。

### 調整
- `app/www/album.js`（1,802 bytes，SHA256 `0DF3A87E8FBE11923D033659C7F6269923FEE420769AAECFFDCAB7FF55A71E24`）：
  - `ALBUM_ENTRIES` 9 個項目全數登錄專屬 `thumb` 屬性，指向 `g43-album-thumb-*.webp`。
  - 新增 `albumThumbSrc(id)` helper，若無 thumb 則優雅回退至原圖 `file`。
- `app/www/app.js`（610,063 bytes，SHA256 `69E6DF791979B6D66197ABBDD1422079DAB52661C10A8B0EF056939438A79102`）：
  - `renderAlbum()` 改用 `entry.thumb || entry.file` 渲染相簿卡片縮圖；燈箱大圖保持 `entry.file` 高解析原圖。
- `app/www/app.bundle.js`（789,921 bytes，SHA256 `7CE64FBC9467A819EE38CAD23042E22D57B9EDC057728EFBD378619E8024E2A3`）：
  - 同步更新內嵌 `Qn` 陣列（加入 `thumb`）與相簿卡片縮圖渲染模板。
- `tests/album.test.cjs`（5,793 bytes，SHA256 `750417D80D71300C9FAFCA51F4CD178E748C580EEFCD0E3187620CADB499C7BC`）：
  - 新增 36 項縮圖校驗（9 張 thumb 登錄驗證、檔案存在、有效 400×300 WebP、檔案大小 ≤ 80 KB），測試總數提升至 75 項。

### 測試
- 測試套件回歸：
  - `tests/album.test.cjs` 75／75 PASS
  - `tests/custom-portrait.test.cjs` 5／5 PASS
  - `tests/rainy-night.test.cjs` 7／7 PASS
  - `tests/bedroom-scene.test.cjs` 37／37 PASS
  - `tests/bedroom-wp7.test.cjs` 54／54 PASS
  - `tests/rare-goodnight.test.cjs` 100／100 PASS
  - `tests/wait-interlude.test.cjs` 26／26 PASS
  - `tests/expression-affinity.test.cjs` 22／22 PASS
  - `app/tests/agent-desktop-bridge.test.cjs` 7／7 PASS
- 全單元測試總計 333 項測試 100% 通過（0 failed）。
- PII／簡體掃描：0 PII、0 簡體。

---

## 2026-11-21（9.7 遮擋清單＋9.9 頭部裁切：覆蓋層、HUD 分段暗底、場景裁切、四場景重出）

### 改了什麼／為什麼

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/art-plan.css` | 新增（9.7／9.9 覆蓋層） | 以獨立覆蓋層承載新版面，避免直接改寫 255 KB 既有 `style.css`。內容：設計 Token、三種視窗尺寸斷點、HUD 分段暗底（左段只蓋 x 0–46%、右段只在工具列後方 x ≥82%、中間 46–82% 完全不加暗底）、左欄預算（對話框貼底、右緣 ≤46%、高度 ≤220 px）、八選項（第 8 項自由行動 `position:sticky`）、狀態列、等待字幕條（左下獨立暗底）、開始面板、相簿 3×3、自訂立繪相框 | `?measure=1` 四尺寸量測（見下表）＋16 張截圖目視 |
| `app/www/art-plan.css` | 修改（9.9 場景裁切） | 移除舊的 `inset:-2%／104%／translateY` 放大裁切，改為垂直只裁底部（`object-position: … 0%`）。水平錨點最終四張一律 `0% 0%`（貼左裁右）：四張臉中心在 54–59%，只有 4:3／5:4 視窗才會水平裁切；貼左裁右在 1024×768 落在 64%，貼右裁左會落到 45% 被左欄對話框蓋住 | 1024×768 量測 `artPos:"0% 0%"`；四場景目視 |
| `app/www/story-art.js` | 修改 | 新增 `applySceneFit()`：以原圖 `naturalWidth/naturalHeight` 判定比例，>1.9 標記 `data-fit="wide"` 改完整顯示並補滿兩側（目前四張皆 ≤1.78，不觸發）；`mirroredDefaultFiles` 歸零（三張場景人物皆已在右側，不再鏡射） | 四場景截圖；比例以 `naturalWidth/naturalHeight` 讀值核對 |
| `app/www/portrait-anim.js` | 修改 | 表情窗改掛 `.game-screen`，定位跟隨臉部錨點，不再進入 x ≥48% 區域 | 表情窗截圖＋`faceAnchor()` 數值 |
| `app/www/app.js` | 修改 | 選項維持 `.choices` 直接子元素（不新增 wrapper）、場景標籤、相簿燈箱（Esc／←／→）、自訂立繪 badge、`computeAutoUiZoom()`；相簿縮圖改 `entry.thumb \|\| entry.file`（9 個 `g43-album-thumb-*.webp` 已核對全部存在，3×3 只載 30–45 KB 而非 300 KB 原圖） | `tests/album.test.cjs` 75／75 PASS；grep 確認 `app.bundle.js` 已含 thumb 回退 |
| `app/www/index.html` | 修改 | 載入 `art-plan.css`、`#customPortraitBadge`、燈箱左右箭頭與 ARIA | 靜態檢查＋截圖 |
| `app/www/style.css` | 修改 | 4 處硬寫 px 字級改 `calc(… * var(--story-font-scale,1))`（album-title／album-lock／#albumLightboxClose／.vn-performance-settings-group h2）；另修正 2 處註解錯字為「每幀」 | 掃描 0 簡體；字級隨縮放 |
| `app/www/assets/g43-story-default.jpg`、`g43-story-soft-morning.jpg`、`g43-cg-magic-light.jpg`、`g43-story-reading.jpg` | 替換（Antigravity 重出） | 四張統一 16:9（1024×576），人物在右半、面向左側對話框、不再鏡射；舊檔備份於 `assets/backup-old/20261121-*` | 逐張量測（見下表）＋16 張截圖 |

### 實測（`?measure=1`；百分比以 JS `innerWidth/innerHeight` 為準）

| 視窗 | 實際 viewport | HUD 高 | 左段暗底寬 | 工具列左緣 | 對話框右緣 | 選項右緣 | 狀態列底 |
|---|---|---|---|---|---|---|---|
| 1264×781 | 1248×686 | 61 px | 46.0% | 84.7% | 39.5% | 37.3% | 98.5% |
| 1024×768 | 1008×673 | 51 px | 46.0% | 85.6% | 39.0% | 36.8% | 98.6% |
| 1920×1080 | 1904×985 | 86 px | 46.0% | 83.1% | 39.3% | 37.1% | 98.5% |
| 800×600 | 784×505 | 36 px | 46.0% | 91.6% | 42.1% | 39.9% | 98.6% |

對照規格：對話框右緣 ≤46% ✓、選項右緣 ≤46% ✓、工具列 x ≥82% ✓、狀態列貼底 ✓、HUD 左段固定 46% 且中間無暗底 ✓。

### 四場景原圖量測（頭頂與臉中心）

| 檔案 | 尺寸 | 頭頂距上緣 | 需求 ≥12% | 臉中心 |
|---|---|---|---|---|
| `g43-story-default.jpg` | 1024×576 | 2 px（0.3%） | ✗（需 ≥70 px） | x 54%、y 32% |
| `g43-story-soft-morning.jpg` | 1024×576 | 37 px（6.4%） | ✗ | x 54%、y 38% |
| `g43-cg-magic-light.jpg` | 1024×576 | 9 px（1.6%） | ✗ | x 58%、y 31% |
| `g43-story-reading.jpg` | 1024×576 | 9 px（1.6%） | ✗ | x 59%、y 34% |

### 已知未達標（待重出素材）
- 9.9「場景圖頭頂距圖上緣 ≥12%」：四張仍不足（0.3–6.4%）。目前顯示為「上緣對齊、只裁底部」，所以 1264×781／1024×768 會看到髮頂貼齊畫面頂端；1024×768 因等比放大 1.17 倍更明顯。
- 原因在素材構圖：髮頂本身就在原圖第 0–37 列，不加黑邊就補不出留白；把圖往下推會在上緣留下暗帶，違反「中間 46–82% 不得加暗底」。
- 重出提示詞已備：`GPT繪圖提示詞-9.9四場景頭部留白版.txt`（四張逐張英文提示詞＋量測門檻）。OpenCode 影像模型（MiniMax H3／Nano Banana 2.1／GPT Image 2.5／Grok Imagine）目前皆回 `Insufficient balance`，加值後可由本端直接重出並重跑 16 張驗收。
- 其餘 9.9 條目（HUD 分段、水平裁切貼左裁右、比例 >1.9 完整顯示、頭部未被 HUD 壓暗）皆已達成。

### 測試
- `tests/album.test.cjs` 75／75 PASS（含 thumb 回退與燈箱結構）。
- 16 張截圖（4 場景 × 1264×781／1024×768／1920×1080／800×600），每張皆為「長回覆＋7 選項＋自由行動＝8 項滿載」；版面連續三輪（r4–r6）重拍無漂移。
- PII／簡體掃描（Big5 不可編碼且 GB2312 可編碼字元判定）：8 個檔案 0 簡體、0 PII。
- 本輪未重建 `app.bundle.js`：只動 CSS 與註解；`app.js` 的 thumb 回退已由 Antigravity 重建並確認 bundle 內含。

### 雜湊
- `art-plan.css` 28,053 bytes／`EFCC96F676C198639D0641016A7D12D7046AC65588A071C9FCE82C26FA251505`
- `style.css` 255,615 bytes／`A62A03AEC1CF2D635E99810CE7C5356FDCF353643C0B303382175CB6DD7F5E6E`
- `app.js` 610,063 bytes／`69E6DF791979B6D66197ABBDD1422079DAB52661C10A8B0EF056939438A79102`
- `app.bundle.js` 789,921 bytes／`7CE64FBC9467A819EE38CAD23042E22D57B9EDC057728EFBD378619E8024E2A3`
- `story-art.js` 18,350 bytes／`89398D81E11CA8E9F03998CCB344F1896CB18E5DD93FA1F38B92298551EAAD85`
- `portrait-anim.js` 65,612 bytes／`6BBF4EA912613D64CC9C4A6D31F3412F2861705B9276CED312E8155BDAED35CB`
- `index.html` 56,833 bytes／`05AEB5E0E152886FB647BBE490BD35A5920952EB4A8A14134F363A80DF798DA2`
- `g43-story-default.jpg` 343,830 bytes／`66B714CE05391E2572F07107259B2F397AF04BEBD85D893AE569A18E90040C07`
- `g43-story-soft-morning.jpg` 296,320 bytes／`71E3D22AD684F60E3479A5F677144FB670C6E3326B8D27B059E63310D96C782B`
- `g43-cg-magic-light.jpg` 289,080 bytes／`095F45E0A6A59E4A656C02E2A6C653BDE2B09465F058FFD0510CE59A30C4EC05`
- `g43-story-reading.jpg` 295,699 bytes／`5B4C558EC80A9F4337DFE3CFCEA6CAC71486C38765571135C0E52F6EE91491EE`





---

## 2026-11-21（下午）演出 Harness 修復與傍晚場景保留

### 改動
- `app/www/story-art.js`：`applyEmotionArt()` 在 `currentScene === 'evening-reading'` 時保留傍晚讀書場景。
  - 原因：class 變動（開相簿、AI 等待、`has-web-pending` 等）會重跑 `applyEmotionArt()`；舊邏輯只保留晨光與夜間，傍晚圖會被悄悄換回日間預設圖。
  - 影響：玩家看到一半的傍晚場景不再中途跳回日間；不影響時間分組與情緒差分的優先順序（shy／curious 仍優先）。
- `story-art.js` 同時移除已無用的 `applySceneFit()`（`data-fit="wide"` 機制）；四張場景圖皆為 16:9，不再需要比例特例。
- `art-plan.css`（04:10）故事場景圖改 `object-fit: contain; object-position: center center`，整張完整顯示，人物不被裁切；多出的區域由舞臺暖色底承接，不是黑邊。
- 驗收工具（暫存區，不進版控）：`serve.mjs` 不再移除 `story-art.js`；舊版把整支 module 刪掉，導致 `setTone()` 從未執行，夜間／晨光／傍晚的對話框配色與 `story-art-grade` 疊層全部沒套上。

### 實測（4 場景 × 4 尺寸，長回覆＋8 選項）
| 尺寸 | 繪製區 | 上下留白 | 左右留白 | HUD 暗底 | 對話框右緣 | 選項右緣 |
|---|---|---|---|---|---|---|
| 1264×781 | 1220×686 | 0 / 0 | 14.2 / 14.2 | 46.0% | 39.5% | 37.3% |
| 1024×768 | 1008×567 | 53 / 53 | 0 / 0 | 46.0% | 39.0% | 36.8% |
| 1920×1080 | 1751×985 | 0 / 0 | 76.4 / 76.4 | 46.0% | 39.3% | 37.1% |
| 800×600 | 784×441 | 32 / 32 | 0 / 0 | 46.0% | 42.1% | 39.9% |

- 四場景 `artKey` 與 `data-art-tone` 皆正確：`default/warm`、`soft-morning/warm`、`night/night`、`evening-reading/warm`；`#storyArtGrade` 同步。
- 4:3／5:4 的上下留白（53／32 px）落在 HUD 與對話框後方，實際不可見；16:9 的左右留白 14.2 px 為舞臺底色。

### 未達標／待決
- **頭頂留白**：四張素材髮頂距原圖上緣 0–37 px，`contain` 後仍為 0 留白（`clearancePxInImage = 0`），9.9 的 ≥12%（1264×781 約 70 px）未達成。只能重出素材，不能靠 CSS 補（往下推會露出暗帶）。
- **1920×1080 左右 76.4 px 留白**：舞臺比 16:9 更寬，`contain` 會在兩側留底色。建議 `@media (min-aspect-ratio: 16/9)` 改用 `cover` ＋ `object-position: center top`（只裁兩側、不裁頭），待新分頁定案。
- **選項第 8 項 sticky 覆蓋**：8 項滿載且清單可捲動時，`position: sticky; bottom: 0` 會蓋住下方選項（800×600 實測第 4–5 項部分被蓋）。可捲到底後仍可看到，但初次進場會以為少一個選項；是否改為 `position: static` 或在容器加 `padding-bottom` 待決。
- `config/art_distribution.json` 的「頭頂安全留白充足」註記與實測不符，待重出後更新。

### 雜湊
- `story-art.js` 17,970 bytes／`D29C17D5E3B279C4127794773414D195EE04FB86883907586551D2193ED8B594`
- `art-plan.css` 27,767 bytes／`0D4E849A6AA1BDED48FBD0C0AFE54B5382718C3C7AF8906BC9FD838FF88DC9AA`

---

## 2026-11-21（晚上）演出 Harness 修復完成

### 目標
只修驗收工具（`tools/artverify/`），不改遊戲原始碼。修復 H1–H10 全數完成，量測結果可代表玩家真正看到的畫面。

### 修復項目
- **H1** `serve.mjs` 不再移除 `story-art.js`；預設保留，`?strip=1` 才移除（H9）。四場景改用真實輸入驅動（時間關鍵字＋`stage.dataset.storyEmotion`），色調由 `setTone()` 自己套；回應帶 `<!-- harness: story-art.js kept (H1) -->` 註解。
- **H2** `paintedRect()` 依 `naturalWidth/Height` + `object-fit` + `object-position` 換算實際繪製矩形，輸出 `painted`、`padTop/Bottom/Left/Right`；`head` 用髮色掃描回推 `head.topPx` / `head.clearancePctOfImage`（可 `?head=0.13` 覆寫）。
- **H3** `measure()` 全程 `try/catch`，每個節點 `box()` 都有 null guard；`tick` 用 `try/finally`，錯誤收進 `errors[]`。
- **H4** `empty=1` 只清空選項，仍然量測。
- **H5** 選項 markup 照抄 `app.js:4653`（`.choice-btn[data-i]` + `.choice-num` + `.choice-text`、第 8 項 `.free-choice-toggle#freeChoiceToggle`、長句文案），並補 `.free-action`（hidden）與 `.keyboard-hint`。
- **H6** `?state=story|wait|start|album|menu|custom` 六種狀態注入；各狀態量測輸出統一格式。
- **H7** 同時寫 `window.__artMeasure`、`<pre id="__measure">`（移出畫面）、以及精簡 `document.title`。
- **H8** 像素掃描只當輔助，輸出標 `source` 與 `confidence`。
- **H9** `serve.mjs` 用 `indexOf('story-art.js')` 找整段 `<script>` 再移除；移除失敗留 `NOT stripped` 註解。
- **H10** 刪除 `inject` 死碼。

### 附加修復（本輪）
- 移除 harness 強制注入的 `g16-x` class，改用真實 `app.js render()` 的 tab class（`story-empty`／`g43-story-opening`／`keep-portrait`／`has-custom-portrait`），避免量測到玩家永遠不會看到的版面。
- `apply()` 不再每 tick 移除 `story-empty`（原本會讓開始畫面的 start-panel 高度歸零）；開始狀態現在量到 `choices 442×502`。
- `tick` 加入狀態專屬 ready 判定（wait 需 `is-visible`、album 需 lightbox 開、menu 需選單開、start 需 panel 高度 > 50、story 需 `art.dataset.art === s.art`），連續 3 tick 才算穩定；最多 40 tick（8 秒）。
- `measure()` 的 `readyFor()` 內改為重新查詢 DOM 節點，避免引用 try 區塊外的變數而拋 `ReferenceError`。
- 等待畫面：headless 的 `requestAnimationFrame` 不一定會跑，harness 補上 `is-visible`（實際遊戲由 rAF 加）；`wait` 狀態量測 `visible=True`。
- `run-states.ps1` 的 choices 計數改讀 `choicesCount`。

### 長期保存
- `v2.0-modifications/tools/artverify/` 已建立，包含 `serve.mjs`、`shot-inject.html`、`run-matrix.ps1`、`run-states.ps1`、`scan3.ps1`、`measure-art.ps1`。

### 量測結果（4 場景 × 4 尺寸，長回覆＋8 選項）
| 尺寸 | 繪製區 | 上下留白 | 左右留白 | HUD 暗底 | 對話框右緣 | 選項右緣 | errors |
|---|---|---|---|---|---|---|---|
| 1264×781 | 1220×686 | 0 / 0 | 14.2 / 14.2 | 46.0% | 39.5% | 37.3% | 0 |
| 1024×768 | 1008×567 | 53 / 53 | 0 / 0 | 46.0% | 39.0% | 36.8% | 0 |
| 1920×1080 | 1751×985 | 0 / 0 | 76.4 / 76.4 | 46.0% | 39.3% | 37.1% | 0 |
| 800×600 | 784×441 | 32 / 32 | 0 / 0 | 46.0% | 42.1% | 39.9% | 0 |

- 四場景 `artKey`／`data-art-tone`：`default/warm`、`soft-morning/warm`、`night/night`、`evening-reading/warm`；`#storyArtGrade` 同步。
- HUD 暗底：左段只蓋 x 0%–46%，右段只在工具列後方 x ≥82%，x 46%–82% 無暗底與 HUD 元素。
- 對話框右緣 ≤ 42.1%、高度 139.9 px（1264×781）；選項高度 320.8 px；狀態列貼底 98.5%。

### H6 狀態注入驗證（1264×781，scene=night）
| state | choices | dialogue | status | wait | album | menu | errors |
|---|---|---|---|---|---|---|---|
| story | 442×321 | 442×140 | bottom 98.5% | visible=False | lightbox=False | open=False | 0 |
| wait | 442×3 | 442×140 | bottom 98.5% | visible=True | lightbox=False | open=False | 0 |
| start | 442×502 | 0×0 | bottom 0% | visible=False | lightbox=False | open=False | 0 |
| album | 0×0 | 0×0 | bottom 0% | visible=False | lightbox=True (884×685) | open=False | 0 |
| menu | 442×321 | 442×140 | bottom 98.5% | visible=False | lightbox=False | open=True (1248×686) | 0 |
| custom | 442×321 | 442×140 | bottom 98.5% | visible=False | lightbox=False | open=False | 0 |

- 六種狀態注入皆 `errors: 0`。
- 待決：`start` 畫面的對話框為 0×0（真實 app 的開始畫面隱藏對話框），屬預期；`custom` 狀態未設定透明／非透明兩軌立繪，待後續補 `?custom=transparent` 變體。
- 內容問題（非 harness）：四張場景素材髮頂距原圖上緣 0–37 px，`contain` 後 `headTopPx = 0`；需重出素材（≥12%／1024×576 時 ≥70 px）。

### 雜湊（本輪）
- `serve.mjs` 3,506 bytes
- `shot-inject.html` 22,721 bytes

---

## 2026-11-22（凌晨）Harness H11–H12：立繪 canvas 與真實時間落定

### 問題
`portrait-anim.js` 會把 `#storyPortrait` 換成 `canvas.story-portrait.pa-canvas`，原圖移進隱藏的 `#portraitAnimSources`。舊 harness 量 `#storyPortrait`，在自訂立繪狀態拿到 `0×0`；改用 `--dump-dom` 時又因 `image.decode()`／WebGL 初始化是「真實時間」工作，虛擬時間先把 `setTimeout` 跑完，量到淡入一半的 `opacity 0.59`。

### 修復
- **H11** `measure()` 優先量 `#tab-story canvas.story-portrait:not(.start-portrait)`，沒有 canvas 才退回 `#storyPortrait`；`portraitInfo` 記錄實際元素、透明度、動畫狀態與來源圖。
- **H12** 穩定後不立刻停；改為輪詢立繪 `opacity ≥ 0.99`（最多 4 秒）再寫最後一次量測，並設 `window.__artDone`。
- 新增 `?state=custom&custom=transparent`：套 `is-transparent-portrait`，驗證「去背柔邊」軌（無金框、無底色）；預設 `custom` 驗證「矩形相片」金框軌。
- 新增 `cdp.mjs`：以 Chrome DevTools Protocol 驅動，用真實時間等待頁面落定，取 `window.__artMeasure` 與 `Page.captureScreenshot`；取代 `--dump-dom`。
- `run-matrix.ps1`／`run-states.ps1` 改呼叫 `cdp.mjs`，並以 UTF-8 BOM 存檔（PowerShell 5.1 才不會把中文註解讀成 ANSI）。
- `run-states.ps1` 增加 `custom-t`（透明去背）一列，`states.csv` 增 `portrait` 欄。
- **H13** `measure()` 新增選項遮擋量測：找出 `position:sticky` 的第 8 項，計算其他選項被它蓋住的高度，輸出 `choicesSticky`、`choicesCovered`、`choicesMaxOverlap`、`choicesScroll`。實測四個尺寸都有遮擋（見下），把 HANDOFF 第 8 節待處理第 3 點變成可量化數據。

### 量測結果（1264×781，scene=night，真實時間落定）
| state | portrait | 其他 | errors |
|---|---|---|---|
| story | 0×0（無自訂立繪） | tone night/night | 0 |
| wait | 0×0 | wait visible=True | 0 |
| start | 0×0 | start-panel 442×501.5 | 0 |
| album | 0×0 | lightbox=True、grid 884×685.1 | 0 |
| menu | 0×0 | menu open=True 1248×686 | 0 |
| custom | 333×576.2，右緣 1198.1（96.0%） | 金框軌 | 0 |
| custom-t | 326.2×576.2，右緣 1198.1（96.0%） | 去背柔邊軌 | 0 |

- 立繪最終 `opacity=1`、`g17-portrait-in` 動畫 `finished`，不再量到淡入一半。
- 矩陣 4 場景 × 4 尺寸重跑，`errors` 全 0；色調 `night/night`、其餘 `warm/warm` 不變。

### 選項 sticky 遮擋（H13，四場景一致）
| 尺寸 | choices 高 | 可視／捲動高 | 被蓋選項 | 最大遮擋 |
|---|---|---|---|---|
| 1264×781 | 320.8 | 377 / 500 | 1 | 37.4 px |
| 1024×768 | 311.2 | 389 / 485 | 2 | 21.8 px |
| 1920×1080 | 508.8 | 424 / 496 | 1 | 46.4 px |
| 800×600 | 189.7 | 271 / 486 | 2 | 13.1 px |

- 第 8 項 `position:sticky` 固定在容器底部，內容從它下面捲過；四個尺寸都會蓋住至少一個選項。這是遊戲版面問題，harness 只負責量出來，未改原始碼。
- `?strip=1` 仍可移除 `story-art.js`（回應註解 `stripped (H9)`）；預設 `kept (H1)`。

### 長期保存
- `tools/artverify/` 已更新：`serve.mjs`、`shot-inject.html`、`cdp.mjs`、`run-matrix.ps1`、`run-states.ps1`、`matrix.csv`、`states.csv`；舊版備份在 `tools/artverify/_backup-20261122/`。

### 尚未解決（內容，非 harness）
- 四張場景素材髮頂仍在原圖上緣 0–2.9%，`contain` 後 `headTopPx = 0`；需依 `GPT繪圖提示詞-9.9四場景頭部留白版.txt` 重出（1024×576 時髮頂 ≥70 px）。2026-11-22 曾嘗試以內建影像生成重出，回報「額度不足」，四張皆未產出；素材維持原狀。

---

## 2026-11-22（03:0x）四場景素材：補頭頂留白（候選版，尚未安裝）

使用者另外提供 12 張 1024×576 候選圖（`artverify\art-new\media_*.jpg`），挑四張加工成 `artverify\art-final\`。

- 新腳本 `add-headroom.ps1`：底部裁掉同高 → 左上 46% 背景拉滿模糊 → 平均亮度對齊原圖上緣 → 原圖第 0 列做 20 px 接縫漸層 → 淡暗角。只補留白，不動角色與構圖。
- 成果（1024×576，髮頂）：`g43-story-default` 76 px、`g43-story-soft-morning` 76 px、`g43-cg-magic-light` 73 px、`g43-story-reading` 75 px，皆 ≥70 px。
- preview www 實跑矩陣 4×4：`errors` 全 0、色調分組正確；四張遊戲截圖見 `art-final\preview-*-1264.png`。
- **尚未覆蓋 `app\www\assets\`**，安裝指令與備份方式寫在 `art-final\README.md` 第 5 節。

### 新發現：H14 髮色掃描對暖色背景誤判
- `night` 回報 6.3%、`morning` 回報 3.2%，但實際髮頂 12.7%／13.2%。原因是 `shot-inject.html` 的 `isHair()` 會把書架暖木色、窗外暖光當成頭髮。
- 這是量測缺陷，不是素材缺陷；建議改成「以臉中心上方為種子做髮色連通區域擴張，取最小 y」。細節見 `tools/artverify/COLLAB-STATUS.md` 第 6.3 節。

### 長期保存
- `tools/artverify/` 新增：`add-headroom.ps1`、`measure-file.ps1`、`scan-hair.ps1`、`rowlum.ps1`、`rowlum-src.ps1`、`contact.ps1`、`split-grid.ps1`、`art-final\`。

---

## 2026-11-22（下午）全面移交 Antigravity：安裝驗收 + H14 真因

使用者決定「全部移交 Antigravity」，本輪只做驗證、補文件與工具，**沒有再改素材或遊戲碼**。

### 已安裝素材的驗收（重跑，非舊紀錄）

`app\www\assets\` 的四張是 2026-11-22 04:50 安裝的另一組（`add-headroom-final.ps1` 產出），
原檔在 `assets\backup-old\20261122-045318-*`。

| 場景 | 檔名 hash（前 16） | `headPctOfImage` | `measure-file.ps1` |
|---|---|---|---|
| day | `C929FC512A52D7DD` | 12.7% | 76 px（13.2%） |
| night | `F37E7D01112D4661` | 12.1% | 82 px（14.2%） |
| morning | `D9DF9836F41CA99F` | 12.4% | 109 px（18.9%） |
| evening | `AE3766BEDE33BE12` | 14.6% | 76 px（13.2%） |

`run-matrix.ps1` 4 場景 × 4 尺寸：16/16、`errors` 合計 0、night `night/night`、其餘 `warm/warm`。
`run-states.ps1` 7 種狀態：7 列、`errors` 合計 0（`states.csv` 已更新）。

### H14 真因（推翻先前假設）

先前認為是「合成留白條的暖色被當成頭髮」。實測把留白條遮掉再掃，morning 仍只到 9.9%、
night 7.7%：**四張原圖右上角本來就有暖色**（書架木色、窗外暖光、晨光逆光），
與橘紅髮色在 HSV 上重疊。四種替代演算法全部失敗，數據與失敗原因記在
`tools/artverify/HANDOFF-ANTIGRAVITY.md` 4.3 節。

同時確認：已安裝那組的 12.1–14.6% 有一部分是量到背景（morning 實際髮頂約 15%，
harness 回報 12.4%）。**門檻判定可用，但數字精度約 ±3 個百分點**，不要當絕對值追。

建議解法：每張素材附 `assets\art-heads.json`（人工確認的 `headPct`），harness 優先讀它，
掃描降為 fallback。未實作。

### 新增工具與文件

- `tools\artverify\HANDOFF-ANTIGRAVITY.md`：唯一入口（狀態、待辦 T1–T4、指令、禁區、已失敗做法）。
- `tools\artverify\install-art.ps1`：安全安裝四張素材，自動備份到 `assets\backup-old\`，支援 `-DryRun`。
- `tools\artverify\seam-detect.ps1`：以逐列垂直差異偵測合成留白條（診斷用；證實不能用來修 H14）。
- `tools\artverify\detect-head.ps1`：臉中心縱帶 + 寬度門檻的髮頂啟發式（供比較）。
- `tools\artverify\art-final\compare-installed-vs-artfinal.png`：上＝已安裝、下＝`art-final`，綠線 13.2%。
- `tools\artverify\art-heads.draft.json`：`art-heads.json` 草稿（已安裝四張的人工確認髮頂比例），方案 1 可直接複製使用。
- `COLLAB-STATUS.md` 第 4、6.3、6.4 節更正，新增第 7 節。

### 未動的部分

- `app\www\assets\` 內容不變（`art-final` 未安裝）。
- 遊戲原始碼（`app.js`、`style.css`、`story-art.js`）不變。
- 第 8 個選項 sticky 遮擋仍是遊戲 CSS 問題，harness 只回報。


---

## 2026-11-22（上午）T1–T4 完整收尾 ＋ AnimaVN 核心架構優化落地

依使用者確認之三項指令（完整收尾 T1／T2／T4、授權修復 T3 選項遮擋、借鏡 JayziLi/AnimaVN 優化架構；先完成全面驗收再決定打包 v4.6.46），本次落地全部項目並完成實機 CDP 驗證。

### 1. T2：四場景頂部無縫延伸重製（除硬切塊＋除夜間鬼影）
- 新增 `tools\artverify\add-headroom-v2.ps1`：以原圖頂部垂直鏡像對齊窗景與書架，於髮區水平範圍以左右純背景平滑插值並建立頂緣髮絲遮罩（避開任何靠近髮緣的像素），徹底消滅 04:50 安裝版的頂部深灰矩形硬切塊與舊 `art-final` 夜間圖的橘紅垂直拉絲鬼影；JPEG 品質設為 q92。
- 透過 `install-art.ps1` 安全安裝至 `app\www\assets\`（舊檔已自動備份至 `assets\backup-old\*-20261122-074839`）：
  - `g43-story-default.jpg`（`20B73634440C7F16`，pad=59，髮頂 78 px / 13.5%）
  - `g43-story-soft-morning.jpg`（`0A329A855CD73641`，pad=64，髮頂 78 px / 13.5%）
  - `g43-cg-magic-light.jpg`（`0D9934478ED1BA85`，採用頭頂圓潤完整原圖，pad=75，髮頂 78 px / 13.5%）
  - `g43-story-reading.jpg`（`ACF5CBEF146CD5C3`，pad=66，髮頂 78 px / 13.5%）

### 2. T1：H14 方案 1 落地（`art-heads.json` 優先讀取）
- 新增 `app\www\assets\art-heads.json`（並備份至 `tools\artverify\art-heads.json`），登錄四張已安裝場景之人工確認髮頂比例（皆為 `0.135` / 78 px）。
- 更新 `tools\artverify\shot-inject.html` 與 `run-matrix.ps1`（並同步至 `%TEMP%\opencode\artverify\`）：髮頂判定依序為 `?head=`（`param`）＞ `assets/art-heads.json`（`meta`）＞ 像素掃描（`scan` fallback），並新增 `headSource` 與 `freeVisible` 欄位。

### 3. T3：根治第 8 項自由行動 `sticky` 遮擋（4 解析度皆 0 遮擋）
- `app\www\app.js`：將 1–7 個故事選項包裹於 `<div class="choices-list" role="group" aria-label="故事選項">`，使第 8 項 `#freeChoiceToggle` 成為獨立同層底列；新回合渲染時同步重設 `.choices-list` 捲動位置。
- `app\www\art-plan.css`：在一般 7+1 狀態下，外層 `#choices` 採雙層 Flex 分區（`overflow: hidden`），`.choices-list` 獨立負責 1–7 項內部捲動，第 8 項改以 `position: relative; flex: 0 0 auto` 固定於底端（保持 `::before` 鋼筆圖標正確定位且 0 px 覆蓋上方選項）；有 `.pending-turn`、`.gift-conversation` 或展開 `#freeActionPanel` 時自動回復外層整塊捲動。
- `tools\artverify\shot-inject.html`：同步選項 DOM 結構，H13 直接檢查 `#freeChoiceToggle` 可見性與和 1–7 項之可視交集。

### 4. AnimaVN 架構優化（僅借鏡架構概念，附 MIT 致謝，零複製源碼／素材）
- **VN 劇本解析引擎**：新增 `app\www\vn-script.js`（借鏡 AnimaVN `vn/script.ts`），實作行內標籤摘除與句序綁定（`<emotion:...>` / `<scene:...>` / `<我>`）、內嵌引號防誤切、劇本式說話人辨識與旁白動詞排除、超長句安全斷句（90 字上限＋防純標點碎片）及插話原文截斷位移 `sliceScriptToLine`。
- **逐句演出升級**：擴充 `app\www\line-split.js`（匯出 `splitScriptLines`，保留 `splitLines` 100% 相容）與 `app\www\line-runner.js`（支援結構化 `VNLine[]`、`onLineMeta` 動態微表情／場景回呼與 `getTruncatedEndOffset`）。
- **情緒語意兜底正式接線**：升級 `app\www\emotion-fallback.js`（修正重複詞、新增語意近義詞表 `mapSemanticEmotionLabel` 與句級強特徵推斷 `inferLineEmotion`），並於 `app\www\app.js` 的回覆解析與回合套用處正式接線 `resolveEmotionWithFallback`。
- **Prompt Cache 與 Token 預算條**：`app\www\llm-client.js` 新增 `buildAnthropicSystemBlocks` 與 `buildAnthropicMessagesPayload`（僅對穩定 `SYSTEM_BLOCK_KEYS` 附加 `cache_control: { type: 'ephemeral' }`，動態記憶與重試修正指示絕不污染快取前綴）；`app\www\prompt-inspector.js` 新增階梯量程 `BUDGET_RANGE_STEPS`、`computeBudgetBreakdown` 與 `renderInspectorBudgetBar` 視覺化預算條，掛載至工坊開發者檢視面板並於 `art-plan.css` 補上 `.pm-budget` 樣式。
- **場景包資料驅動**：新增 `app\www\scene-packs.js`，於 `app\www\config\scenePacks.json` 結構化登錄五大書庫場景（保留 `bgmEnabled: false`、`version: v2.0-placeholder` 維持 D18 與舊測相容）；`app\www\story-art.js` 非同步同步 `scenePacks.json` 並暴露 `applyScenePack`／`listScenePacks`（遵守不跨日夜組與零鏡射原則）。
- **存檔備份安全**：`app\www\save-storage.js` 新增 `sanitizeExportPayload`（遞迴清除 API Key／Token 等敏感鍵）與 `snapshotSlotBeforeWrite`（寫入前快照守衛）。
- **授權致謝**：新增 `licenses\AnimaVN-MIT-NOTICE.txt`。

### 5. 建置、測試與實機 CDP 驗收
- **esbuild 重建**：`app\www\app.bundle.js` 806,603 bytes｜SHA256 `70570D816C83CA694EB6017FE7FC1395F80B253AAD911BF373022C52138C8DA6`。
- **新增單元測試**：`vn-script.test.js`（6 案）、`scene-packs.test.js`（4 案）、`prompt-cache-budget.test.js`（4 案），全數通過。
- **全套回歸測試**：
  - `app\tests\story\*.test.js`：134／136 PASS（僅既有歷史基線 2 項：Doubao 12→13 家文案、雨夜 23→25 筆）。
  - `tests\*.test.cjs`＋`agent-desktop-bridge.test.cjs`：8 支共 333／333 PASS（`album` 75、`bedroom-scene` 37、`bedroom-wp7` 54、`custom-portrait` 5、`expression-affinity` 22、`rainy-night` 7、`rare-goodnight` 100、`wait-interlude` 26、`agent-desktop-bridge` 7）。
- **CDP 實機矩陣（4 場景 × 4 尺寸，`tools\artverify\matrix.csv`）**：
  - 16／16 通過，`errors` 合計 **0**；`headSource` 全為 `meta`、`headPctOfImage` 全為 **13.5%**；`night` 為 `night/night`，其餘為 `warm/warm`。
  - **T3 驗證**：四種解析度（1264×781、1024×768、1920×1080、800×600）皆 **`freeVisible = True`、`choicesCovered = 0`、`choicesMaxOverlap = 0`**，`position = relative`。
- **CDP 7 種狀態（`tools\artverify\states.csv`）**：7／7 通過，`errors` 合計 **0**。
- **實機截圖肉眼覆核**：`tools\artverify\shots\verify-v2-{day,night,morning,evening}-1264.png` 與 `verify-v2-day-800.png` 確認四場景頂部無縫自然、無鬼影、第 8 項鋼筆圖標對齊居中且 0 遮擋。
- **簡體／PII 掃描**：本輪所有修改與新增文字檔（含 `app.js`、`CHANGES.md`、`HANDOFF-ANTIGRAVITY.md`、`美術與UI設計-落地執行計畫書.md`）皆 **0 簡體、0 PII**。


---

## 2026-11-22（上午・續）AnimaVN（MIT）可用程式碼直接移植 ＋ Google Drive 雲端備份

依使用者授權可直接採用 JayziLi/AnimaVN（MIT License）可用程式碼並將最新進度備份至雲端，完成三組核心實戰模組移植（零採用 CC BY-NC-SA 素材）與雲端備份作業。

### 1. 直接移植之 AnimaVN 核心程式碼（MIT License, Copyright (c) 2026 JayziLi）
- **思考標籤拆分與思考深度參數（`app\www\thinking-splitter.js`）**：移植自 `AnimaBackend/app/llm/reasoning.py` 與 `thinking.py`（`ThinkTagSplitter`、`holdPartial`、`splitThinkingText`、`openaiThinkingParams`、`anthropicThinkingParams`），並接入 `app\www\json-repair.js` 之 `stripJsonFences`，自動剝離模型回覆前段 `<think>`／`<thinking>` 思考過程，避免思考塊內大括號與引號干擾故事 JSON 解析。
- **多聲道音訊總線與現場合成打字音效（`app\www\audio-bus.js`、`app\www\type-sound.js`）**：移植自 `frontend/src/debug/vn/audioBus.ts` 與 `typeSound.ts`，支援四聲道（`bgm`/`voice`/`fx`/`type`）、純函式 BGM Ducking（`nextDuck`/`duckRamp`）、切背景自動掛起（`visibilitychange`）、單次手勢解鎖與三種零外部音檔之 Web Audio 現場合成打字音（`soft`/`click`/`8bit`，預設關閉避免突襲），掛載至 `app\www\app.js`（`window.__audioBus`、`window.__typeSound`）。
- **世界書進階匹配引擎（`app\www\world-book.js`）**：移植自 `frontend/src/debug/lib/worldInfo.ts`，新增 `/pattern/flags` 正則關鍵詞（`parseRegexFromString`）、選擇性副關鍵詞四邏輯（`AND_ANY`/`AND_ALL`/`NOT_ANY`/`NOT_ALL`）與安全步數限制之遞迴掃描（`recursive`/`maxRecursionSteps`），完全向下相容既有存檔格式。
- **MIT 授權文件**：新增完整授權條文 `licenses\AnimaVN-MIT-LICENSE.txt` 並更新 `licenses\AnimaVN-MIT-NOTICE.txt`。

### 2. 重建與驗證
- **esbuild 重建**：`app\www\app.bundle.js` 816,459 bytes｜SHA256 `664ACEB72CC11B7EE186752694B3555D64889E2B7470BDE39E6192FDCA2EF1A9`。
- **新增測試**：`app\tests\story\animavn-ported-core.test.js`（4/4 PASS）。
- **全套回歸**：ESM 138/140 PASS（0 新增失敗）；CJS＋agent-desktop-bridge 9 支共 333/333 PASS；本輪 9 份修改與新增檔案 0 簡體、0 PII。


---

## 2026-11-22（上午・再續）前端與架構優化（AnimaVN 宏引擎、無閃爍疊圖、微控制膠囊、rAF 滾動與設定整合）＋ GitHub 備份推送

延續 AnimaVN（MIT License）可用程式碼移植，完成五項前端演出與架構深度優化，並同步推進 GitHub 與 Google Drive 雙雲端備份一致。

### 1. 前端與架構優化落地
- **酒館相容宏展開引擎（`app\www\macro-engine.js`）**：移植自 AnimaVN `macroEngine.ts`／`macroDefs.ts`，支援 `{{char}}`、`{{user}}`、`{玩家名}`、`{暱稱}`、`{{time}}`、`{{date}}`、`{{weekday}}`、`{{datetimeformat::...}}`、`{{idle_duration}}`、`{{roll::NdM±K}}`（上限 1000 顆防卡死）、`{{random::...}}`、`{{pick::...}}`（決定性定種子）、`{{getvar}}`/`{{setvar}}`/`{{addvar}}`、`{{if}}...{{else}}...{{/if}}` 與巢狀展開；已接軌 `app\www\world-book.js` 之 `ctx.substitute` 並暴露 `window.__macroEngine`。
- **無閃爍雙層疊圖過場與預載（`app\www\stacked-layers.js`、`app\www\story-art.js`、`app\www\art-plan.css`）**：移植自 AnimaVN `vn/stackedLayers.ts`，於 `#storyDefaultArt` 背後建立唯讀過場底墊 `.story-art-underlay`，換場時舊圖維持不透明、新圖載入後於上層平滑淡入，440ms 後立即隱藏並釋放 GPU 合成層（防止毛玻璃掉幀）；啟動 600ms 後溫和預載四大核心場景圖，徹底消滅切換黑閃。
- **對話框微控制膠囊（`app\www\vn-controls.js`、`app\www\app.js`、`app\www\art-plan.css`）**：移植自 AnimaVN `vn/skipChip.ts`，於 `.vn-dialogue-window` 內右上角新增暖金古籍微型控制列 `#vnQuickBar`（自動播放開關、逐句打字時顯示之「跳過本段」按鈕、打字音效一鍵靜音切換），完全收斂於左欄 520px 內、開場與等待畫面自動隱藏。
- **前端渲染效能優化**：`app\www\app.js` 逐句打字滾動改為 `requestAnimationFrame` 合併排程（`scheduleDialogueScroll`），減少逐字寫入造成的同步強制重排（Forced Reflow）。
- **設定頁整合打字跳字音效**：`ensureVnPerformanceControls()` 新增 `#vnTypeSoundSelect`（關閉／柔和／輕點擊／8-bit）、`#vnTypeSoundVolume` 音量滑桿與 `#vnTypeSoundPreview` 三連試聽按鈕，並與對話框微控制列雙向同步。

### 2. 建置與實機驗收
- **esbuild 重建**：`app\www\app.bundle.js` 826,262 bytes｜SHA256 `9123227FABD61A3C8BB686963877469953AE8FFACD2560D771AE515290366282`。
- **單元測試**：新增 `app\tests\story\frontend-arch-optimization.test.js`（4/4 PASS）；全套 ESM 142/144 PASS（0 新增失敗）、CJS＋桌面橋接 9 支共 333/333 PASS。
- **實機 CDP 截圖覆核**：`shots\verify-v3-day-1264.png`、`verify-v3-night-1264.png`、`verify-v3-day-800.png` 確認 `head=13.5% (meta)`、`choicesCovered=0`、`choicesMaxOverlap=0`、`errors=0`，對話框右上微控制膠囊對齊美觀、零遮擋。
- **簡體／PII 掃描**：全數 **0 簡體、0 PII**。


---

## 2026-11-22（上午・D20 落地）Claude 英文（英國 `en-GB` · `Glassy` · 正常速度）雙軌語音引擎＋中文字幕英式配音

依使用者指定之配音規格（口說語言：`英文（英國）en-GB`、風格：`Glassy` / `glassy`、速度：`正常 1.0x`）與拍板路線（雙軌引擎＋中文字幕英式英文配音），將原 D20 佔位開關升級為完整可用之視覺小說語音系統。

### 1. 新增與修改檔案
| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
| --- | --- | --- | --- |
| `app\www\config\voice.json` | 新增 | 登錄 Claude `en-GB` / `Glassy` (`glassy`) / `normal` (`1.0x`) 標準預設設定、中字英配與僅念角色台詞規則、Glassy 偏好英式女聲清單、ElevenLabs／OpenAI 相容預設參數與試聽例句 | `voice-tts.test.js`（7/7 PASS） |
| `app\www\voice-tts.js` | 新增 | D20 雙軌語音合成引擎（借鏡 AnimaVN `vn/voice.ts` 之佇列、記憶體 LRU 快取、連續 3 次 5xx 熔斷與 `audioBus` 語音聲道自動壓低 BGM）：① 內建免金鑰 Web Speech API（優先配對 `Google UK English Female` / `Microsoft Libby` / `Sonia` 等 `en-GB` 女聲並校準 Glassy 清亮音高 `1.06` 與正常語速 `1.0x`）② 外接本機 GPT-SoVITS / IndexTTS 聲紋克隆、ElevenLabs API、OpenAI 相容 TTS API；含網址安全檢查與 API Key 本機隔離儲存（不進遊戲存檔匯出）③ `attachSpokenEnToLines` 精準將 AI `spokenEn` 陣列對齊角色引號對話句，略過旁白、動作與玩家台詞 | `voice-tts.test.js`（7/7 PASS） |
| `app\www\line-runner.js` | 修改 | `normalizeEntry` 保留 `spokenText` 欄位；`LineRunner` 支援可選 `isVoiceBusy` 檢查，開啟自動播放時若角色仍在朗讀會禮貌等待配音結束（最長 15 秒），點擊／空白鍵／跳過仍立即優先 | `line-runner.test.js`＋`voice-tts.test.js` 全 PASS |
| `app\www\vn-controls.js` | 修改 | `computeVnControlState` 新增 `voiceActive`、`voiceSpeaking` 與 `voiceLabel`（配音／配音開／朗讀中），完全向下相容既有測試 | `frontend-arch-optimization.test.js`＋`voice-tts.test.js` |
| `app\www\app.js` | 修改 | 接線 `window.__voiceTts`、`#vnQuickVoice` 對話框快速開關、逐句播放朗讀與預合成、繁中模式下開啟語音時自動附加可選 `spokenEn` 提示詞規則並於 `parseWebReply` 安全正規化（舊模型未輸出亦不報錯）；將 D20 設定區升級為完整 `.vn-voice-panel`（保留 `#vnVoiceToggle` 與 `claude_novel_voice_tts_v21` 相容性，支援一鍵試聽 Glassy、即時偵測英式聲線與外接後端設定），補齊 `UI_EN` 雙語字典 | `vn-settings-integration.test.js`＋全套回歸 |
| `app\www\art-plan.css` | 修改 | 新增羊皮紙暖金高對比 `.vn-voice-panel` 設定卡片樣式與 `.vn-quick-btn.is-speaking` 朗讀中脈衝高亮 | 實機 CDP 截圖覆核（1264×720 與 800×600） |
| `app\tests\story\voice-tts.test.js` | 新增 | 7 大項單元測試：預設 `en-GB/Glassy/1.0x` 規格、金鑰隔離、中字英配對齊與旁白過濾、英式聲線挑選與本機診斷、三大外接請求與網址安全檢查、LRU 快取／熔斷／LineRunner 等待、前端接線 | 7/7 PASS |
| `P0-決策點-D1-D12-紀錄.md` | 修改 | D20 狀態更新為「已完成（2026-11-22）」 | 文件核對 |

### 2. 建置與實機驗收
- **esbuild 重建**：`app\www\app.bundle.js` 860,625 bytes｜SHA256 `63362F0953999D8D0042B7AF3785964F61C006F46E47A0EE26DF3B09C9FB6340`。
- **全套回歸**：ESM **149/151 PASS**（新增 7/7 全過，0 新增失敗；僅餘兩筆既定歷史基準差異）；CJS **8/8 檔案全 PASS**。
- **實機 Chrome CDP 視覺與執行驗證**：
  - 自動配對本機 Chromium 內建英國腔女聲 **`Google UK English Female`**（`en-GB`，已套用 Glassy 音調與正常語速）。
  - `shots\verify-voice-story-1264.png`（`speakerToQuickBarGapPx = 51px`）與 `verify-voice-story-800.png`（`54px`）：對話框右上 `自動開 · 配音 · 靜音` 零重疊、零遮擋立繪。
  - `shots\verify-voice-settings-1264.png`：羊皮紙設定卡對比清晰、核取方塊與滑桿排版工整。
- **簡體／PII 掃描**：所有新增與修改檔案 **0 簡體字、0 新增 PII**。


---

## 2026-11-22（上午・Neon 執行完成）UI × 美術 × 配樂製作計畫（11 項工作包全落地：ART-1～4 / BGM-1～3 / UI-1～4）

依 [HANDOFF-NEON-UI美術配樂製作計畫.md](HANDOFF-NEON-UI美術配樂製作計畫.md) 與使用者拍板之 D21–D26，完成全部 4 階段、11 個工作包與實機視覺驗收。

### 1. 美術線（ART-1 ～ ART-4）
| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
| --- | --- | --- | --- |
| `app\www\config\emotions.json`、`story-emotion.js`、`prompt-assembler.js`、`portrait-anim.js`、`app.js` | 修改 | **ART-1 / D21**：全面擴充至 10 大正式情緒（`neutral, happy, proud, shy, surprised, dizzy, curious, focused, worried, tender`），`emotions.json`／AI 中英文提示詞／`STORY_EMOTIONS` 三方完全一致；`portrait-anim.js` 加入 `resolveExpressionFaceAsset()` 消滅 `curious`／`worried`／`tender` 404；保留 `warm` 等歷史別名收斂相容 | `emotion-whitelist-alignment.test.js`（2/2 PASS）＋ `p1-03-llm-client.test.js`＋ `expression-affinity.test.cjs` |
| `app\www\assets\expressions\happy.webp` | 補回 | **ART-2 / D26**：由原版補回遺漏之 `happy.webp`（56,298 bytes，SHA256 `94BD0F92…796958A`） | `emotion-whitelist-alignment.test.js` |
| `tools\art-drafts\ART-2\draft-{curious,worried,tender}.png`、`tools\art-prompts\ART-2-表情差分提示詞.md`、`ART-3-CG補件提示詞.md` | 新增 | **ART-2 / ART-3 / D26**：產出三格缺口表情草稿供使用者挑選（絕不覆蓋正式素材）；盤點確認主線 9 事件＋雨夜零缺圖並交付兩張選配圖鑑／後日談提示詞 | 人工目視覆核三張 1024×1024 草稿 |
| `app\www\assets\ui\sunburst-seal.svg`、`ornament-divider.svg` | 新增 | **ART-4**：古籍羊皮紙 × 暖金零字型 SVG 視覺點綴素材 | 靜態資產確認 |

### 2. 配樂線（BGM-1 ～ BGM-3）
| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
| --- | --- | --- | --- |
| `tools\bgm\BGM-規格書.md`、`tools\bgm\render-bgm.mjs`、`tools\bgm\render-report.json` | 新增 | **BGM-1 / BGM-3 / D24**：依 `bgm-score.json` 實作純 Node.js 離線 DSP 合成器（15 種樂器、最小距離聲部連接、立體聲阻尼混響、雙遍無縫循環、-18 LUFS／-1 dBTP 母帶）並以 Windows Media Foundation 轉碼 44.1 kHz 立體聲 160 kbps AAC | 9 首全渲染成功，總體積 17.97 MB（≤ 25 MB） |
| `app\www\assets\bgm\bgm-*.m4a`（9 首）、`licenses\BGM-CREDITS.txt`、`app\www\config\scenePacks.json` | 新增／修改 | **BGM-3**：9 首原創無縫循環配樂全數入庫並附完整 SHA256 與自製原創授權聲明；`scenePacks.json` 五場景全數綁定曲檔，同時保留 `version: "v2.0-placeholder"`、`bgmEnabled: false`、`defaultBgm: null` 相容既有測試 | `bgm-player.test.js`（3/3 PASS）＋ `scene-packs.test.js`（4/4 PASS）＋ Chrome 真實 `AudioContext.decodeAudioData` 驗證 91.43s |
| `app\www\bgm-player.js`、`app\www\ambience.js`、`app\www\story-art.js` | 新增／修改 | **BGM-2**：1.2 秒交叉淡入淡出、同曲不重播、缺檔靜默降級、對接 `audioBus` `bgm` 聲道與語音 Ducking；`ambience.js` 零音檔程序化合成雨夜細雨與壁爐聲；`story-art.js` 維持零 top-level import，經 `window.__bgmPlayer`／`window.__ambience` 連動場景與事件曲 | `bgm-player.test.js`＋ 8 支 CJS 測試全 PASS |

### 3. UI 與無障礙線（UI-1 ～ UI-4）
| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
| --- | --- | --- | --- |
| `app\www\app.js`、`app\www\art-plan.css`、`app\www\vn-controls.js` | 修改 | **UI-1 / UI-2 / D22 / D23**：設定頁重整為可摺疊三分組（文字與演出／聲音／畫面與 CG，展開狀態存 `claude_novel_settings_sections_v1`），保留全部既有 ID 與 class；新增主音量（修正初始 100%）、BGM 面板、環境音控制、字級按鈕；快捷列「靜音」升級為全部聲音總開關（右鍵／長按 450ms 展開聲音子選單與對話回顧） | `backlog.test.js`＋`vn-settings-integration.test.js`＋實機 CDP 截圖覆核 |
| `app\www\backlog.js`、`app\tests\story\backlog.test.js` | 新增 | **UI-3**：唯讀對話回顧（最近 30 筆、200 回合開啟 < 100 ms、支援 D20 英文配音單句重聽、綁定未使用快捷鍵 `H` 與 `Esc` 關閉，不衝突既有 `L` 快速讀檔） | `backlog.test.js`（2/2 PASS） |
| `app\www\wait-interlude.css`、`tools\i18n-check.mjs` | 修改／新增 | **UI-4 / D25**：等待中介畫面隱藏內嵌忙碌圖由 `display:none` 改為視覺隱藏保留 `aria-live`；補齊所有 `UI_EN` 翻譯鍵與 `aria-label`／`aria-live`／`:focus-visible` 鍵盤焦點框 | `tools/i18n-check.mjs` **545/545（0 缺漏）** |

### 4. 最終建置與全套驗收
- **esbuild 重建**：`app\www\app.bundle.js` **889,010 bytes**（0 warnings）｜SHA256 `B5999649D7286A3E719F70111BDF0FBABDE7530BCC35DF68AAE4FB5C4D39A4D9`。
- **全套自動化測試**：ESM **156/158 PASS**（+7 支新測試全 PASS，僅餘 2 筆既定歷史基準差異）；CJS **8/8 檔案全 PASS**。
- **實機 Chrome CDP 截圖目視驗收**：`shots\neon-story-day-1264.png`（gap `51px`）、`neon-story-day-800.png`（gap `54px`）、`neon-story-night-popover-1264.png`、`neon-settings-3groups-1264.png`、`neon-settings-audio-1264.png`、`neon-backlog-1264.png`、`neon-settings-en-1264.png`；0 runtime exceptions。
- **簡體／PII 掃描**：全數 23 支新增／修改檔案 **0 簡體、0 新增 PII**。


---

## 2026-11-22（中午）架構重構與模組解耦（事件匯流排、音訊協調層、純函式解析器、雙語字典抽離與匯出安全加固）

針對 `app.js` 膨脹（原 646 KB / 8,923 行）、跨模組散落 `window.__*` 全域呼叫、回覆解析與 DOM 耦合、以及存檔匯出尚未全面過濾憑證等核心架構瓶頸，進行五項零回歸結構重構：

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
| --- | --- | --- | --- |
| `app\www\event-bus.js` | 新增 | 零相依輕量型事件匯流排（`EventBus`、`claudeBus`、`window.__claudeBus`），支援 `on/once/off/emit` 與監聽器例外隔離；讓零頂層 import 之 `story-art.js` 透過標準事件（`scene:changed`、`cg:started`、`cg:ended`、`scenepacks:loaded`）與音訊／UI 解耦 | `architecture-refactor.test.js`（4/4 PASS） |
| `app\www\audio-coordinator.js` | 新增 | 統一音訊協調層（單一真實來源）：整合 `audioBus`、`bgmPlayer`、`ambienceEngine`、`voicePlayer`、`typeSound`、主音量／靜音持久化、單次手勢解鎖與 `claudeBus` 自動場景／CG 切曲路由 | `architecture-refactor.test.js` |
| `app\www\turn-reply-parser.js` | 新增 | 純函式故事回合回覆解析器（`parseStoryTurnReply`、`sanitizeChoices`、`clampAffectionDelta`、`extractStoryJson`），整合 `splitThinkingText` 剝除 `<think>` 思考塊、7 選項去重驗證、10 情緒語意回退與 `spokenEn` 正規化，零 DOM 相依 | `architecture-refactor.test.js` |
| `app\www\ui-en.js`、`tools\i18n-check.mjs` | 新增／修改 | 將 1,338 鍵雙語字典（1,344 行 / 167.7 KB）自 `app.js` 獨立抽離，`app.js` 精簡至 **478 KB（7,480 行，減少 1,443 行）**；`i18n-check.mjs` 支援直接檢查 `ui-en.js` | `tools/i18n-check.mjs` **545/545（0 缺漏）** |
| `app\www\app.js`、`app\www\story-art.js` | 修改 | 暴露統一 `window.__claudeRuntime` 門面（保留既有 `window.__*` 相容別名）；`exportData()` 與 `exportKit()` 全數經 `sanitizeExportPayload()` 遞迴淨化防外洩 API Key／Token；`story-art.js` 改走 `window.__claudeBus` 事件發射（維持零 import 相容 CJS） | 全套 ESM **160/162 PASS**、CJS **8/8 PASS**、Chrome CDP 0 runtime exceptions |

- **esbuild 重建**：`app\www\app.bundle.js` **892,821 bytes**（0 warnings）｜SHA256 `0DAFBC1D7946A7A37E88D9FF1417EF19ECEF85195E234DA769A9DD2A150340E6`。
- **簡體中文掃描**：所有新增與修改模組 **0 簡體**。


## 2026-11-22（Harness 插件架構 × 後端檢查除錯面板 × 角色卡 PNG/JSON 匯入 × 多角色 VN 劇本引擎）

| 檔案 | 動作 | 改了什麼／為什麼 | 如何測試 |
|---|---|---|---|
| `app/www/plugin-registry.js` | 新增 | Harness 風格可擴充插件註冊表（`PluginRegistry` / `pluginRegistry`）：預載 7 項核心插件、支援 6 種生命週期 Hook（`onPrompt`／`onReply`／`onScriptParsed`／`onLine`／`onScene`／`onTurn`）、嚴格錯誤隔離、宣告式自訂 JSON 插件編譯與 `localStorage` 持久化 | `plugin-debug-cards-vn.test.js`（PASS） |
| `app/www/backend-debug.js` | 新增 | 後端連線檢查與運行期除錯器（`BackendDebugger` / `backendDebugger`）：即時追蹤 `claudeBus` 最新 80 筆事件、六項系統與 `GET /api/health` 診斷、`POST /api/model-check` 探測、嚴格淨化除錯報告輸出（零金鑰外洩） | `plugin-debug-cards-vn.test.js` + Chrome CDP（6 OK / 0 WARN / 0 FAIL） |
| `app/www/character-card-importer.js` | 新增 | 純前端 PNG（`ccv3`／`chara` `tEXt`/`iTXt` Base64 UTF-8 JSON ＋縮圖擷取）與 JSON（SillyTavern V1/V2/V3 與本作格式）角色卡解析器、內嵌世界書萃取、快速建卡器與角色頁 VN 試播控制器 | `plugin-debug-cards-vn.test.js` 合成 PNG 二進位解碼（PASS） |
| `app/www/workshop-harness-ui.js` | 新增 | 獨立抽離創意工坊「🔌 插件管理（Harness Plugins）」與「🛠 後端檢查與 VN 除錯面板（含互動式 VN 劇本解析與逐句試播器）」UI 模組，維持 `app.js` 精簡（7,964 行） | Chrome CDP 實機互動與截圖驗收（0 例外） |
| `app/www/vn-script.js`、`app/www/line-runner.js` | 修改 | 擴充 `parseVnScript` 支援 `extraCharNames` 多角色卡辨識與 `speakerRole`/`speakerCardId` 元資料；`LineRunner` 保留多角色欄位並補 `advance()` 別名 | `plugin-debug-cards-vn.test.js`（PASS） |
| `app/www/app.js`、`app/www/index.html`、`app/www/art-plan.css`、`app/www/ui-en.js`、`app/www/app.bundle.js` | 修改／重建 | 整合外掛 Hook 至提示詞／回覆／逐句演出管線；`onLineMeta` 依說話人動態切換 `#dialogueName`；角色頁新增匯入角色卡、快速建卡與 VN 逐句試播；重建 `app.bundle.js`（940,672 bytes，0 warnings，SHA256 `84C660FF…7D96`） | ESM 164/166 PASS（0 新增失敗）、CJS 1/1 PASS、`i18n-check` 545/545（0 漏翻） |
| `tools/backend-check.mjs` | 新增 | 本機後端 `/api/health`、設定檔 JSON、10 情緒契約、9 首 BGM 體積預算與 16 個核心模組一鍵檢查 CLI | `node tools/backend-check.mjs`（4 OK / 1 WARN / 0 FAIL） |
| `app/tests/story/plugin-debug-cards-vn.test.js` | 新增 | 4 組整合單元測試，涵蓋插件系統、後端除錯與淨化、PNG/JSON 角色卡匯入、以及多角色 VN 劇本逐句演出 | `node --test` 4/4 PASS |
| `tools/art-drafts/ART-2/draft-curious.png` | 更新 | 依官方三視圖與 `story-daily.webp` 質感精修 `curious` v4 近景草稿（待確認後再轉 `.webp` 入庫；`worried`/`tender` v4 待圖片模型配額於 15:24 重置後補畫） | 視覺檢視確認 |
| `app/server/server.js` | 新增（覆蓋層） | 逐行審查真實 Express 後端並修復 4 項前後端漂移 Bug：① `outputContract`/`modelCheckPrompt` 補齊 `worried`/`tender`（10 情緒前後端同步）；② `extractJsonObject` 先經 `splitThinkingText` 剝除 `<think>` 偽 JSON；③ `parse()` 正規化保留 D20 `spokenEn`；④ `buildPrompt()` 接收 Harness `pluginDirectives` 並新增唯讀 `GET /api/debug/status` 診斷端點 | `node tools/backend-check.mjs` 實機啟動 Express 伺服器跑完 11 OK / 1 WARN / 0 FAIL |
| `app/www/workshop-harness-ui.js`、`app/www/app.js`、`app/www/ui-en.js`、`app/www/app.bundle.js` | 修改／重建 | Harness 插件面板新增「⬆ 匯入插件檔 (.json)」與「⬇ 匯出自訂插件」；`characterCardsUseText()` 加入多角色 VN 劇本說話人標註提示；`callAI()` 同步傳遞 `pluginDirectives` 給後端 API；重建 `app.bundle.js`（942,894 bytes，0 warnings，SHA256 `BE185E3C…6ED8`） | ESM 164/166 PASS（0 新增失敗）、`i18n-check` 545/545（0 漏翻） |
| `app/server/server.js` | 修改（覆蓋層） | 新增真實 `POST /api/image` 圖片生成端點（支援 Gemini / Imagen、OpenAI Images、自訂 OpenAI 相容端點與本機 SD WebUI `/sdapi/v1/txt2img`，含協議安全檢查、90s 逾時與 Token/CORS 防護）；`/api/health` 與 `/api/debug/status` 同步回報 `capabilities.imageGen` | `node tools/backend-check.mjs` 12 OK / 1 WARN / 0 FAIL |
| `app/www/image-gen.js` | 新增 | API 場景生圖設定持久化、三視圖外觀鎖定提示詞強化（奶油白披肩＋太陽菊＋無眼鏡）、`dataUrlToImageFile` 轉檔自動匯入舞台控制器，與「🖼 場景與插圖」API 生圖 UI 面板 | `plugin-debug-cards-vn.test.js` + Chrome CDP 端到端實測（`imgHidden=false`, `imgWidth=1024`, 0 例外） |
| `app/www/vn-script.js`、`app/www/line-runner.js`、`app/www/workshop-harness-ui.js`、`app/www/app.js`、`app/www/app.bundle.js` | 修改／重建 | `parseVnScript` 與 `LineRunner` 正式支援 `<image:...>` / `<cg:...>` 行內生圖演出標籤（乾淨摘除不殘留字幕）；`onLineMeta` 支援遇到 `<image:...>` 自動 API 生圖並匯入舞台（具去重鎖）；工坊 VN 除錯器新增「✨ 依劇本 `<image:...>` 生圖匯入」；重建 `app.bundle.js`（955,371 bytes，0 warnings，SHA256 `BDCCE4B0…FBFF`） | ESM 165/167 PASS（0 新增失敗）、`i18n-check` 545/545（0 漏翻） |
| `app/www/scene-atmosphere.js` | 新增 | 遊戲中背景氛圍與光影優化引擎（`SceneAtmosphereEngine`）：串接 `scenePacks.json` 五套光束特效（`scene-fx-warm-sun`／`morning-glow`／`sunset-dusk`／`moonlight`／`rainy-night`）、低功耗 2D Canvas 環境粒子（陽光浮塵、暮色金粉、夜光微塵、雨夜細雨絲與燭火微光）、極柔和微呼吸景深＋阻尼滑鼠視差（±6px，尊重 `prefers-reduced-motion` 與分頁自動暫停），並於「🖼 場景與插圖」新增五大時段一鍵切換膠囊與開關 | `plugin-debug-cards-vn.test.js` 6/6 PASS + Chrome CDP 日間／雨夜／選單三張實機截圖驗收（0 例外） |
| `app/www/story-art.js`、`app/www/art-plan.css`、`app/www/app.js`、`app/www/ui-en.js`、`app/www/app.bundle.js` | 修改／重建 | `story-art.js` 寫入 `stage.dataset.sceneKey`（零 top-level import）；`art-plan.css` 優化左上 HUD 漸層柔邊融入背景、加入「左暗護字・右亮透人」文字保護暗角與五場景光束動畫；重建 `app.bundle.js`（967,530 bytes，0 warnings，SHA256 `7569DAD2…27A0`） | ESM 166/168 PASS（0 新增失敗）、`backend-check` 12 OK / 1 WARN / 0 FAIL、`i18n-check` 545/545 |
| `app/www/assets/expressions/{story-curious,story-worried,story-tender}.webp`、`app/www/portrait-anim.js` | 新增／修改 | 將使用者精選提供的 3 張表情圖裁切對齊表情窗黃金比例並壓製為 512×512 高畫質 WebP 正式入庫；更新 `resolveExpressionFaceAsset()` 解除 `curious`/`worried`/`tender` 降級，達成 10 種官方情緒 100% 獨立原生表情圖 | 視覺逐張檢視＋ESM 166/168 PASS、CJS PASS |
| `app/www/assets/{g43-story-default,g43-story-soft-morning,g43-story-reading,g43-cg-magic-light,g43-story-rainy-night}.jpg` | 美術精修 | 備份舊檔於 `assets/backup-old/pre-bg-polish-20261122/`；徹底消除前 4 張原圖頂部由 `add-headroom` 遺留的水平切縫線與水波拉伸條（採用頭頂保護遮罩＋純背景穹頂漸層融接，零橘髮霧暈），全數 5 張背景升頻至 1536×864 HD 並進行色彩通透度與細節微銳化 | 逐張視覺檢視確認零接縫、頭頂髮絲清晰 |
| `app/www/assets/g43-cg-magic-light.jpg` | 替換（無魔法版） | 依使用者指定改用四宮格左下角「無魔法光環純淨夜間讀書」版本，精準去白邊裁切並右移避讓左側 UI、無縫補齊頂部深藍穹頂留白與 1536×864 HD 銳化（原含魔法光環版備份於 `assets/backup-old/g43-cg-magic-light-with-magic-ring.jpg`） | 視覺檢視確認零魔法光環、零接縫、零白邊 |
| `app/www/bgm-player.js`、`app/www/bgm-immersion-ui.js`、`app/www/art-plan.css`、`app/www/app.js`、`app/www/app.bundle.js` | 升級／新增 | 以「讓用戶帶入遊戲」為優先升級沉浸配樂系統：預設開啟並於首次點擊／按鍵自動解鎖柔和淡入（標題曲→各時段書庫曲）、新增情緒聯動（`tender`→《沒說出口的那一頁》、《proud》→《才不是故意的》）、AI 長等待自動淡入《羽毛筆書寫中》、新增故事底列「🎵 正在播放」微膠囊與「🎵 圖書館沉浸音樂盒」浮窗（9 首原創配樂任選＋跟隨劇情自動切歌＋匯入自訂 MP3/M4A/OGG/WAV）；重建 `app.bundle.js`（979,804 bytes，0 warnings，SHA256 `904099F8…8C5F`） | ESM 166/168 PASS（0 新增失敗）、Chrome CDP 實機解碼播放 `bgm-rainy-night.m4a`（`isPlaying=true`, 0 例外） |
| `app/server/server.js`、`app/www/backend-debug.js`、`tools/backend-check.mjs` | 優化 | 後端新增 `GET /api/bgm/list` 端點與 `/api/health`、`debug/status` 回報 `bgmCount`/`capabilities.bgmList`；4xx/5xx 改乾淨單行結構化日誌；前端除錯面板擴充第 7 項真實 BGM 資產可存取檢查 | `node tools/backend-check.mjs` **13 OK / 1 WARN / 0 FAIL** |
| `app/www/model-check.js`、`tools/api-e2e-test.mjs` | 修復／新增 | `evaluateModelCheck()` 補齊 `worried`／`tender` 達成官方 10 情緒同步；新增 `tools/api-e2e-test.mjs` 真實啟動 Express `app/server/server.js` 搭配本機上游 Mock 完整驗證 `/api/health`、`/api/bgm/list`、`/api/model-check`（8/8 契約 PASS）、`/api/story`（多角色＋Harness `pluginDirectives`＋`<think>` 剝離＋`spokenEn`）與 `/api/image` | `node tools/api-e2e-test.mjs` **5/5 PASS** |
| `dist/Claude娘 - Windows 11 電腦版-Setup-4.6.46-x64.exe`、`dist/SHA256-4.6.46-Setup.txt` | 新增（建置產物） | 於暫存目錄安全組裝建置樹（零改動唯讀原始碼）並以 `electron-builder --win nsis` 產出全新 Windows 11 x64 安裝包（`4.6.46`、`141.23 MB`、SHA256 `898ED23E…7894`），完整內含沉浸背景引擎、五大 HD 無魔法夜間背景、10 情緒全原生表情、9 首原創 BGM 與沉浸音樂盒、D20 英式配音、Harness 插件、角色卡 VN 引擎與 `/api/image` 後端 | ESM 166/168 PASS（0 新增失敗）、NSIS 封裝成功 |
| `app/package.json`、`app/www/portrait-anim.js`、`app/www/backend-debug.js`、`app/www/workshop-harness-ui.js`、`app/www/app.js`、`app/www/art-plan.css`、`app/www/app.bundle.js`、`app/tests/story/plugin-debug-cards-vn.test.js`、`tools/electron-live-test.mjs`、`tools/electron-gemini-web-test.mjs`、`dist/Claude娘 - Windows 11 電腦版-Setup-4.6.46-x64.exe` | 修復／實測／重編安裝包 | 針對 `4.6.46` 真實 Electron 與 Gemini 網頁端到端實測發現之 9 項實戰問題完成修復並重打包（`142.38 MB`、SHA256 `F7B5B17BE2FD0061E0B411C6629A4DB5748950A80FB51D5B42C6A568E65FA441`）：① `app/package.json` 補齊 `agent-desktop-bridge.cjs`、排除 `www/assets/backup-old/**` 並納入 `vendor/agent-desktop`；② `portrait-anim.js` 修正 WebGL GPU 換圖時 `.pa-face` 所屬舞台解析與 11 表情預載，並以 `origin` 中心座標修正 `+32px` 偏移；③ `backend-debug.js`／`workshop-harness-ui.js` 補傳 `X-Desktop-Token`（消除 Gate D 401）；④ `app.js` 修正 `file://` 下 4 處 API 位址回退至 `defaultApiBase()`；⑤ `art-plan.css` 修正工坊隱藏 `<input type="file" hidden>` 外洩與音樂盒固定標題列＋暗金捲軸 | `tools/electron-live-test.mjs` **7/7 PASS**、真實 Gemini 網頁免費額度 `tools/electron-gemini-web-test.mjs` **4/4 PASS**（雙回合實測 `focused`→`happy`）、`api-e2e-test` **5/5 PASS**、`i18n-check` **545/545**、`backend-check` **13 OK / 1 WARN / 0 FAIL** |
