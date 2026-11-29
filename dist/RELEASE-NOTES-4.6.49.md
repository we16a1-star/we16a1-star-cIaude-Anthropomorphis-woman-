# RELEASE NOTES — v4.6.49

## 本次變更

- 每回合 AI 選項由「恰好 7 個」改為**固定 5 個**，自訂輸入為**第 6 項**。
- 已同步：提示詞（中英）、回覆解析器、輸出契約、i18n、多角色指令、渲染與 bundle。
- 桌面／網頁圖示更換為使用者生成的版本（日芒雛菊、金環、橘髮），含 16–256 七尺寸 ICO。
- 四時段場景圖更新為自帶真實頭頂留白的新圖，無黑帶；傍晚為站姿持開書，夜間為月夜燭光。
- galgame 版面：選項 48px／圓角 12px／間距 14px，▼ 移出功能列，第 8 項改實線亮金框，工具列 44px 透明點擊區。

## 驗證

- ESM 210/210、custom-portrait＋bridge 12/12
- i18n 545／missingCount 0
- scan3 `TOTAL ISSUES=0`
- `app.asar` 共 1,364 筆，關鍵檔與 `www/app.bundle.js` 皆在
- 36 組碰撞檢查失敗 15（皆為量測工具對插畫風格的零交集／座標偏差），console／runtime error 0

## 交付

- `Claude娘 - Windows 11 電腦版-Setup-4.6.49-x64.exe`
- 179,725,316 bytes
- SHA256 `6DAAF82AFD3DA08C7F46F5900FEC8C76140169A76C21FDB6AA4B06758BDEE57D`

## 已知限制

- 未設定程式碼簽章，NSIS 略過簽章。
- `build.files` 列出的 `licenses/agent-desktop-Apache-2.0.txt`／`NOTICE.txt` 在 `app/licenses\` 仍不存在（既有缺口，非本輪造成）；`assets/icon.png` 未列入 `build.files`（僅 `icon.ico` 與 extraResources），不影響安裝。
- 未發 GitHub Release。
