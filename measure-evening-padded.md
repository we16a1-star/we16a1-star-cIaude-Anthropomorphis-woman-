# measure-after.md — 改版後構圖與留白重測紀錄

- 量測時間：2026-11-28T13:18:47.417Z
- 量測工具：`tools/galgame-measure.mjs --tag evening-padded`
- 除錯疊線圖：`tools/galgame-verify/measure-evening-padded-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | null×null | null% | null% | null% | null% / null% / null% / null% | null% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 1680×945 | 23.07% | 23.07% | 62.04% | 54.76% / 42.01% / 68.93% / 45.29% | 47.29% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1680×945 | 12.8% | 12.8% | 62.19% | 57.14% / 31.11% / 65.42% / 34.29% | 36.29% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1680×945 | 23.17% | 23.17% | 61.29% | 53.1% / 42.65% / 65.54% / 45.29% | 47.29% |

- **四時段原生臉中心 `x%` 跨度漂移**：`62.19` 個百分點（最小值 0% ～ 最大值 62.19%）。
