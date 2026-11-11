param(
  [string]$Owner = 'M4Z1NN',
  [string]$Repository = 'sitelead-studio',
  [string]$GhPath
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
if (-not $GhPath) {
  $installed = Get-Command gh -ErrorAction SilentlyContinue
  if ($installed) { $GhPath = $installed.Source }
  else { $GhPath = Join-Path $root '.local-tools\gh\bin\gh.exe' }
}
if (-not (Test-Path -LiteralPath $GhPath)) { throw 'Instale GitHub CLI e execute gh auth login.' }
$login = & $GhPath api user --jq '.login'
if ($LASTEXITCODE -ne 0) { throw 'Conclua gh auth login antes de publicar.' }
if ($login -ne $Owner) { throw "Conta autenticada diferente de $Owner. Nenhuma publicação realizada." }
$top = & git -C $root rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($top) -ne $root) { throw 'A raiz Git deve ser somente a pasta Sitelead.' }
if (& git -C $root status --porcelain) { throw 'Há mudanças sem commit. Revise e faça commit dos arquivos antes de publicar.' }
$full = "$Owner/$Repository"
$existing = & $GhPath repo view $full --json visibility,nameWithOwner 2>$null
if ($LASTEXITCODE -eq 0) {
  $repo = $existing | ConvertFrom-Json
  if ($repo.visibility -ne 'PRIVATE' -or $repo.nameWithOwner -ne $full) { throw 'Repositório existente não corresponde ao destino privado esperado.' }
} else {
  & $GhPath repo create $full --private --description 'Sitelead comercial, apresentação e SaaS de gestão para beleza e estética'
  if ($LASTEXITCODE -ne 0) { throw 'Não foi possível criar o repositório privado. Nenhum push realizado.' }
}
$expected = "https://github.com/$full.git"
$origin = & git -C $root remote get-url origin 2>$null
if ($LASTEXITCODE -ne 0) { & git -C $root remote add origin $expected }
elseif ($origin -ne $expected) { throw 'Origin já aponta para outro endereço; preservado.' }
$env:PATH = ((Split-Path -Parent $GhPath) + [IO.Path]::PathSeparator + $env:PATH)
& git -C $root -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -u origin main
if ($LASTEXITCODE -ne 0) { throw 'Push falhou. Histórico local preservado.' }
Write-Output "PUBLICADO https://github.com/$full (privado)"
Write-Output 'Convite do sócio não foi enviado. Informe o login quando estiver disponível.'