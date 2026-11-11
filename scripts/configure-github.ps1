param(
  [string]$Owner = 'M4Z1NN',
  [string]$Repository = 'sitelead-studio',
  [string]$GhPath
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
if (-not $GhPath) { $GhPath = Join-Path $root '.local-tools\gh\bin\gh.exe' }
$full = "$Owner/$Repository"
$repoJson = & $GhPath repo view $full --json visibility,nameWithOwner
if ($LASTEXITCODE -ne 0) { throw 'Publique o repositório antes de configurar.' }
$repo = $repoJson | ConvertFrom-Json
if ($repo.visibility -ne 'PRIVATE' -or $repo.nameWithOwner -ne $full) { throw 'Destino privado não confere.' }
& $GhPath api --method PATCH "repos/$full" -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false -F delete_branch_on_merge=true --silent
if ($LASTEXITCODE -ne 0) { throw 'Não foi possível configurar o repositório.' }
$labelData = & $GhPath api "repos/$full/labels?per_page=100"
if ($LASTEXITCODE -ne 0) { throw 'Não foi possível consultar os rótulos.' }
$labels = $labelData | ConvertFrom-Json
foreach ($item in @(@('produto','c5def5'),@('sitelead','d4c5f9'),@('saas','bfdadc'),@('decisao','fbca04'),@('seguranca','d93f0b'))) {
  if ($item[0] -notin $labels.name) {
    & $GhPath api --method POST "repos/$full/labels" -f "name=$($item[0])" -f "color=$($item[1])" --silent
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao criar rótulo.' }
  }
}
$issueData = & $GhPath issue list --repo $full --state all --limit 200 --json title
if ($LASTEXITCODE -ne 0) { throw 'Não foi possível consultar as tarefas.' }
$issues = $issueData | ConvertFrom-Json
$seeds = @(
  @{title='T001 - Definir segmento e perfil do piloto';label='decisao';body='Decisão conjunta dos sócios. Definir segmento, região, perfil e rotina do piloto; registrar hipóteses e critérios de validação em docs/DECISOES.md. Critério: perfil e roteiro de descoberta acordados. Consulte docs/TAREFAS.md.'},
  @{title='T002 - Especificar PDF comercial padrão';label='sitelead';body='Definir estrutura por segmento, kit de marca, blocos obrigatórios, revisão e versionamento. Critério: escopo verificável sem dados inventados e roteiro para testar textos longos, imagens ausentes e paginação. Consulte docs/TAREFAS.md.'},
  @{title='T003 - Desenhar jornada operacional do SaaS';label='saas';body='Detalhar cliente e gestor: reserva, recursos, check-in, atendimento e caixa. Critério: regras e exceções documentadas, alinhadas à apresentação e prontas para revisão do outro sócio. Consulte docs/TAREFAS.md.'},
  @{title='T011 - Avaliar vulnerabilidades das dependências';label='seguranca';body='O npm audit local relatou 8 vulnerabilidades: 7 moderadas e 1 alta. Verificar cadeia afetada e exposição, propor atualização compatível, executar build/testes/E2E e registrar o resultado. Não aplicar npm audit fix --force sem avaliar alterações incompatíveis.'}
)
$runtime = Join-Path $root '.runtime'
New-Item -ItemType Directory -Force -Path $runtime | Out-Null
foreach ($seed in $seeds) {
  if ($seed.title -notin $issues.title) {
    $bodyFile = Join-Path $runtime 'github-issue-body.md'
    [IO.File]::WriteAllText($bodyFile,$seed.body,[Text.UTF8Encoding]::new($false))
    & $GhPath issue create --repo $full --title $seed.title --label $seed.label --body-file $bodyFile
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao criar tarefa.' }
  }
}
$protection = @{
  required_status_checks=@{strict=$true;contexts=@('Build, tests and Electron E2E')}
  enforce_admins=$true
  required_pull_request_reviews=@{dismiss_stale_reviews=$true;required_approving_review_count=1}
  restrictions=$null
  required_conversation_resolution=$true
  allow_force_pushes=$false
  allow_deletions=$false
} | ConvertTo-Json -Depth 6
$protectionFile = Join-Path $runtime 'github-protection.json'
[IO.File]::WriteAllText($protectionFile,$protection,[Text.UTF8Encoding]::new($false))
& $GhPath api --method PUT "repos/$full/branches/main/protection" --input $protectionFile --silent
if ($LASTEXITCODE -ne 0) {
  Write-Warning 'Proteção de main não aplicada. Verifique plano/permissões no GitHub. O acordo de revisão continua em docs/REGRAS-COMUNS.md.'
  exit 2
}
Write-Output 'Repositório, tarefas e proteção de main configurados. Nenhum colaborador foi convidado.'