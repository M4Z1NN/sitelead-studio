$ErrorActionPreference = 'Stop'
$appDir = Join-Path $PSScriptRoot 'app'
if (-not (Test-Path -LiteralPath (Join-Path $appDir 'node_modules'))) { throw 'Dependências ausentes. Na pasta app execute npm ci.' }
Push-Location $appDir
try {
  npm run build
  if ($LASTEXITCODE -ne 0) { throw 'Falha na compilação do Sitelead.' }
  npm start
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao iniciar o Sitelead.' }
} finally { Pop-Location }
