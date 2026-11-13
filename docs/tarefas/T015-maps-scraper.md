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
