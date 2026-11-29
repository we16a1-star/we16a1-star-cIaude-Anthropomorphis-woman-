# measure-after.md — 改版後構圖與留白重測紀錄

- 量測時間：2026-11-29T00:53:16.420Z
- 量測工具：`tools/galgame-measure.mjs --tag gfcheck2`
- 除錯疊線圖：`tools/galgame-verify/measure-gfcheck2-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | 2304×1296 | 13.58% | 13.58% | 67.64% | 63.19% / 35.03% / 71.79% / 50% | 52% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 1376×768 | 16.02% | 16.02% | 58.52% | 55.01% / 27.99% / 63.3% / 45.44% | 47.44% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1376×768 | 14.32% | 14.32% | 79.61% | 77.76% / 59.64% / 80.52% / 69.01% | 71.01% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1376×768 | 20.83% | 20.83% | 75.25% | 73.18% / 60.29% / 76.82% / 61.98% | 63.98% |

- **四時段原生臉中心 `x%` 跨度漂移**：`21.09` 個百分點（最小值 58.52% ～ 最大值 79.61%）。
