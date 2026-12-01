# RELEASE NOTES — v4.6.63

## 本次變更（相對 4.6.62）

- **名字框視覺修正**：名牌移至對話框最左側（left: 24px、top: -18px），不再擋到第一行文字；向日葵太陽保留並調整為 16px、置於文字前方；移除名字文字底線（`inset 0 -2px 0`）。
- **自訂角色入口**：選角大廳按鈕更名為「角色界面」；開局頁與設定頁（`#heroineSwitcherOpenGalleryBtn`／`#settingsHeroineSelectBtn`／`#openingHeroineGalleryBtn`）皆可開啟選角大廳。
- **品牌標題**：移除品牌文字前的 ✦ 圖標。
- 視覺清理契約鎖定：`ui-cleanup.test.js`（225/225）。

## 驗證

- ESM **225/225**、custom-portrait＋bridge **12/12**
- i18n **545／missingCount 0**
- scan3 `TOTAL ISSUES=0`
- 瀏覽器實測：名字框太陽保留、底線消失、名牌靠左不擋文字；選角大廳「正宮」0、王冠 0；自訂角色開啟空白表單
- 後端檢查：13 OK / 1 WARN / 0 FAIL
- `app.asar` 1,376 筆，含 bundle、`multi-char-system.js`、`claude-editorial.css`、15 首 M4A 與授權檔

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.63-x64.exe`
- 186,516,463 bytes
- SHA256 `862B129ABA2F4CE1EEF514CA57E6C9AF2EC3FCEDB927C2D6B43A15DE774FB87F`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- 漂移／臉座標指標對插畫風格不可靠，屬量測工具限制。
