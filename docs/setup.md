# Preparacao do Sitelead

## Site comercial Stylo Hub

### Identidade visual do Stylo Control

`npm.cmd run check` e `node --test saas/tests/web.test.mjs` passaram. Uma sessão Playwright separada verificou login, painel e logout em 1440 e 375 px com banco em memória. Capturas de revisão em `.runtime/stylo-control/` e `.runtime/saas/web-mobile.png`.

`npm.cmd run check` passou com 7 testes desktop, 13 testes de API, build e sintaxe da apresentação. Playwright em Chrome local validou a página comercial em 1440 e 375 px, incluindo imagem, navegação, demonstração, nomes das assinaturas, FAQ e link para o login. Capturas locais em `.runtime/stylo-preview/`. A fotografia foi gerada com ImageGen e exportada em JPEG. Sem deploy ou teste de assinatura real.

## Roteamento local do Codex — T018

`codex.cmd exec --help` e `codex.cmd exec resume --help` confirmaram os parâmetros de modelo, configuração e retomada na CLI instalada. `npm.cmd run codex:chat -- --dry-run` selecionou os cinco perfis esperados. Uma CLI simulada no Windows confirmou o envio literal do texto por stdin, a retomada por UUID após reiniciar, a indicação do comando para compactação e a abertura de nova conversa com `:new`. `git check-ignore .runtime/codex-chat-session` confirmou que o estado local é ignorado.

`npm.cmd run check` passou com 7 testes desktop, 11 cenários SaaS, build e sintaxe da apresentação. A verificação do roteador não executou inferência, compactação real ou E2E Electron. Consulte [uso do roteador](CODEX-CHAT.md).

## UI SDK da Vercel — integração no desktop

Graphify consultado para localizar o fluxo de demonstração. Skill oficial em
`tools/vercel-ui/packages/core/skills/ui-sdk/SKILL.md`, documentação do Dialog
instalado e skills locais React, interface e Playwright aplicadas.
O checkout é fixado no manifesto e pode ser recriado por
`npm.cmd run tools:sync -- --only vercel-ui`. Nesta máquina, foi clonado
com `git clone https://github.com/vercel-labs/ui.git tools/vercel-ui`.

`npm.cmd install --prefix app --save-exact @ui-sdk/react @ui-sdk/core --no-audit --no-fund`
instalou ambos em 0.1.0-beta.13 e atualizou o lockfile do app. A primeira
aplicação é o diálogo da demonstração com navegação por teclado e retorno do
foco. `npm.cmd run check`, `npm.cmd run build` e `npm.cmd run test:e2e`
validados, incluindo exportação PDF com perfil temporário. O Vite emitiu avisos
ao empacotar diretivas e comentários do SDK. O npm relatou scripts de instalação
bloqueados pela configuração existente. O build e os testes rodaram sem
alterar a configuração de aprovações.

## Graphify — 19/11/2026

Checkout independente em `tools/graphify`, fixado no manifesto. A CLI 0.9.112
foi instalada a partir desse checkout com Python 3.12.14 em
`.runtime/graphify-venv`. Para reproduzir a partir da raiz, com Python 3.12 no PATH:

```powershell
npm.cmd run tools:sync -- --only graphify
python -m venv .runtime/graphify-venv
& ./.runtime/graphify-venv/Scripts/python.exe -m pip --disable-pip-version-check install --no-cache-dir ./tools/graphify
$env:GRAPHIFY_BACKEND = 'none'
$env:GRAPHIFY_OUT = '.runtime/graphify-out'
$env:PYTHONUTF8 = '1'
& ./.runtime/graphify-venv/Scripts/graphify.exe extract . --code-only --exclude tools --exclude .runtime --exclude .agents --exclude .claude --exclude .codex --exclude .aws
& ./.runtime/graphify-venv/Scripts/graphify.exe cluster-only .
& ./.runtime/graphify-venv/Scripts/graphify.exe explain Proposal --graph .runtime/graphify-out/graph.json
```

Nesta máquina, o clone foi feito com `git clone`, e a criação do ambiente
usou o caminho absoluto do Python disponível no runtime local. Foram executados
pip, extract, cluster-only, query e explain. A análise estática examinou
36 arquivos de código e gerou 369 nós, 725 relações e 22 comunidades.
Sete arquivos de código ficaram sem símbolos extraídos, incluindo o preload.
O relatório Markdown, o HTML navegável e o JSON ficam em `.runtime/graphify-out`.
Os documentos do produto foram consultados à parte. A execução usou zero
tokens no Graphify e dispensou hooks e instalação de integração com assistentes.
Esta execução valida a ferramenta de análise, sem rodar testes de produto.

O mapa funcional do SaaS combina a consulta ao Graphify para a API existente,
o fluxograma, a especificação e o roadmap para os processos planejados.
O catálogo em `docs/Mapa-SaaS-processos.txt` alimenta o exportador HTML
da mesma versão do Graphify. Execute na raiz:

```powershell
& ./.runtime/graphify-venv/Scripts/python.exe scripts/gerar-mapa-saas.py
```

Abra `.runtime/mapa-saas/graph.html`. O visualizador usa vis-network via CDN,
assim como o HTML técnico do Graphify. O catálogo versionado pode ser atualizado
sem alterar o checkout externo. O HTML gerado fica fora do Git.

## Diretriz de aproveitamento dos recursos — T014 — 12/11/2026

Criada branch docs/T014-uso-dos-recursos sobre a T013, preservando o código.
Registrada orientação do usuário em AGENTS, regras comuns e entrada Claude;
matriz e aplicações em docs/RECURSOS.md. Não alteradas regras globais.
Skill OpenAI Docs e documentação oficial AGENTS.md consultadas. Templates
spec-template.md, plan-template.md e tasks-template.md do Spec Kit consultados
e adaptados manualmente para docs/tarefas/T014-uso-dos-recursos.md; sem CLI,
bootstrap, inferência com modelo ou agente ChatDev.

Comandos executados: npm.cmd run tools:verify (sete checkouts aprovados),
npm.cmd run check (tipos, 4 testes desktop, build, 11 testes SaaS e sintaxe da
apresentação aprovados) e git diff --check (aprovado). Check executado fora do
sandbox devido à restrição de esbuild já comprovada na T013. E2E Electron não
repetido: mudança somente documental, sem alteração de interface/fluxo.
Não houve testes de produto novos, validação comportamental em sessão futura
de Codex/Claude, mudança upstream, dependências, credenciais, serviços ou deploy.

## Fundação SaaS multissegmento — 12/11/2026

Prompt externo lido: D:\Videos\PROMPT_CODEX_SAAS_MULTISSEGMENTO.md; hash e
auditoria em PROJECT_AUDIT.md. Main local não recebeu atualização remota: o
git pull --ff-only não respondeu e foi interrompido. Branch
feat/T013-nucleo-saas criada; git merge --ff-only chore/shared-agent-skills
incorporou os commits locais anteriores até b152de8 sem reescrever histórico.

Comandos executados com Node v26.13.0:

- `npm run saas:test`: PowerShell bloqueou npm.ps1 pela política existente.
  Usado npm.cmd, sem alterar política global.
- `npm.cmd run saas:test`: 11 testes aprovados após corrigir um teste de Host
  (fetch não encaminhava o Host definido; passou a usar node:http) e garantir
  resposta 413 para payload grande sem destruir o socket durante a leitura.
- `npm.cmd run check`: primeira execução teve tipos/4 testes desktop aprovados,
  mas Vite/esbuild falhou por acesso negado a diretório ancestral no sandbox.
  Repetido fora do sandbox: tipos, 4 testes desktop, build Electron/Vite,
  11 cenários SaaS e sintaxe da apresentação aprovados. Avisos de comentários
  PURE do Zod/Rollup não impediram o build; nenhuma dependência alterada.
- `npm.cmd run test:e2e`: 4 testes Electron aprovados após build, com perfis
  temporários e respostas Google simuladas. Cadastro/persistência, PDFs,
  chave fictícia criptografada e migração de referências anteriores exercitados.
- `git diff --check`: sem erros de whitespace; avisos de normalização CRLF/LF.

API testada por HTTP real de loopback com bancos temporários: login/logout,
expiração, contas/vínculos inativos, papéis, isolamento de empresa/IDs/FKs,
jornada/fuso/intervalos, preparação/limpeza, reserva/reagendamento/cancelamento,
versão e rollback, auditoria, validação/limites e persistência/migração.
Uma disputa usou conexões independentes em dois workers; outra fez oito
requisições simultâneas e obteve uma confirmação e sete conflitos.

Sem interface SaaS ou revisão visual nova, sem E2E SaaS no navegador, ensaio de
carga, PostgreSQL/RLS, backup/restauração, API externa, inferência IA, mensagem,
cobrança ou deploy. Credenciais/banco reais Electron, lockfiles e tools intactos.
Backend local não homologa produto comercial. Próximos passos no roadmap.

Publicação: commit 210263f enviado por git push -u origin feat/T013-nucleo-saas,
usando helper GitHub CLI somente por comando. Visibilidade PRIVATE confirmada.
API GitHub confirmou main remota ainda em 73c23cb e PR #1 aberto. PR #2 criado
em rascunho pela integração GitHub, base chore/shared-agent-skills; diff de 21
arquivos restrito ao incremento. Não houve merge ou convite do sócio. CI remota
não foi considerada aprovada apenas porque os testes locais passaram.

Data: 2026-10-30.

## Fontes

- ChatDev: https://github.com/OpenBMB/ChatDev
- Revisao instalada: 464a681ba7bda869db97a50c5fa707c9a0fb57a0.
- Local: tools/ChatDev (checkout Git independente).
- Vibe Coding Toolkit: https://github.com/soumatheusgomes/vibe-coding-toolkit
- Revisao consultada: 21b71b68679c11184f49c23168852014bf6dde8b.
- Copia de referencia: pasta temporaria do Windows, sitelead-vibe-toolkit-21b71b6. Nao faz parte do produto; pode ser recuperada pelo commit.
- Roteiro: docs/prompts/11-next-project-bootstrap.md nessa revisao.

## Instalacao e evidencia

- Node.js v24.16.0; Python 3.12.10.
- Backend: uv sync --frozen --python 3.12; 151 pacotes instalados em tools/ChatDev/.venv.
- Frontend: npm ci --no-fund --no-audit; 167 pacotes instalados.
- npm run build: aprovado (Vite 7.3.0).
- Validacao do YAML ChatDev_v1 via python -m check.check: retorno zero.
- pytest tests/test_server_main_reload.py tests/test_code_execution_security.py -q: 76 passed, 1 skipped.
- Aviso upstream de compatibilidade entre requests e versoes de chardet/urllib3; nao impediu os checks. Lockfiles oficiais preservados.
- Backend: http://127.0.0.1:6400/health respondeu healthy.
- Frontend: http://127.0.0.1:5173 respondeu HTTP 200.
- Start-ChatDev.ps1: inicializacao real verificada; usa apenas loopback e registra logs em .runtime.

## Limites

A verificacao visual no navegador integrado falhou duas vezes porque o processo de automacao encerrou; isso nao comprova o layout do painel. Nao houve execucao de agentes com modelo real, cobranca de API, publicacao nem teste funcional do produto.
A chave do provedor ficou vazia. Execucao de codigo permanece desativada por padrao upstream. Configurar modelo/provedor e isolamento precede o uso real do fluxo de desenvolvimento.
O briefing do produto foi recuperado; o bootstrap completo do Toolkit, matriz de capacidades e skills de projeto permanecem pendentes.

## Fluxos importados

O script oficial tools/sync_vuegraphs.py concluiu a importacao de todos os YAMLs da raiz de yaml_instance sem falhas reportadas. O fluxo ChatDev_v1 foi recuperado pelo proxy do frontend em /api/vuegraphs/ChatDev_v1 (38183 caracteres), confirmando a comunicacao entre interface e backend. git status --short no checkout ChatDev retornou vazio apos a instalacao.



## Aplicativo desktop — 31/10/2026

Criados os pontos de entrada Electron, interface local e ponte IPC, com cadastro e edição de leads, conceitos de demonstração e propostas para revisão. SQLite fica no diretório userData do Electron.

Verificações executadas: `npm run build`, `npm test` (1 teste) e `npm run test:e2e` (1 teste). O teste E2E abriu a janela, cadastrou e editou um lead, gerou demonstração e proposta, reabriu o aplicativo e verificou a persistência. Foi repetido com o executável Windows empacotado e diretório temporário. `npm run package` gerou instalador NSIS; ele não foi instalado ou assinado.

Integrações externas, automações completas, publicação, PDF, envio de mensagens e execução de agentes não foram validados. O instalador representa uma etapa inicial, não o produto completo.

## Pesquisa e mockup — atualização

Foi implementada a tela experimental Buscar leads com Places Text Search, paginação até três páginas e filtro dos registros sem website cadastrado; a chave informada permanece em memória e os resultados não são persistidos. Não houve consulta real ao Google. Build e testes de unidade passaram (3 testes); teste E2E passou (1 teste), incluindo abertura do mockup de um lead independente. Não houve teste visual manual nem validação do fluxo Google/WhatsApp em produção. O mockup ainda não gera PDF nem aceita os resultados temporários. O briefing original indica https://github.com/rmyndharis/OpenWA, mas o repositório não foi instalado e o conector não foi validado.

## Prévia em tela cheia e PDF

O mockup de leads independentes abre em uma visualização que ocupa a janela e pode ser salvo como PDF pelo Electron. Os testes automatizados exercitam o botão de exportação usando diálogo simulado e confirmam o arquivo PDF; o layout de teste foi renderizado e inspecionado. Resultados e fotos do Google Places não foram integrados ao mockup ou PDF, e não houve consulta real ao Google. O conteúdo visual ainda é ilustrativo e não corresponde a um site publicado.

## Configuração, cadastro e fotos Google — atualização

A chave do Google é salva criptografada pelo safeStorage do Electron, em `%APPDATA%/Sitelead/credentials`, fora do build, sem exibição posterior. A API não exige URLs de termos e privacidade como parâmetros de pesquisa. O cadastro individual e em lote guarda identificadores; dados são recuperados sob demanda e resultados Google ainda não integram as etapas e propostas do CRM independente. A primeira foto disponível pode ser carregada sob demanda em mockup temporário com créditos; o PDF dessa prévia está desabilitado. Testes isolados com credencial fictícia e respostas simuladas verificaram reinício, preservação da chave, cadastro sem duplicatas, atualização e foto, sem consultar ou cobrar o Google. O instalador/atualização entre versões e a API real não foram testados.

## Unificação dos leads

Os identificadores Google previamente registrados são migrados de forma idempotente para leads com as mesmas ações de edição de etapa, demonstração e proposta. Nomes, endereços e fotos retornados pelo Google são carregados temporariamente para exibição; os dados comerciais e as referências locais são persistidos. O mockup desses leads pode gerar PDF com a atribuição. A permissão para uso e exportação das fotos Google e a operação com API real não foram validadas. A migração foi testada com dados isolados antes de abrir o banco do usuário.

## Preparação verificada em 10/11/2026
Os seis repositórios foram clonados em tools e verificados com origem, HEAD e checkout limpo (docs/tooling-lock.json). @react-pdf/renderer foi instalado como dependência do app e vitest como dependência de desenvolvimento; @playwright/test já existia. npm run build e npm test passaram (4 testes). JavaScript da apresentação passou em node --check; servidor local respondeu HTTP 200 em http://127.0.0.1:3190. Layout ainda não foi validado visualmente no navegador. A publicação externa não concluiu: terminal interativo necessário ao helper Sites retornou acesso negado. Identidade do Site preservada em docs/projeto-web/.openai/hosting.json para retomada. npm relatou 8 vulnerabilidades (7 moderadas e 1 alta); correção não foi aplicada automaticamente. Serviços Supabase/Coolify não foram iniciados nem provisionados.

## Apresentação aos sócios — versão 2
Refeita para apresentar o negócio, em vez de servir como documentação técnica. Quatro mapas: visão do negócio (19 pontos/27 relações), venda (19/26), operação do cliente (25/37), receita e crescimento (19/28). Conexões mostram estrutura e processos interligados; seleção exibe explicação e relações navegáveis. Inclui problema, oferta, estratégia do PDF, escopo da gestão, segmentos, modelo de receita, implantação e decisões dos sócios. Arquivo portátil: docs/Apresentacao-Socios.html.
Validação: JavaScript passou em node --check. Playwright com Chrome instalado percorreu os quatro mapas, abriu detalhes e verificou zoom/enquadramento; nenhuma exceção JavaScript e nenhum transbordamento horizontal em 390px. Capturas desktop e mobile salvas em .runtime; mapas desktop inspecionados visualmente. HTTP local respondeu 200 em 127.0.0.1:3190.
A nova tentativa de publicação conseguiu iniciar o helper Sites, mas write_stdin foi rejeitado pela política: sandbox_approval=false. Nenhuma nova versão externa publicada. Identidade e audiência privada existentes preservadas.

## Colaboração preparada — 11/11/2026
Criado repositório Git próprio na raiz Sitelead, isolado do repositório da pasta pessoal. README, CLAUDE.md e regras comuns orientam Codex e Claude; quadro inicial, decisões e estado compartilhado em docs. Scripts de setup/check/apresentação/sincronização com versões fixadas, templates de PR/issue e workflow Windows/Node 24 preparados.
Verificação local: npm run tools:verify aprovou sete checkouts; npm run check aprovou tipos, quatro testes de regras, build e sintaxe da apresentação; npm run test:e2e aprovou quatro testes Electron com dados temporários. O script de publicação usa repositório privado e autenticação por comando, sem alterar configurações globais.
GitHub CLI 2.103.3 obtido do release oficial cli/cli e SHA-256 comparado com o digest do asset. CLI ainda aguardando login via fluxo de dispositivo; GitHub Actions remoto e convite do sócio não executados neste ponto. O usuário pediu para deixar o convite para quando informar o login.

O teste de instalação limpa identificou que o Node efetivamente instalado e usado nos checks é v26.13.0. A versão comum foi corrigida em .nvmrc, engines, CI, setup e documentação para 26.13.0 (série 26), em vez da referência antiga a 24. Nenhum runtime global foi alterado.


## Reprodução em clone limpo
Foi criado clone independente em diretório temporário, sem node_modules ou artefatos do computador original. npm run setup instalou o lockfile; npm run check aprovou tipos, 4 testes, build e sintaxe da apresentação; npm run test:e2e aprovou 4 casos Electron. npm run tools:sync -- --only spec-kit clonou e verificou a revisão fixada. Nenhum serviço externo ou dado real foi usado.
Repositório principal revisado: dependências, ferramentas externas, .env, segredos, bancos e artefatos locais ficam ignorados. Busca de padrões conhecidos de tokens/chaves nos arquivos staged não encontrou correspondências. Os commits de preparação foram feitos no Git próprio do projeto. A publicação remota depende da autenticação GitHub CLI em andamento; o convite do sócio continua reservado para depois.

## Skills compartilhadas — 11/11/2026
Copiadas da preparação temporária para .agents/skills: react-best-practices e web-design-guidelines (vercel-labs/agent-skills), supabase-postgres-best-practices (supabase/agent-skills) e webapp-testing (anthropics/skills). AGENTS.md orienta uso pelos dois agentes; CLAUDE.md já remete a AGENTS.md. npm run tools:verify aprovou sete checkouts e npm run check aprovou tipos, quatro testes, build e sintaxe da apresentação. Login GitHub CLI iniciado; publicação remota ainda pendente.

## Publicação GitHub — 11/11/2026
CLI autenticada como M4Z1NN. Repositório privado sitelead-studio criado; main, docs/T003-fluxograma-saas e chore/shared-agent-skills enviadas. Visibilidade PRIVATE confirmada pela API. GitHub Actions iniciado; resultado remoto ainda em andamento. Nenhum convite enviado.

## Revisão das quatro skills — 11/11/2026
Skill-creator quick_validate.py aprovou quatro skills canônicas e quatro entradas Claude; destinos dos links e SHA-256 da cópia de regras Vercel conferidos. npm run check passou (tipos, quatro testes, build, sintaxe da apresentação). Nenhuma alteração no código do app nem execução de E2E nesta revisão. Claude Code não foi iniciado; descoberta validada por estrutura documentada, sem afirmar teste comportamental real.

## Google Maps Scraper — 13/11/2026 (T015)
Docker Desktop iniciado; imagem oficial v1.18.2 obtida, digest fixado em
docker-compose.scraper.yml. npm.cmd run scraper:start criou serviço apenas
em 127.0.0.1:3211 (8080 já ocupada). Sem proxy pago ou chave Places.
Primeira coleta real gravou CSV mas bloqueou em Playwright browserContext.Close
(stack Go em .runtime). Após desativar page reuse e limitar pool a 1, segunda
coleta terminou Status ok: 20 empresas examinadas, 2 sem website informado,
aproximadamente 33s. Adaptador discover leu CSV real e retornou os resultados;
não foram cadastrados no perfil real do usuário.

npm.cmd run check passou: tipos, 7 testes locais (jobs/CSV/falhas/timeout,
foto, CRM e campanha sem custo Places), build, 11 cenários SaaS e apresentação.
npm.cmd run test:e2e passou: 4 Electron; incluindo scraper simulado, chave
antiga sentinela preservada, cadastro sem duplicatas, persistência, foto/PDF
e erro offline. Captura da busca inspecionada visualmente.
npm.cmd run tools:verify aprovou oito checkouts. Sem alteração nos lockfiles,
serviços SaaS ou credenciais reais. MAPS-SCRAPER.md contém execução e limites.

## Google Maps Scraper nativo — 21/11/2026

O serviço padrão passou a usar o executável oficial v1.18.2 para Windows x64.
O script baixa o arquivo e verifica o SHA-256 antes de executá-lo. Rode
`npm.cmd run scraper:start` para iniciar em segundo plano, `npm.cmd run scraper:logs`
para diagnóstico e `npm.cmd run scraper:stop` para parar. Os comandos continuam
usando a porta 3211 somente em loopback.

Na transição, foi executado `docker compose -f docker-compose.scraper.yml stop scraper`.
O histórico do contêiner ficou em `.runtime/maps-scraper`. O serviço nativo usa
`.runtime/maps-scraper-windows` e o Sitelead continua usando seu banco de CRM local.

## Instalador Windows da T015 — 21/11/2026

Checkout sincronizado com `origin/feat/T015-maps-scraper` no commit
`430ae692ebd28c61639b44e0e2706df1960c9b5a`. O Node v26.13.0 portátil e o npm
11.20.0 foram executados por caminho explícito em `.runtime/node-v26.13.0-win-x64`.
O Sitelead do checkout principal estava aberto usando `%APPDATA%/siteprospect-ai`;
por isso `npm ci --prefix app` falhou ao remover a DLL de Electron em uso (EPERM).
Para preservar a janela, a instalação e os checks foram feitos no worktree
isolado `../sitelead-studio-package-430ae69`, no mesmo commit, com o lockfile.

Comandos executados no worktree, a partir do PowerShell, usando o runtime portátil
do checkout principal (`../sitelead-studio/.runtime/node-v26.13.0-win-x64`):

```powershell
$portableDir = '..\sitelead-studio\.runtime\node-v26.13.0-win-x64'
$node = Join-Path $portableDir 'node.exe'
$npmCli = Join-Path $portableDir 'node_modules\npm\bin\npm-cli.js'
& $node $npmCli ci --prefix app
& $node $npmCli run check
$env:PATH = "$portableDir;$env:PATH"
& $node $npmCli run test:e2e
& $node $npmCli --prefix app run package
```

`npm ci` concluiu no worktree; reportou 8 vulnerabilidades (7 moderadas, 1 alta)
e scripts de instalação bloqueados pela política existente; nenhuma correção ou
aprovação foi feita. `npm run check` passou: typecheck, 7 testes desktop, build,
11 testes SaaS e sintaxe da apresentação. `npm run test:e2e` passou com 4 testes
Electron, dados temporários e integrações simuladas. O empacotamento gerou NSIS
x64; o builder usou ícone padrão e não assinou o executável.

No checkout principal, a tentativa inicial de `run check` falhou no typecheck
com TS2307 para `@ui-sdk/react/dialog` e `@ui-sdk/react/combobox`. A instalação
seguinte falhou com EPERM na DLL em uso; os checks aprovados foram repetidos
somente após a instalação limpa no worktree isolado.

Instalador copiado para `app/release/SiteProspect AI Setup 0.1.0.exe`;
SHA-256 `3CBD6D3EF86DB68C961117233A26B8431639A0A510358F2FE771ED25E8BD39F8`
(131651667 bytes), igual ao original do worktree. O instalador não foi publicado,
instalado ou aberto. A tentativa interrompida de `npm ci` deixou incompletas as
dependências ignoradas do checkout principal. Para preservá-las enquanto o app
permanecia aberto, copiei somente os 11373 arquivos ausentes do `node_modules`
limpo do worktree; 6533 caminhos existentes foram mantidos e nenhuma cópia
falhou. A DLL bloqueada não foi substituída e seu SHA-256 coincide com o do
worktree. `npm ls --prefix app --depth=0` confirmou as dependências diretas.
Se for necessário reconstruir a instalação depois, feche o Sitelead e execute
`run setup` com o Node/npm portáteis:

```powershell
$portableDir = '.runtime/node-v26.13.0-win-x64'
& "$portableDir/node.exe" "$portableDir/node_modules/npm/bin/npm-cli.js" run setup
```
