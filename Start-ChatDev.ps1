$ErrorActionPreference = 'Stop'
$repo = Join-Path $PSScriptRoot 'tools\ChatDev'
$logs = Join-Path $PSScriptRoot '.runtime'
foreach ($port in @(6400,5173)) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
        throw "Porta $port ocupada. Confira se o ChatDev ja esta aberto em http://127.0.0.1:5173."
    }
}
New-Item -ItemType Directory -Force -Path $logs | Out-Null
$env:PYTHONUTF8 = '1'
$env:VITE_API_BASE_URL = 'http://127.0.0.1:6400'
$backend = Start-Process -FilePath "$repo\.venv\Scripts\python.exe" -ArgumentList @('server_main.py','--host','127.0.0.1','--port','6400') -WorkingDirectory $repo -WindowStyle Hidden -RedirectStandardOutput "$logs\backend.out.log" -RedirectStandardError "$logs\backend.err.log" -PassThru
try {
    $frontend = Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList @('node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5173','--strictPort') -WorkingDirectory "$repo\frontend" -WindowStyle Hidden -RedirectStandardOutput "$logs\frontend.out.log" -RedirectStandardError "$logs\frontend.err.log" -PassThru
    @{backend=$backend.Id;frontend=$frontend.Id;started=(Get-Date).ToString('o')} | ConvertTo-Json | Set-Content "$logs\processes.json"
    $ready = $false
    for ($attempt = 0; $attempt -lt 45; $attempt++) {
        if ($backend.HasExited -or $frontend.HasExited) { throw 'Um servico encerrou. Consulte .runtime/*.err.log.' }
        try {
            $health = Invoke-RestMethod 'http://127.0.0.1:6400/health' -TimeoutSec 2
            $ui = Invoke-WebRequest 'http://127.0.0.1:5173' -UseBasicParsing -TimeoutSec 2
            if ($health.status -eq 'healthy' -and $ui.StatusCode -eq 200) { $ready = $true; break }
        } catch { Start-Sleep -Seconds 1 }
    }
    if (-not $ready) { throw 'Tempo de inicializacao excedido. Consulte .runtime/*.err.log.' }
    Write-Output 'ChatDev pronto: http://127.0.0.1:5173'
} catch {
    if ($frontend -and -not $frontend.HasExited) { Stop-Process -InputObject $frontend }
    if (-not $backend.HasExited) { Stop-Process -InputObject $backend }
    throw
}
