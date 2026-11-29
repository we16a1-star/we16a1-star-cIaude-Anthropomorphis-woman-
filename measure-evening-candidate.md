# measure-after.md — 改版後構圖與留白重測紀錄

- 量測時間：2026-11-28T13:18:23.463Z
- 量測工具：`tools/galgame-measure.mjs --tag evening-candidate`
- 除錯疊線圖：`tools/galgame-verify/measure-evening-candidate-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | 2304×1296 | 13.35% | 12.58% | 67.64% | 63.19% / 35.03% / 71.79% / 50% | 52% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 1680×945 | 12.8% | 12.8% | 61.96% | 55.71% / 34.07% / 67.8% / 37.67% | 39.67% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1680×945 | 0% | 0% | 62.92% | 57.14% / 25.4% / 65.42% / 25.4% | 27.4% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1680×945 | 12.7% | 12.7% | 61.62% | 55.48% / 34.81% / 65.6% / 38.1% | 40.1% |

- **四時段原生臉中心 `x%` 跨度漂移**：`6.02` 個百分點（最小值 61.62% ～ 最大值 67.64%）。
