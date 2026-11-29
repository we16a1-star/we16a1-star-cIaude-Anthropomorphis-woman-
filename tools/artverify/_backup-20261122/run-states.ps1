# 逐一驗證 H6 的五種狀態注入（1264×781），輸出 errors 與關鍵矩形。
$ErrorActionPreference = 'Stop'
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$dir = Join-Path $env:TEMP 'opencode\artverify'
$base = 'http://127.0.0.1:4790/__shot.html'
$states = @('story', 'wait', 'start', 'album', 'menu', 'custom')
$rows = New-Object System.Collections.Generic.List[object]

foreach ($st in $states) {
  $tag = "state-$st"
  $dom = Join-Path $dir "$tag.html"
  $prof = Join-Path $env:TEMP "opencode\chrome-st\$st"
  $url = "${base}?state=$st&scene=night&measure=1"
  if (Test-Path $dom) { Remove-Item $dom -Force }
  $html = ''
  for ($attempt = 1; $attempt -le 3 -and -not $html; $attempt++) {
    $p = Start-Process -FilePath $chrome -ArgumentList @(
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1264,781', '--virtual-time-budget=7000', '--no-first-run',
      '--no-default-browser-check', '--disable-extensions', "--user-data-dir=$prof",
      '--dump-dom', $url
    ) -RedirectStandardOutput $dom -RedirectStandardError (Join-Path $dir 'err.txt') -PassThru -Wait
    Start-Sleep -Milliseconds 300
    if (Test-Path $dom) { $html = [string](Get-Content -LiteralPath $dom -Raw -Encoding UTF8) }
  }
  Remove-Item $prof -Recurse -Force -ErrorAction SilentlyContinue
  $m = [regex]::Match($html, '<pre[^>]*id="__measure"[^>]*>(.*?)</pre>', 'Singleline')
  if (-not $m.Success) { $rows.Add([pscustomobject]@{ state = $st; note = 'NO-MEASURE' }); continue }
  $j = $m.Groups[1].Value | ConvertFrom-Json
  $rows.Add([pscustomobject]@{
    state      = $st
    tone       = "$($j.artTone)/$($j.gradeTone)"
    choices    = if ($j.choices) { "$($j.choices.w)x$($j.choices.h) n=$($j.choicesCount)" } else { 'null' }
    dialogue   = if ($j.dialogue) { "$($j.dialogue.w)x$($j.dialogue.h)" } else { 'null' }
    status     = if ($j.status) { "bottom $($j.statusBottom)%" } else { 'null' }
    wait       = if ($j.wait) { "visible=$($j.wait.visible)" } else { 'null' }
    album      = if ($j.album) { "lightbox=$($j.album.lightbox) grid=$($j.album.grid.w)x$($j.album.grid.h)" } else { 'null' }
    menu       = if ($j.menu) { "open=$($j.menu.open) $($j.menu.rect.w)x$($j.menu.rect.h)" } else { 'null' }
    headTopPx  = $j.head.topPx
    errors     = $j.errors.Count
  })
}
$rows | Format-Table -AutoSize | Out-String -Width 240
$rows | Export-Csv -LiteralPath (Join-Path $dir 'states.csv') -NoTypeInformation -Encoding UTF8
