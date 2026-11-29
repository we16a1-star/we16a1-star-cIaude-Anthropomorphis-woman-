param(
  [string]$InputDir,
  [string]$OutputDir,
  [int]$PadPct = 12
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null

$files = @('g43-story-soft-morning.jpg', 'g43-story-reading.jpg', 'g43-cg-magic-light.jpg')
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1

foreach ($name in $files) {
  $inPath = Join-Path $InputDir $name
  if (-not (Test-Path -LiteralPath $inPath)) { Write-Output "SKIP $name"; continue }

  $src = [System.Drawing.Image]::FromFile($inPath)
  try {
    $w = $src.Width
    $h = $src.Height
    $pad = [int][Math]::Round($h * $PadPct / 100.0)
    $innerH = $h - $pad

    $out = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($out)
    try {
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

      # 上緣補區：純色深胡桃，無柔焦、無漸層過渡；深色帶上移（變薄），頭髮區完全不疊任何東西
      $band = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(26, 18, 12))
      try { $g.FillRectangle($band, 0, 0, $w, $pad) } finally { $band.Dispose() }

      $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, $pad, $w, $innerH)), (New-Object System.Drawing.Rectangle(0, 0, $w, $h)), [System.Drawing.GraphicsUnit]::Pixel)
    } finally { $g.Dispose() }

    $outPath = Join-Path $OutputDir $name
    $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 94L)
    try { $out.Save($outPath, $codec, $ep) } finally { $ep.Dispose(); $out.Dispose() }
    Write-Output ("PADDED {0}  {1}x{2}  pad={3}px" -f $name, $w, $h, $pad)
  } finally { $src.Dispose() }
}
