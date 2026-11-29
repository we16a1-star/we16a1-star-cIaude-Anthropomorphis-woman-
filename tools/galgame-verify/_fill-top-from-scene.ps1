param(
  [string]$InputDir,
  [string]$OutputDir,
  [int]$PadPct = 12,
  [int]$SampleX = 0,
  [int]$SampleY = 0,
  [int]$SampleW = 420,
  [int]$SampleH = 320
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
$names = @('g43-story-soft-morning.jpg', 'g43-story-reading.jpg', 'g43-cg-magic-light.jpg')
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1

foreach ($name in $names) {
  $inPath = Join-Path $InputDir $name
  if (-not (Test-Path -LiteralPath $inPath)) { Write-Output "SKIP $name"; continue }
  $src = [System.Drawing.Image]::FromFile($inPath)
  try {
    $w = $src.Width
    $h = $src.Height
    $pad = [int][Math]::Round($h * $PadPct / 100.0)
    $innerH = $h - $pad
    $out = [System.Drawing.Bitmap]::new($w, $h, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [System.Drawing.Graphics]::FromImage($out)
    try {
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

      # 取原圖左上角「背景」區塊，水平延展到整個上緣；不疊深色、不模糊、不覆蓋人物
      $sx = [Math]::Min($SampleX, [Math]::Max(0, $w - 40))
      $sy = [Math]::Min($SampleY, [Math]::Max(0, $h - 40))
      $sw = [Math]::Min($SampleW, $w - $sx)
      $sh = [Math]::Min($SampleH, $h - $sy)
      $g.DrawImage(
        $src,
        [System.Drawing.Rectangle]::new(0, 0, $w, $pad),
        [System.Drawing.Rectangle]::new($sx, $sy, $sw, $sh),
        [System.Drawing.GraphicsUnit]::Pixel)

      $g.DrawImage(
        $src,
        [System.Drawing.Rectangle]::new(0, $pad, $w, $innerH),
        [System.Drawing.Rectangle]::new(0, 0, $w, $h),
        [System.Drawing.GraphicsUnit]::Pixel)
    } finally { $g.Dispose() }

    $outPath = Join-Path $OutputDir $name
    $ep = [System.Drawing.Imaging.EncoderParameters]::new(1)
    $ep.Param[0] = [System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality, 94L)
    try { $out.Save($outPath, $codec, $ep) } finally { $ep.Dispose(); $out.Dispose() }
    Write-Output ("SCENE-FILL {0}  {1}x{2}  pad={3}px  sample={4},{5},{6},{7}" -f $name, $w, $h, $pad, $sx, $sy, $sw, $sh)
  } finally { $src.Dispose() }
}
