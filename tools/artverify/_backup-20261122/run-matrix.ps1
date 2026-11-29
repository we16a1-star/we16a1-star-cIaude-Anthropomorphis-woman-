# 執行 4 場景 × 4 尺寸的量測，輸出 CSV 與逐筆 JSON。
# 用法：powershell -ExecutionPolicy Bypass -File run-matrix.ps1
$ErrorActionPreference = 'Stop'
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$profRoot = Join-Path $env:TEMP 'opencode\chrome-mx'
$dir = Join-Path $env:TEMP 'opencode\artverify'
$base = 'http://127.0.0.1:4790/__shot.html'
$sizes = @('1264,781', '1024,768', '1920,1080', '800,600')
$scenes = @('day', 'night', 'morning', 'evening')
$rows = New-Object System.Collections.Generic.List[object]

foreach ($size in $sizes) {
  foreach ($scene in $scenes) {
    $tag = "$scene-$($size -replace ',', 'x')"
    $dom = Join-Path $dir "mx-$tag.html"
    $url = "${base}?state=story&scene=$scene&measure=1"
    $html = ''
    for ($attempt = 1; $attempt -le 3 -and -not $html; $attempt++) {
      if (Test-Path $dom) { Remove-Item $dom -Force }
      $prof = Join-Path $profRoot "$tag-$attempt"
      if (Test-Path $prof) { Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue }
      $p = Start-Process -FilePath $chrome -ArgumentList @(
        '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
        "--window-size=$size", '--virtual-time-budget=6000', '--no-first-run',
        '--no-default-browser-check', '--disable-extensions', "--user-data-dir=$prof",
        '--dump-dom', $url
      ) -RedirectStandardOutput $dom -RedirectStandardError (Join-Path $dir 'err.txt') -PassThru -Wait
      Start-Sleep -Milliseconds 300
      if (Test-Path $dom) { $html = [string](Get-Content -LiteralPath $dom -Raw -Encoding UTF8) }
      if (-not $html) { Start-Sleep -Seconds 1 }
      Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue
    }
    $m = [regex]::Match($html, '<pre[^>]*id="__measure"[^>]*>(.*?)</pre>', 'Singleline')
    if (-not $m.Success) {
      $rows.Add([pscustomobject]@{ scene = $scene; size = $size; view = ''; artKey = 'NO-MEASURE' })
      continue
    }
    $j = $m.Groups[1].Value | ConvertFrom-Json
    $rows.Add([pscustomobject]@{
      scene          = $scene
      size           = $size
      view           = ($j.view -join 'x')
      artKey         = $j.artKey
      tone           = "$($j.artTone)/$($j.gradeTone)"
      painted        = "$($j.painted.w)x$($j.painted.h)"
      padTop         = $j.painted.padTop
      headTopPx      = $j.head.topPx
      headPctOfImage = $j.head.clearancePctOfImage
      headPctOfView  = $j.head.topPctOfView
      headConf       = $j.head.confidence
      dialogueRight  = $j.dialogueRight
      dialogueH      = if ($j.dialogue) { $j.dialogue.h } else { $null }
      choicesRight   = $j.choicesRight
      choicesH       = if ($j.choices) { $j.choices.h } else { $null }
      statusBottom   = $j.statusBottom
      hudBandPct     = $j.hudBandPct
      accountLeft    = $j.accountLeft
      errors         = $j.errors.Count
    })
  }
}

$csv = Join-Path $dir 'matrix.csv'
$rows | Export-Csv -LiteralPath $csv -NoTypeInformation -Encoding UTF8
$rows | Format-Table -AutoSize | Out-String -Width 260
"CSV: $csv"
