param([string]$InputPath, [string]$PngOut, [string]$IcoOut, [int]$Size = 1024)

Add-Type -AssemblyName System.Drawing

$src = [System.Drawing.Image]::FromFile($InputPath)
$bmp = [System.Drawing.Bitmap]::new($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
try {
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($src, 0, 0, $Size, $Size)
} finally { $g.Dispose() }
$src.Dispose()
$bmp.Save($PngOut, [System.Drawing.Imaging.ImageFormat]::Png)

$sizes = @(16, 24, 32, 48, 64, 128, 256)
$entries = @()
foreach ($sz in $sizes) {
  $rs = [System.Drawing.Bitmap]::new($sz, $sz, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $rg = [System.Drawing.Graphics]::FromImage($rs)
  try {
    $rg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $rg.DrawImage($bmp, 0, 0, $sz, $sz)
  } finally { $rg.Dispose() }
  $ms = [System.IO.MemoryStream]::new()
  $rs.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $entries += @{ size = $sz; data = $ms.ToArray() }
  $ms.Dispose(); $rs.Dispose()
}
$bmp.Dispose()

$count = $entries.Count
$header = [byte[]]::new(6)
[BitConverter]::GetBytes([uint16]0).CopyTo($header, 0)
[BitConverter]::GetBytes([uint16]1).CopyTo($header, 2)
[BitConverter]::GetBytes([uint16]$count).CopyTo($header, 4)
$dir = [byte[]]::new(16 * $count)
$offset = 6 + 16 * $count
$imageBytes = [System.Collections.Generic.List[byte]]::new()
for ($i = 0; $i -lt $count; $i++) {
  $e = $entries[$i]
  $o = $i * 16
  $b = if ($e.size -eq 256) { [byte]0 } else { [byte]$e.size }
  $dir[$o] = $b; $dir[$o + 1] = $b
  $dir[$o + 2] = 0; $dir[$o + 3] = 0
  [BitConverter]::GetBytes([uint16]1).CopyTo($dir, $o + 4)
  [BitConverter]::GetBytes([uint16]32).CopyTo($dir, $o + 6)
  [BitConverter]::GetBytes([uint32]$e.data.Length).CopyTo($dir, $o + 8)
  [BitConverter]::GetBytes([uint32]$offset).CopyTo($dir, $o + 12)
  $offset += $e.data.Length
  foreach ($x in $e.data) { $imageBytes.Add($x) }
}
$fs = [System.IO.File]::Create($IcoOut)
try {
  $fs.Write($header, 0, $header.Length)
  $fs.Write($dir, 0, $dir.Length)
  $arr = $imageBytes.ToArray()
  $fs.Write($arr, 0, $arr.Length)
} finally { $fs.Dispose() }

Write-Output ("ICON PNG {0} bytes, ICO {1} bytes" -f (Get-Item $PngOut).Length, (Get-Item $IcoOut).Length)
