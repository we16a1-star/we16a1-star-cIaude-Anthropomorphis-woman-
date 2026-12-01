# RELEASE NOTES — v4.6.61

## 本次變更（相對 4.6.60）

- **特殊信件機率可在角色卡調整**：設定／角色頁「編輯角色卡」新增「特殊信件機率」下拉：不觸發（0%）、1%（預設）、5%、10%、25%。偏好隨角色卡與存檔保存；觸發時以目前生效的角色卡為準，舊設定仍沿用 1%。
- **等待畫面角色判定**：思考圖是 Claude 專用素材；且思考圖與場景插圖都是「人物＋完整背景」構圖，疊兩層會出現兩個人物與背景違和。改成**只用同一張圖當前景＋模糊背景**：Claude 單獨演出用思考圖，其他角色用目前場景插圖；沒有角色相符插圖時只保留暗色漸層與字幕，不顯示任何人物。Runtime 實測前景與背景同源（`art.src === bg.src`）。
- **後端註解補齊**：`app/server/server.js` 新增 30 處模組／函式／路由說明（服務職責、帳號代號與金鑰、逾時與錯誤正規化、提示詞組裝順序、JSON 契約驗證、各 AI 供應商適配器、SSRF 防護、生圖流程、API 路由），純註解不改行為。
- HUD 仍預設保留，是否於演出時自動收起維持在設定 →「畫面與 CG」控制。

## 驗證

- ESM **222/222**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,376 筆，含 `anthropic-letter.js`、`story-immersion.js`、`wait-interlude.js`、15 首 M4A、BGM-CREDITS 與兩份 agent-desktop 授權檔；不含 cinematic 開關、backup-old 排除

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.61-x64.exe`
- 186,515,997 bytes
- SHA256 `29DB08213DDF5E6A8DB1F753A287D2F43A27470A4DE825D15C7FEF59412B05F2`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
