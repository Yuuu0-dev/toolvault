$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = "E:\LZ\Ele-kit\codex\codex-wm-tool\nodejs\node.exe"
$out = Join-Path $root "server-out.log"
$err = Join-Path $root "server-err.log"
Remove-Item $out, $err -Force -ErrorAction SilentlyContinue

$p = Start-Process -FilePath $node -ArgumentList "server-v2.js" `
  -WorkingDirectory $root `
  -RedirectStandardOutput $out `
  -RedirectStandardError $err `
  -PassThru -WindowStyle Hidden

Start-Sleep -Seconds 2
if ($p.HasExited) {
  Write-Host "Server EXITED with code $($p.ExitCode)"
  Write-Host "=== STDOUT ==="
  Get-Content $out
  Write-Host "=== STDERR ==="
  Get-Content $err
} else {
  Write-Host "Server RUNNING PID=$($p.Id)"
  Write-Host "=== STDOUT ==="
  Get-Content $out
}
