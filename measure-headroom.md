# measure-after.md — 改版後構圖與留白重測紀錄

- 量測時間：2026-11-28T23:52:24.356Z
- 量測工具：`tools/galgame-measure.mjs --tag headroom`
- 除錯疊線圖：`tools/galgame-verify/measure-headroom-overlay.png`

## 1. 四張核心故事場景圖實測數值

| 場景鍵 (`data-art`) | 檔名 | 解析度 | 髮絲最上緣 y% | 頭頂含髮飾距上緣 % | 臉中心 x% | 臉部矩形 (left / top / right / chinY%) | 臉部保護線 (chinY+2%) |
|---|---|---:|---:|---:|---:|---|---:|
| `default` (白天 (default)) | `g43-story-default.jpg` | 2304×1296 | 13.35% | 12.58% | 67.64% | 63.19% / 35.03% / 71.79% / 50% | 52% |
| `soft-morning` (晨光 (soft-morning)) | `g43-story-soft-morning.jpg` | 1680×945 | 0% | 0% | 62.85% | 56.43% / 25.82% / 67.02% / 29.21% | 31.21% |
| `evening-reading` (傍晚 (evening-reading)) | `g43-story-reading.jpg` | 1680×945 | 0% | 0% | 62.09% | 57.02% / 21.8% / 65.42% / 25.4% | 27.4% |
| `night` (夜間無魔法 (night)) | `g43-cg-magic-light.jpg` | 1680×945 | 6.35% | 0% | 61.41% | 56.67% / 35.56% / 66.13% / 52.17% | 54.17% |

- **四時段原生臉中心 `x%` 跨度漂移**：`6.23` 個百分點（最小值 61.41% ～ 最大值 67.64%）。
