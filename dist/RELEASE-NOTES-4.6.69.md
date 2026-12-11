# 《Claude娘的圖書館》v4.6.69 更新說明

## 亮點更新

### 1. 各角色專屬介面風格與動態環境粒子（對齊 B 站 AI 娘角色視覺識別）
- **獨立名牌紋章與對話框風格**：為 `GPT娘`（銀白中國結）、`GPT Astra`（星環軌道）、`Gemini娘`（右粉左金異色瞳四角星）、`Grok娘`（哥德黑金酒紅 X 雙刃戰斧）、`DeepSeek娘`（深海藍鯨＋女僕蕾絲虛線框）、`千問娘`（青花山水摺扇）、`Kimi娘`（三稜鏡彩虹光譜＋五線譜紋理）、`GLM娘`（星夜古金 Z 字星圖）換上專屬 inline SVG 名牌紋章，並延伸主題至好感度進度條、等待幕、自由輸入按鈕、故事選單與音樂鑑賞室；`Claude娘` 維持經典暖金向日葵書庫風格。
- **GPT Astra 專屬粒子**：`scene-atmosphere.js` 新增 `astra-orbit` 星軌金紫粒子，切換為 GPT Astra 形態或選用 Astra 模型時即時連動切換。

### 2. 全 8 位內建女主故事內換裝衣櫥 × AI 劇本著裝同步 × 生圖鎖定
- **統一衣櫥註冊表（`HEROINE_WARDROBE`）**：將全 8 位角色的預設正裝、互動去背差分、主題背景 CG 與 14 套三視圖換裝設定稿全數對應整合（含 `GLM娘` 夏日白水手服無眼鏡版 `mentionsGlasses: false`）。
- **劇情與生圖雙向連動**：故事選單 `#storyWardrobeBox` 依目前角色動態顯示完整衣櫥與三視圖預覽條（可一鍵在燈箱檢視）；換裝後自動同步注入 AI 劇情著裝指示，並動態更新情境生圖外觀鎖定與眼鏡負向詞處理。

### 3. 角色專屬配樂重編與新增第 26 首《星環天穹（GPT Astra）》
- **新增離線合成樂器**：`render-bgm.mjs` 新增古箏（`guzheng`）、中國竹笛（`dizi`）與大鍵琴（`harpsichord`）。
- **7 首既有角色曲升級＋1 首全新專屬曲**：重編 `千問娘`（竹笛＋古箏江南國風）、`Grok娘`（大鍵琴哥德圓舞曲）、`Gemini娘`（118 BPM 哈基米元氣跳躍感）、`DeepSeek娘`（深海大提琴鋪底＋思考鏈木琴）、`GPT娘`（竹笛＋古箏白龍雲紋）、`Kimi娘`、`GLM娘`，並新增第 26 首 `bgm-heroine-gpt-astra.m4a`（《星環天穹（GPT Astra）》）。
- **體積與校驗**：26 首 `.m4a` 總計 `26.59 MB`（`27,877,400 bytes <= 30 MB` 預算），`BGM-CREDITS.txt` 已更新完整 SHA256。

---

## 安裝檔驗證資訊
- 檔名：`Claude娘 - Windows 11 電腦版-Setup-4.6.69-x64.exe`
- 大小：`196,681,363` bytes（`187.57 MB`）
- SHA256：`47B3D65DE879C8CB2AC7CC2092FAA96EDE0F676A5CE1470A9BBB1F062A852254`
- `app.asar`：`1,436` 筆資產，內嵌 `app.bundle.js`（`1,067,709` bytes，SHA256 `FDFF61DD7EE8A7387EFF994F150931F293AD58400AA7F6CB3F6D1FB46E8F7A42`）
