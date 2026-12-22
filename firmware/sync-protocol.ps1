# Menyalin common/sightx_protocol.h ke kedua sketch (Arduino menyalin folder sketch saat build).
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
foreach ($dir in 'c3_unit', 's3_bridge') {
  Copy-Item "$root\common\sightx_protocol.h" "$root\$dir\sightx_protocol.h" -Force
  Write-Host "disalin ke $dir"
}
