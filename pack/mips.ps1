# Precompute smaller texture levels for standalone glTF exports on Windows.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$root = Join-Path $PSScriptRoot 'mips'
$encoder = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$options = [Drawing.Imaging.EncoderParameters]::new(1)
$options.Param[0] = [Drawing.Imaging.EncoderParameter]::new([Drawing.Imaging.Encoder]::Quality, [long]90)
foreach ($width in 256,512,1024) {
  $dir = Join-Path $root $width
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
  foreach ($source in Get-ChildItem -Path "$PSScriptRoot/textures/*.jpg","$PSScriptRoot/detail/*.jpg") {
    if ($source.Name -match 'metal_plate|rough_wood' -or ($width -eq 1024 -and $source.Name -notmatch 'concrete_pavement_02') -or ($width -eq 256 -and $source.Name -notmatch 'Diffuse')) {continue}
    $file = Join-Path $dir $source.Name
    if ((Test-Path -LiteralPath $file) -and (Get-Item -LiteralPath $file).LastWriteTimeUtc -gt $source.LastWriteTimeUtc) { continue }
    $pic = [Drawing.Bitmap]::new($source.FullName)
    $mip = [Drawing.Bitmap]::new($width,$width)
    $gfx = [Drawing.Graphics]::FromImage($mip)
    try {
      $gfx.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $gfx.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $wrap = [Drawing.Imaging.ImageAttributes]::new()
      $wrap.SetWrapMode([Drawing.Drawing2D.WrapMode]::TileFlipXY)
      $gfx.DrawImage($pic,[Drawing.Rectangle]::new(0,0,$width,$width),0,0,$pic.Width,$pic.Height,[Drawing.GraphicsUnit]::Pixel,$wrap)
      $mip.Save($file,$encoder,$options)
    } finally { $gfx.Dispose(); $mip.Dispose(); $pic.Dispose(); $wrap.Dispose() }
  }
}
$options.Dispose()
