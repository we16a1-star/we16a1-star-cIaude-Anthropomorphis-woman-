param([string]$AssetsDir, [string]$OutputPath)

Add-Type -AssemblyName System.Drawing

$bandH = 170
$labelH = 0
$width = 1680
$height = ($bandH + $labelH) * 4

$bmp = [System.Drawing.Bitmap]::new($width, $height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
try {
  $scenes = @(
    'g43-story-default.jpg',
    'g43-story-soft-morning.jpg',
    'g43-story-reading.jpg',
    'g43-cg-magic-light.jpg'
  )
  for ($i = 0; $i -lt $scenes.Count; $i++) {
    $y = $i * ($bandH + $labelH)
    $img = [System.Drawing.Image]::FromFile((Join-Path $AssetsDir $scenes[$i]))
    try {
      $g.DrawImage($img, [System.Drawing.Rectangle]::new(0, $y, $width, $bandH), [System.Drawing.Rectangle]::new(0, 0, $width, $bandH), [System.Drawing.GraphicsUnit]::Pixel)
    } finally { $img.Dispose() }
  }
} finally { $g.Dispose() }

$bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Write-Output ("SAVED {0} bytes" -f (Get-Item -LiteralPath $OutputPath).Length)
