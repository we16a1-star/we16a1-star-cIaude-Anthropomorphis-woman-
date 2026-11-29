# measure-after.md — 改版後構圖與留白重測紀錄

- 量測時間：2026-11-28T23:57:57.677Z
- 量測工具：`tools/galgame-measure.mjs --tag filled`
- 除錯疊線圖：`tools/galgame-verify/measure-filled-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | null×null | null% | null% | null% | null% / null% / null% / null% | null% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 1680×945 | 0% | 0% | 62.9% | 56.73% / 34.92% / 67.32% / 37.67% | 39.67% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1680×945 | 0% | 0% | 62.19% | 57.14% / 31.11% / 65.42% / 34.29% | 36.29% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1680×945 | 17.46% | 12.06% | 61.33% | 56.79% / 43.49% / 66.07% / 59.79% | 61.79% |

- **四時段原生臉中心 `x%` 跨度漂移**：`62.9` 個百分點（最小值 0% ～ 最大值 62.9%）。
