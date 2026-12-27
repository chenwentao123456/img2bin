param(
  [string]$TunnelName = "img2bin",
  [int]$Port = 4173,
  [string]$BindHost = "127.0.0.1"
)

$ErrorActionPreference = "Stop"

$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..")
$DistIndex = Join-Path $RootDir "dist\index.html"
$ConfigFile = Join-Path $RootDir "cloudflared\config.yml"
$ServeScript = Join-Path $RootDir "scripts\serve.mjs"

function Resolve-Cloudflared {
  $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $candidates = @(
    "C:\Program Files (x86)\cloudflared\cloudflared.exe",
    "C:\Program Files\cloudflared\cloudflared.exe"
  )
  foreach ($p in $candidates) {
    if (Test-Path $p) { return $p }
  }
  return $null
}

$CloudflaredBin = Resolve-Cloudflared
if (-not $CloudflaredBin) {
  Write-Error "未找到 cloudflared，请先安装：winget install --id Cloudflare.cloudflared -e"
  exit 1
}

if (-not (Test-Path $ConfigFile)) {
  Write-Error "未找到隧道配置文件：$ConfigFile。请先完成 Cloudflare Tunnel 初始化（参考 cloudflared/config.example.yml）。"
  exit 1
}

if (-not (Test-Path $DistIndex)) {
  Write-Host "[img2bin] 未检测到 dist/index.html，正在执行 npm run build..." -ForegroundColor Cyan
  Push-Location $RootDir
  try {
    npm run build
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  } finally {
    Pop-Location
  }
}

$ServerProc = $null
$PortInUse = $false
try {
  $client = New-Object System.Net.Sockets.TcpClient
  $async = $client.BeginConnect($BindHost, $Port, $null, $null)
  $connected = $async.AsyncWaitHandle.WaitOne(300)
  if ($connected -and $client.Connected) {
    $PortInUse = $true
  }
  $client.Close()
} catch {
  $PortInUse = $false
}

try {
  if ($PortInUse) {
    Write-Host "[img2bin] 检测到 http://${BindHost}:${Port} 已在运行，直接复用现有服务。" -ForegroundColor Yellow
  } else {
    Write-Host "[img2bin] 正在启动本地静态服务 http://${BindHost}:${Port} ..." -ForegroundColor Cyan
    $env:HOST = $BindHost
    $env:PORT = "$Port"
    $ServerProc = Start-Process -FilePath "node" -ArgumentList "`"$ServeScript`"" -WorkingDirectory $RootDir -PassThru -NoNewWindow
    Start-Sleep -Milliseconds 600
    if ($ServerProc.HasExited) {
      Write-Error "本地静态服务启动失败（退出码 $($ServerProc.ExitCode)）。"
      exit 1
    }
  }

  Write-Host "[img2bin] 正在启动 Cloudflare Tunnel ($TunnelName) -> https://img2bin.iamcwt.eu.cc" -ForegroundColor Green
  Write-Host "[img2bin] 按 Ctrl+C 停止隧道与本地服务。" -ForegroundColor DarkGray
  & $CloudflaredBin tunnel --config "$ConfigFile" run $TunnelName
} finally {
  if ($ServerProc -and -not $ServerProc.HasExited) {
    Write-Host "`n[img2bin] 正在关闭本地静态服务 (PID $($ServerProc.Id))..." -ForegroundColor Cyan
    Stop-Process -Id $ServerProc.Id -Force -ErrorAction SilentlyContinue
  }
}
