# measure-after.md — 改版後構圖與留白重測紀錄

- 量測時間：2026-11-29T08:25:00.090Z
- 量測工具：`tools/galgame-measure.mjs --tag read3var2`
- 除錯疊線圖：`tools/galgame-verify/measure-read3var2-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | 2304×1296 | 13.58% | 13.58% | 67.43% | 63.41% / 35.34% / 71.27% / 49.46% | 51.46% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 2304×1296 | 13.58% | 13.58% | 67.43% | 63.41% / 35.34% / 71.27% / 49.46% | 51.46% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1376×768 | 10.55% | 10.55% | 54.94% | 54.94% / 37.5% / 54.94% / 37.5% | 39.5% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1376×768 | 10.55% | 10.55% | 54.94% | 54.94% / 37.5% / 54.94% / 37.5% | 39.5% |

- **四時段原生臉中心 `x%` 跨度漂移**：`12.49` 個百分點（最小值 54.94% ～ 最大值 67.43%）。
