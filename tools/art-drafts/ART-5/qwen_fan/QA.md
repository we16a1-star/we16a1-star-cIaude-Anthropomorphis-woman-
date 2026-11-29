# 千問娘（`qwen_fan`）美術草稿與轉檔 QA 報告

- **檢核時間**：2026-11-27（雙重門檻回歸複驗通過）
- **產出狀況**：**5 / 5 全數完成**（`face-story-daily`、`face-happy`、`face-story-shy`、`face-surprised`、`stage-full`）
- **Visual QA（`cutout-qa-qwen_fan.png`）**：**全數 `PASS`（`187,758` bytes 透明舞台 WebP ＋ 4 張 `256×256` WebP 表情入庫）**
  - `stage-full`：**PASS**（頭頂留白 8.7%；素白寶藍雲紋長裙、裙襬襯裙、白手套、貝雷帽白邊與珍珠手提包 100% 零穿孔，青花山水摺扇與髮絲外緣去背乾淨，無眼鏡、無獸耳）。
  - `story-daily` / `happy` / `story-shy` / `surprised`：**4 / 4 PASS**（特徵與神態均清晰自然、無眼鏡無浮水印；註：`surprised` 持扇右手未戴白手套，畫質自然無異常故放行）。
