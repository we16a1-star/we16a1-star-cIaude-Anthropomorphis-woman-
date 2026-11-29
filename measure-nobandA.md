# measure-after.md — 改版後構圖與留白重測紀錄

- 量測時間：2026-11-28T14:47:39.595Z
- 量測工具：`tools/galgame-measure.mjs --tag nobandA`
- 除錯疊線圖：`tools/galgame-verify/measure-nobandA-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | null×null | null% | null% | null% | null% / null% / null% / null% | null% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 1680×945 | 2.33% | 2.33% | 61.89% | 55.83% / 34.07% / 66.43% / 37.25% | 39.25% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1680×945 | 2.12% | 2.12% | 61.4% | 56.13% / 38.94% / 67.74% / 38.94% | 40.94% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1680×945 | 2.54% | 2.54% | 61.62% | 55.48% / 34.81% / 65.6% / 38.1% | 40.1% |

- **四時段原生臉中心 `x%` 跨度漂移**：`61.89` 個百分點（最小值 0% ～ 最大值 61.89%）。
