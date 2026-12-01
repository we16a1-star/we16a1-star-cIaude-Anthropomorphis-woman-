# RELEASE NOTES — v4.6.62

## 本次變更（相對 4.6.61）

- **選角入口收回開局與設定**：移除故事畫面 HUD 的快速列「👑 選角」、「👑 Galgame 選角大廳」入口；選角仍保留在開局頁與設定頁。
- **清除「正宮」文字與王冠圖標**：女主角標籤、描述、提示與按鈕改為中性的「預設女主／官方預設女主」，移除所有 👑、🌻 前綴圖標。
- **名字框太陽保留、文字底線移除**：名牌向日葵徽章維持不變，去掉 `#dialogueName` 的 `inset 0 -2px 0` 底線。
- **自訂角色獨立入口**：選角大廳的「GLM娘自訂建卡」改為「＋ 自訂角色」，開啟空白角色卡表單（清空人設、首則訊息與頭像），不再帶入 GLM 人設與圖片；GLM娘仍為可選預設角色之一。
- **選角主視覺**：選角大廳頂部新增既有素材 `assets/ai-girls/ai-girls-group-banner.jpg` 的群像合照橫幅（七位角色），下方八張可點角色卡完全保留；實測八張卡皆正常載入。
- 新增 `app/tests/story/ui-cleanup.test.js` 鎖定上述視覺契約。

## 驗證

- ESM **225/225**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- 瀏覽器實測：故事 HUD 無選角鈕；選角大廳「正宮」0 次、王冠 0 次；「＋ 自訂角色」開啟空白表單（名稱／首訊／頭像皆空）
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,376 筆，含 bundle、`multi-char-system.js`、`claude-editorial.css`、15 首 M4A 與授權檔

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.62-x64.exe`
- 186,515,830 bytes
- SHA256 `3121B5D91077CF5BFD542C5507A0EF103E47614807A79799283E63FE69DEE985`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
