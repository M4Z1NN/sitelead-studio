# T015 — Substituir Places por Google Maps Scraper

Responsável: Codex. Estado: revisão. Autorização: usuário solicitou usar
gosom/google-maps-scraper em vez da integração Places.

Aceite: busca e campanhas sem chave/endpoint Places; cadastro sem duplicatas,
dados recuperáveis após reinício, demonstrações/PDF preservados; credenciais
antigas intocadas; execução local reproduzível e testes de falha/conclusão.

| Recurso | Uso concreto | Evidência/bloqueio |
| --- | --- | --- |
| app, SQLite, IPC | Reutilizar CRM e referências existentes | Inspecionados |
| gosom/google-maps-scraper | Serviço local, REST jobs e CSV | Checkout upstream limpo e revisão fixada no manifesto |
| Docker | Execução isolada, porta apenas loopback | Docker instalado; daemon iniciado para esta tarefa |
| Skills React, interface e webapp-testing | Interface sem chave, estados assíncronos e regressão Electron | SKILL.md e critérios locais consultados |
| node:test e Playwright existentes | Contratos HTTP simulados e fluxos reais IPC/SQLite com perfil temporário | 7 testes locais e 4 Electron aprovados |
| Git/GitHub | Branch T015, diff e revisão | Base preserva T013/T014 ainda não integradas |
| Places | Retirar chamadas; preservar arquivo de credencial sem leitura/migração destrutiva | Não haverá fallback automático |
| Supabase, Coolify, ChatDev, IA/mensageria | Sem aplicação nesta troca de fonte local | Adiados: não necessários ao aceite |

Não confundir simulação de resultados com coleta real. Sem proxies pagos ou
envio de mensagens. Cobertura é parcial e ausência de website exige revisão.

## Resultado e evidências
- Recursos aplicados/executados: adaptador REST standalone, Docker com imagem
  por digest, SQLite/IPC/React existentes, node:test e Playwright. Não se
  instalou nova dependência no app nem se executaram modelos/serviços pagos.
- npm.cmd run check: tipos, 7 testes locais, build, 11 cenários SaaS e sintaxe
  da apresentação aprovados. npm.cmd run test:e2e: 4 aprovados com perfil
  temporário, scraper simulado, erro offline, foto/PDF e credencial antiga
  sentinela preservada. Captura scraper-search.png inspecionada visualmente.
- npm.cmd run tools:verify: oito checkouts limpos e revisões conferidas.
- Execução real por discover: 20 empresas examinadas, 2 sem website informado;
  job a8027f35-8f1c-4b49-ae0d-f63a7d17501a terminou Status ok em aproximadamente
  33 segundos. Consulta de teste: barbearia no Cambuí, Campinas/SP.
- Primeira tentativa real travou em browserContext.Close após coletar dados;
  stack Go confirmou bloqueio no Playwright. Contêiner próprio foi reiniciado
  para diagnóstico; configuração sem page reuse e pool 1 concluiu segunda
  coleta. Sem alteração de fonte/lockfile upstream. Trabalho antigo permanece
  no histórico local do scraper; não foi importado para a base do usuário.
- Imagem OCI v1.18.2 declara revisão 146aefe83844960bb534f335261a4435783a58cc;
  checkout e manifesto fixados nessa revisão. Não houve rebuild independente.
- Coleta real não comprova cobertura comercial nem testes reais das demais
  integrações. Consulta individual de referência antiga por scraper ainda
  depende da disponibilidade do estabelecimento.
- Dados reais e rastros de diagnóstico somente em .runtime, ignorados.
- Próximo: testar segmento/cidade do piloto e avaliar qualidade dos contatos;
  PDF comercial T002/T004/T005 continua trabalho separado.

T015 publicada para revisão no PR em rascunho #4:
https://github.com/M4Z1NN/sitelead-studio/pull/4
Base docs/T014-uso-dos-recursos preserva dependências anteriores; sem merge
automático. Verificações locais aprovadas; CI remoto ainda não confirmado.


## Ajustes da busca manual

Para restaurar a última busca, reutilizar SQLite, IPC e as ações da lista
existente. Usar o Playwright com perfil temporário e respostas simuladas
para conferir a restauração após reiniciar.

Reutilizar o seletor do UI SDK, os nichos do CRM e o scraper Docker existente.
Usar a lista oficial do IBGE em arquivo local para evitar dependência de rede
nos filtros. Validar navegação e busca com o Playwright já instalado.

Consulta de localidades: https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado
A lista inclui 27 UFs e 5.571 localidades da consulta. O catálogo de tipos usa
os nichos existentes e também aceita um termo personalizado.

A busca manual usa profundidade 2 e consulta o estado do trabalho a cada
750 ms. Isso reduz o trabalho de coleta e pode diminuir a cobertura.
Campanhas e consultas legadas mantêm os parâmetros anteriores.

Validação: npm.cmd run build, npm.cmd --prefix app test (7 aprovados) e
npm.cmd run test:e2e (4 aprovados). O cenário de prospecção simulou a troca
de aba com uma coleta em andamento e confirmou o retorno dos resultados.
A API local retornou HTTP 200. A latência de uma nova coleta real não foi medida.

## Serviço nativo no Windows

Reutilizar o executável oficial da mesma versão, o contrato REST e o endereço
local do Sitelead. PowerShell e Node existentes operam o processo. O Compose
é referência da execução anterior e permite recuperar o histórico Docker.
O checkout upstream e os dados do CRM permanecem separados.

A última busca manual concluída é gravada no SQLite com filtros, horário e
resultados, inclusive quando a busca retorna zero oportunidades. Uma busca
com erro preserva o histórico anterior. O botão de histórico restaura a mesma
lista e as ações de cadastro, mockup e PDF. A foto é carregada sob demanda a
partir da URL registrada.

Validação: npm.cmd run build, npm.cmd --prefix app test (7 aprovados) e
npm.cmd run test:e2e (4 aprovados). O cenário Electron restaurou a busca após
reiniciar, com o scraper simulado como indisponível, e conferiu cadastro
individual e em lote, mockup com foto simulada, PDF e preservação do histórico
após erro.

Validação nesta máquina: SHA-256 do binário igual ao digest da release.
`npm.cmd run scraper:start` iniciou o processo Windows e a segunda chamada
reconheceu o serviço ativo. `npm.cmd run scraper:logs` mostrou a instalação do
Chromium. A API respondeu HTTP 200 e uma coleta pelo adaptador `discover`
em Campinas/SP examinou 20 empresas e retornou 2 sem site informado em
154 segundos, incluindo o primeiro download do Playwright. O serviço ficou ativo.

## Inicialização automática pelo Electron

Reutilizar executável e checksum da release, o Playwright do scraper e a API
local. Compartilhar a preparação entre Electron e comandos de manutenção.
Validar o instalador com perfil temporário. Docker e alterações ao upstream
dispensados neste fluxo.

Validação: `npm.cmd --prefix app run package` gerou o instalador NSIS x64.
A primeira abertura do aplicativo empacotado com um perfil temporário baixou
o executável e o Chromium, verificou o SHA-256 e iniciou a API em 113 segundos.
Uma busca real pelo adaptador do aplicativo examinou 20 estabelecimentos em
Campinas, 2 sem site informado. Depois do teste, o serviço do checkout foi
restaurado. `npm.cmd --prefix app test` aprovou 7 testes e
`npm.cmd run test:e2e` aprovou 4 cenários com scraper simulado.

## Empacotamento Windows — 21/11/2026

| Recurso | Uso concreto | Evidência / bloqueio |
| --- | --- | --- |
| Node/npm portáteis | Rodar checks e empacotamento sem alterar configuração global | Node v26.13.0 e npm 11.20.0 em `.runtime/node-v26.13.0-win-x64` |
| Git worktree | Isolar dependências/build enquanto o app do checkout principal estava aberto | `../sitelead-studio-package-430ae69`, HEAD `430ae692ebd28c61639b44e0e2706df1960c9b5a` |
| Lockfile do app | Instalar dependências reproduzíveis no worktree | `npm ci --prefix app` concluído |
| Checks do produto | Typecheck, testes, build e fluxos Electron com perfil temporário | `npm run check` passou (7 desktop, 11 SaaS); `npm run test:e2e` passou (4) |
| electron-builder | Gerar NSIS x64 local, sem assinatura/publicação | `npm --prefix app run package` gerou `SiteProspect AI Setup 0.1.0.exe`; SHA-256 `3CBD6D3EF86DB68C961117233A26B8431639A0A510358F2FE771ED25E8BD39F8` |
| Checkout principal | Receber apenas o instalador gerado | `app/release/SiteProspect AI Setup 0.1.0.exe`, 131651667 bytes; hash conferido após cópia |
| Sitelead em execução | Preservar processo/perfil real do usuário | `npm ci` no checkout principal bloqueado por EPERM na DLL Electron em uso; 11373 arquivos ausentes foram copiados aditivamente do worktree sem sobrescrever os 6533 existentes. `npm ls --prefix app --depth=0` confirmou dependências; SHA-256 da DLL bloqueada permaneceu igual |

Limites: instalador não instalado, aberto ou publicado; assinatura não configurada.
`npm ci` no worktree reportou 8 vulnerabilidades e scripts de instalação
bloqueados pela política existente. Nenhuma correção, alteração de lockfile,
credencial ou dado local foi feita.
