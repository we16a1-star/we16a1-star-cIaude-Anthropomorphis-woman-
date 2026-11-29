# 四場景素材：補頭頂留白版（2026-11-22）

這批圖是從使用者提供的候選圖加工而成，**只補頭頂留白，不動角色、不動構圖、不改遊戲原始碼**。

## 1. 對應表

| 遊戲檔名 | 場景 | 來源檔（`art-new\`） | 原始頭頂 | 加工後頭頂 |
| --- | --- | --- | --- | --- |
| `g43-story-default.jpg` | 白天預設 | `media_1795287142256_d861d0e4.jpg` | 19 px（3.3%） | **76 px（13.2%）** |
| `g43-story-soft-morning.jpg` | 晨光傾聽 | `media_1795286751312_2b49e9a3.jpg` | 37 px（6.4%） | **76 px（13.2%）** |
| `g43-cg-magic-light.jpg` | 夜間微光 | `media_1795286751336_512fae7c.jpg` | 36 px（6.2%） | **76 px（13.2%）** |
| `g43-story-reading.jpg` | 傍晚讀書 | `media_1795286751347_cdbb1c83.jpg` | 18 px（3.1%） | **76 px（13.2%）** |

（另兩張 `g43-story-rainy-night.jpg`、`g43-cg-rainy-night-claude.jpg` 屬雨夜專屬，不在這批四張內。）

## 2. 加工方式（`add-headroom.ps1`）

1. 偵測最上緣 1 px 亮線（JPEG 邊界雜訊），必要時先切掉 2 列。
2. 掃右半 48%–78% 的橘紅髮色，找出髮頂 `top`。
3. `pad = 76 - top`，從**底部**裁掉同高，維持 1024×576 與 16:9。
4. 取左上 46%（純背景）橫向拉滿、模糊，當作頂部留白。
5. 把留白條平均亮度對齊原圖最上緣，避免出現亮帶。
6. 原圖第 0 列橫向拉滿，於留白條底部 20 px 由實到虛疊上去，消除接縫。
7. 頂部加一層很淡的暗角，和 HUD 暗底接續。

參數 `-HeadPx 76`（13.2%）；要更高可改 80（13.9%）。

## 3. 量測

### 幾何（`measure-file.ps1`，x 48%–78%、嚴格橘紅）

| 檔名 | 尺寸 | 頭頂 | 臉中心 |
| --- | --- | --- | --- |
| `g43-story-default.jpg` | 1024×576 | 76 px（13.2%） | (699, 220) = 68%, 38% |
| `g43-story-soft-morning.jpg` | 1024×576 | 76 px（13.2%） | (516, 211) = 50%, 37% |
| `g43-cg-magic-light.jpg` | 1024×576 | 73 px（12.7%） | (556, 203) = 54%, 35% |
| `g43-story-reading.jpg` | 1024×576 | 75 px（13.0%） | (597, 248) = 58%, 43% |

### 進遊戲（`run-matrix.ps1`，preview www）

| 場景 | 尺寸 | headTopPx | headPctOfImage | tone | errors |
| --- | --- | --- | --- | --- | --- |
| day | 1264×781 | 87.1 | 12.7 | warm/warm | 0 |
| morning | 1264×781 | 22.0 | 3.2 | warm/warm | 0 |
| night | 1264×781 | 43.2 | 6.3 | night/night | 0 |
| evening | 1264×781 | 83.0 | 12.1 | warm/warm | 0 |

四種尺寸（1264×781、1024×768、1920×1080、800×600）皆 `errors: 0`，色調分組正確。

## 4. 已知落差：夜間／晨光的 `headPctOfImage` 是誤判

harness 的髮色掃描（`shot-inject.html`）只看「右半部、橘紅、飽和度高」，
**書架的暖木色與晨光的暖窗光也會命中**。夜間圖在 y≈38 就先命中留白條接縫與書架，
晨光圖在 y≈19 命中的是窗外暖光，於是回報 3.2%／6.3%，但畫面實際髮頂在 13%。

也就是說：

- 畫面上玩家看到的頭頂留白 **已經足夠**（可看 `preview-day-1264.png`、`preview-night-1264.png`）。
- `head.clearancePctOfImage` 對暖色背景不可信，這是 **harness 的量測缺陷（建議列 H14）**，
  不是素材缺陷。

建議的 H14 修法：**先讀 `HANDOFF-ANTIGRAVITY.md` 4.3 節**——「以臉為種子做連通區域擴張」
已經實測過，會失敗（暗部頭髮與背景不連通，blob 只有 0–2 px）。四種替代演算法都不行，
真正可行的是 4.4 節的方案 1（每張素材附人工確認的 `headPct`）。

## 5. 安裝（尚未執行）

**目前遊戲裡是另一組**（2026-11-22 04:50 安裝，`add-headroom-final.ps1` 產出），
`art-final\` 這四張**沒有**安裝。要換之前先確認 H14 已處理，否則矩陣會顯示 night 6.3% / morning 3.2%。

```powershell
# 先試跑（不動檔案）
powershell -ExecutionPolicy Bypass -File "$env:TEMP\opencode\artverify\install-art.ps1" `
  -Source "$env:TEMP\opencode\artverify\art-final" -DryRun

# 確認後拿掉 -DryRun；會自動備份到 assets\backup-old\<時間戳>-<檔名>
powershell -ExecutionPolicy Bypass -File "$env:TEMP\opencode\artverify\install-art.ps1" `
  -Source "$env:TEMP\opencode\artverify\art-final"
```

裝完用 `run-matrix.ps1` 重跑，並人工看一次 `shots\` 的截圖。

## 6. 檔案

- `contact.png`：四張並排縮圖。
- `compare-installed-vs-artfinal.png`：上＝遊戲內已安裝那組、下＝本目錄這組，綠線 13.2%（接縫差異一目了然）。
- `preview-day-1264.png`、`preview-night-1264.png`、`preview-morning-1264.png`、`preview-evening-1264.png`：實際遊戲畫面（1264×781）。
- `add-headroom.ps1`：加工腳本（在 `artverify\`）。
- `measure-file.ps1`、`scan-hair.ps1`、`rowlum.ps1`：量測與接縫檢查。
