# measure-after.md — 改版後構圖與留白重測紀錄

- 量測時間：2026-11-28T11:22:57.732Z
- 量測工具：`tools/galgame-measure.mjs --tag candidate`
- 除錯疊線圖：`tools/galgame-verify/measure-candidate-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | null×null | null% | null% | null% | null% / null% / null% / null% | null% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 1680×945 | 0% | 0% | 61.81% | 55.77% / 25.08% / 65.89% / 28.36% | 30.36% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1680×945 | 0% | 0% | 63.38% | 56.61% / 29.63% / 65.77% / 29.63% | 31.63% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1680×945 | 0% | 0% | 61.57% | 56.31% / 25.82% / 65.77% / 29.63% | 31.63% |

- **四時段原生臉中心 `x%` 跨度漂移**：`63.38` 個百分點（最小值 0% ～ 最大值 63.38%）。
