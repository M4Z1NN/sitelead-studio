# Estado compartilhado do projeto

## Produtos
- Stylo Hub: página comercial local em `/stylo`, com identidade em grafite azulado, branco e roxo e apresentação das assinaturas Control Plus e Control Pro.
- Sitelead desktop: existe em app; prospecção agora usa Google Maps Scraper local (T015); integrações restantes ainda têm validações pendentes. Prévia local pode exportar PDF; o modelo comercial completo e padronizado ainda será implementado.
- SaaS de gestão: interface web e API locais em saas, com empresa, login/logout, cadastros básicos, agenda individual e caixa. Produção e integrações externas seguem pendentes. Estado por módulo em [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).
- Fluxograma e mapa funcional separados em `docs/FLUXOGRAMA-SAAS.md`: visão proposta de módulos e jornadas, pendente de revisão dos sócios; não representa funcionalidades implementadas.
- Verificação dessa documentação: `npm run check` passou em 11/11/2026 (tipos, quatro testes locais, build e sintaxe da apresentação). Os diagramas não foram renderizados visualmente nem houve testes de um SaaS funcional.
- Apresentação aos sócios: pronta em docs/projeto-web/index.html e cópia portátil docs/Apresentacao-Socios.html.

## Colaboração preparada
- Diretriz de 12/11/2026: aproveitar proativamente os recursos em todas as solicitações/mensagens do projeto, conforme AGENTS, regras comuns e docs/RECURSOS.md. T014 registra matriz de aplicação e bloqueios; não ativa serviços/custos automaticamente.
- Repositório Git próprio na raiz Sitelead, separado da pasta pessoal.
- Regras comuns em docs/REGRAS-COMUNS.md, lidas por AGENTS.md e CLAUDE.md.
- Instalação: npm run setup. Verificação: npm run check. Interface: npm run test:e2e.
- Fontes externas: tools/manifest.json fixa ChatDev e os seis repositórios adicionais. Todos são opcionais para rodar o app; não são serviços de produção.
- GitHub Actions configurado para Windows/Node 26.13; só rodará remotamente após publicação.
- Modelos de PR/issue e quadro inicial em docs/TAREFAS.md.

## GitHub
T013 publicada na branch feat/T013-nucleo-saas, PR em rascunho #2: https://github.com/M4Z1NN/sitelead-studio/pull/2. Base temporária chore/shared-agent-skills para manter o diff restrito; depende da revisão/integração do PR #1. Depois direcionar #2 para main, sem integração automática.

Publicado e verificado em 11/11/2026: https://github.com/M4Z1NN/sitelead-studio (privado). main e as branches docs/T003-fluxograma-saas e chore/shared-agent-skills enviadas.
Publicação: scripts/publish-github.ps1. A CLI está disponível localmente em .local-tools/gh/bin/gh.exe; essa pasta não entra no Git. Login no terminal é separado da conexão do aplicativo.
Convite do sócio: intencionalmente por último; aguardando o usuário informar seu login.

## Próximo trabalho de produto
T013 inicia a fundação SaaS por autorização do prompt multissegmento em 12/11/2026. Próximo incremento: decisão de identidade/banco de produção, sessão web, CRUD completo e interface mínima com disponibilidade real. T001/T006 continuam necessários para validar o piloto; T002 e a revisão de T003 permanecem pendentes.

## Limites conhecidos
Credenciais e bases reais são locais e não compartilhadas. Publicação da apresentação por Sites ficou bloqueada pela política do terminal; o HTML portátil pode ser enviado ao sócio. O audit anterior relatou dependências vulneráveis, a tratar em tarefa específica sem correção forçada ou quebra silenciosa.
## Última validação
12/11/2026 — T013: npm.cmd run check aprovado (tipos, 4 testes desktop, build, 11 cenários SaaS e sintaxe da apresentação); npm.cmd run test:e2e aprovado (4 Electron com perfis temporários e integrações simuladas). Sem interface/produção SaaS. Comandos e falhas de ambiente em setup.md; roadmap em IMPLEMENTATION_ROADMAP.md.

Clone limpo: setup, check, 4 testes de regras, 4 testes de interface e sincronização do Spec Kit passaram com Node 26.13.0. Autenticação concluída e código enviado ao GitHub; o convite será feito por último.

Quatro skills de apoio incorporadas em .agents/skills para compartilhamento por Git entre Codex e Claude. Branch enviada ao GitHub para revisão por pull request.


Skills revisadas: entradas de descoberta em .claude/skills apontam para .agents/skills; React limitado à stack presente, PostgreSQL restrito ao SaaS quando adotado, testes orientados ao Playwright/TypeScript/Electron existente. Regras de interface locais com commit/hash registrados. Validação estrutural das oito entradas, links canônicos, hash e npm run check aprovados. Descoberta em sessão real do Claude ainda não foi testada.

## T015 — Fonte de prospecção substituída (13/11/2026)
Busca e campanhas usam Google Maps Scraper standalone nativo no Windows, sem chave ou
chamadas Places. Dados cadastrados persistem localmente; referências antigas
e credenciais preservadas. Serviço em 127.0.0.1:3211, iniciado e validado.
Coleta real pequena: Campinas/Cambuí, barbearia; 20 empresas examinadas,
2 sem website informado. Não comprova cobertura, qualidade comercial ou
inexistência de site. Dados reais ficaram apenas em .runtime, fora do Git.

Imagem v1.18.2 fixada por digest. Reutilização de página desativada e pool de
browser 1 após travamento observado no encerramento de contexto Playwright;
segunda coleta concluiu com Status ok. Execução futura pode sofrer bloqueios.
Check local: tipos, 7 testes desktop/integração, build, 11 cenários SaaS e
sintaxe da apresentação aprovados. Quatro testes Electron com respostas
simuladas e perfil temporário aprovados; tela de busca inspecionada por captura.
Oito checkouts externos verificados. Operação em MAPS-SCRAPER.md.

T015 publicada para revisão no PR em rascunho #4:
https://github.com/M4Z1NN/sitelead-studio/pull/4
Base docs/T014-uso-dos-recursos preserva dependências anteriores; sem merge
automático. Verificações locais aprovadas; CI remoto ainda não confirmado.
