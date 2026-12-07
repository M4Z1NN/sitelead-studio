# Quadro inicial de tarefas

Estados: a definir → pronta → em andamento → revisão → concluída. Um responsável por tarefa; atualizar na mesma branch do trabalho.

| ID | Tarefa | Estado | Responsável | Critério de aceite |
| --- | --- | --- | --- | --- |
| T001 | Escolher segmento e perfil do piloto | A definir | Sócios | Perfil, rotina e hipóteses de demanda documentados; sem promessas de produto pronto. |
| T002 | Especificar PDF comercial padrão | Pronta | A assumir | Estrutura por segmento, dados de marca, blocos, revisão e versionamento definidos. |
| T003 | Desenhar jornada do SaaS | Revisão | Codex | Fluxo do cliente e do gestor com regras de agenda, recursos, atendimento e caixa; alinhado à apresentação. Proposta em `docs/FLUXOGRAMA-SAAS.md`, pendente de revisão dos sócios. |
| T004 | Implementar kit de marca no Sitelead | Depende de T002 | A assumir | Campos e validações; credenciais e dados locais preservados. |
| T005 | Implementar PDF comercial com React-pdf | Depende de T002/T004 | A assumir | PDF real, acentos, nomes longos, imagens ausentes, paginação e versão testados. |
| T006 | Validar demanda e proposta com piloto | Depende de T001/T002 | Sócios | Registrar feedback e decisão de avançar/ajustar. |
| T007 | Especificar arquitetura SaaS e dados | Depende de T003 | A assumir | Empresas isoladas, usuários, permissões, entidades, integrações e decisões registradas. |
| T013 | Auditar prompt multissegmento e implementar fundação local SaaS | Revisão | Codex | Auditoria, especificação, arquitetura, banco e roadmap; API local empresa/login/cadastros/reserva com isolamento, conflito no banco e testes. PR #2 em rascunho, dependente do #1; não conclui T008 nem homologa produção. |
| T014 | Tornar obrigatório o aproveitamento dos recursos disponíveis | Revisão | Codex | Regra compartilhada AGENTS/Claude, matriz de recursos e evidências, aplicação proporcional em toda mensagem; plano e aceite em docs/tarefas/T014-uso-dos-recursos.md. Branch docs/T014-uso-dos-recursos. |
| T008 | Implementar núcleo operacional SaaS | Depende de T006/T007 | A assumir | Login, empresa, catálogo, profissionais, clientes, agenda e atendimento com testes de isolamento e conflito. |
| T009 | Homologar e preparar produção | Depende de T008 | A assumir | Fluxos críticos, pagamentos quando integrados, backup/restauração e rollback comprovados. |
| T011 | Avaliar vulnerabilidades das dependências | Pronta | A assumir | Exposição avaliada e atualização compatível validada; sem correção forçada. |
| T010 | Convidar sócio no GitHub | Aguardando login | Usuário + assistente | Convite enviado somente após receber login e publicação do repositório privado. |

Trabalho paralelo inicial sugerido: uma pessoa em T002; outra em T003. As decisões comerciais de T001 são conjuntas. Cada uma usa branch própria e evita editar os mesmos arquivos sem acordo.

| T012 | Compartilhar skills entre Codex e Claude | Revisão | Codex | Quatro skills canônicas e entradas Claude em .claude/skills; escopo Electron/SQLite corrigido, regras visuais fixadas por commit/hash. Oito entrypoints, referências e check local validados. Publicado no PR #1; aguarda revisão do sócio. |

| T015 | Substituir Places por Google Maps Scraper | Revisão | Codex | Busca/campanhas sem Places, persistência, operação Docker local e testes. docs/tarefas/T015-maps-scraper.md |

| T016 | Excluir itens do CRM desktop | Revisão | Codex | Lixeira em cada item com ícone Lucide, confirmação na interface pelo Dialog do UI SDK e exclusão transacional no SQLite. `npm.cmd run build` concluído e `npm.cmd run test:e2e` com 4 testes aprovados, incluindo foco em Cancelar, Escape, exclusão das três entidades e persistência após reinício. |

| T017 | Aplicar a paleta do checklist ao Sitelead | Revisão | Codex | CSS analisado com PostCSS e oito pares de contraste verificados. `npm.cmd run build` concluído. Playwright confirmou as cores renderizadas do fundo, painel e botão principal em um perfil temporário. |

| T018 | Roteamento local do Codex por mensagem | Revisão | Codex | Heurística e retomada do pacote v2 adaptadas para Node. OpenAI Docs e Graphify consultados. Os cinco perfis, persistência do ID e retomada foram verificados localmente, sem inferência real. [Uso](CODEX-CHAT.md). |
| T019 | Referência Salon e núcleo web Sitelead | Em andamento | Codex | REA para observação autorizada; Node/SQLite e API existentes para persistência; interface nativa sem nova cadeia de build; Playwright instalado para aceite. PostgreSQL, integrações e deploy dependem de decisões e validações próprias. Evidências em REA_ANALYSIS.md. |
| T020 | Organizar operação do Stylo Control e receber mercadorias | Em andamento | Codex | Reaproveitar interface web, SQLite, auditoria e Playwright. Aplicar diretrizes locais de interface. Verificar agenda, cadastros, saldo por unidade, importação XML e duplicidade. Consulta SEFAZ depende de configuração fiscal autorizada. |
