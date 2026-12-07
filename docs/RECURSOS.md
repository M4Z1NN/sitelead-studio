# Uso dos recursos disponíveis

Diretriz solicitada pelo usuário em 12/11/2026. Aplica-se a toda mensagem e
solicitação dentro deste projeto, por Codex ou Claude. Entrada obrigatória em
AGENTS.md; procedimento em REGRAS-COMUNS.md. Não altera configurações globais nem
garante persistência fora deste repositório.

Objetivo: aproveitar proativamente o conjunto disponível, usando todos os
recursos pertinentes ao resultado. A disponibilidade deve ser considerada
antes de criar uma solução própria. Consulta a todos os recursos não significa
executar ferramentas sem relação com a tarefa. A autorização da ação continua
dependendo do pedido e das permissões do ambiente.

## Fontes e recursos do projeto

| Recurso | Aplicação obrigatória quando pertinente | Estado/evidência e limites |
| --- | --- | --- |
| Código app/ e saas/ | Reutilizar implementação e contratos antes de substituir stack ou recriar funcionalidades | Desktop existente e API SaaS local; não compartilhar banco/credencial entre produtos |
| README, PRODUCT e docs/ | Estado, decisões, tarefas, aceite, arquitetura e histórico de validação | Memória compartilhada; não confundir planejamento com produto entregue |
| tools/manifest.json + tools:verify | Conferir origem, revisão e alterações antes de usar/atualizar checkout | Sete checkouts verificados em 12/11/2026; upstream e lockfiles preservados |
| github/spec-kit | Estruturar especificação, plano, histórias, aceite e tarefas de funcionalidades substanciais | Templates locais disponíveis. Pode aplicar os templates sem instalar CLI; declarar qual modalidade foi usada |
| OpenBMB/ChatDev | Avaliar fluxos de desenvolvimento assistido quando trouxerem benefício à tarefa | Checkout verificado. Instalação anterior não valida inferência; provedor, custo e isolamento precisam de configuração/validação antes de execução com modelo |
| diegomura/react-pdf | Gerar propostas/documentos PDF programáticos e versionados | @react-pdf/renderer instalado no app; exportação atual de mockup usa Electron, não comprova novo template React-pdf |
| supabase/supabase | Avaliar dados, identidade, isolamento e arquivos privados do SaaS antes de criar infraestrutura equivalente | Checkout verificado, sem serviço de produção homologado; avaliar integração sem substituir SQLite do desktop |
| microsoft/playwright | Fluxos de interface, regressão, capturas, responsividade e testes ponta a ponta | @playwright/test instalado; quatro testes Electron locais aprovados em T013; não equivale a E2E do SaaS |
| vitest-dev/vitest | Avaliar/reutilizar suíte de regras, componentes e mocks nas novas entregas | Vitest instalado; testes atuais usam node:test/tsx. Não migrar só para declarar uso; justificar escolha e compatibilidade |
| coollabsio/coolify | Preparar implantação, ambiente, monitoramento e rollback quando o escopo alcançar hospedagem | Checkout verificado; não comprova servidor, conta ou deploy operacional. Preparar configuração revisável antes de publicar |
| Vibe Coding Toolkit | Consultar bootstrap e matriz de capacidades quando a tarefa exigir preparação do ambiente | Referência registrada em setup.md; não consta dos sete checkouts do manifesto e bootstrap completo não foi comprovado |
| REA / reverse-engineer-anything | Artefatos distribuídos, comparação de versões e engenharia reversa com evidências | Skill v49 e `rea-agents@6.8.0` registrados no Codex local. A CLI analisou JavaScript de teste e o servidor MCP respondeu a `initialize` e `tools/list` com 229 ferramentas. Provedores nativos opcionais ficaram fora do escopo. |
| Git/GitHub e CI | Branch, revisão, PR, validações remotas e sincronização dos sócios | Usar conector quando suficiente; CLI existente para Git/autenticação por comando. Check local e CI são evidências distintas |

As URLs e revisões exatas dos sete checkouts estão em `../tools/manifest.json`;
não duplicar versões que possam divergir. Reproduzir por `npm.cmd run tools:sync`;
verificar por `npm.cmd run tools:verify`. Sincronização não inicia serviços.

## Skills e ferramentas por escopo

| Escopo | Recursos a aplicar |
| --- | --- |
| React/Next | .agents/skills/react-best-practices/SKILL.md; usar stack real, sem migrar por preferência |
| Interface/acessibilidade | .agents/skills/web-design-guidelines/SKILL.md; regras versionadas, revisão visual e capturas sem dados reais |
| PostgreSQL/Supabase | .agents/skills/supabase-postgres-best-practices/SKILL.md antes de esquema/SQL/RLS/migração ou diagnóstico; não pressupor que testes SQLite comprovam PostgreSQL |
| Testes de interface | .agents/skills/webapp-testing/SKILL.md; Playwright/TypeScript e perfis temporários |
| Instruções/configuração Codex e OpenAI | Skill OpenAI Docs disponível na sessão e documentação oficial; não alterar autenticação/aprovação global |
| Novas skills | Catálogo da sessão; find-skills/skill-installer/skill-creator quando houver pedido ou lacuna pertinente, sem instalar por rotina |
| Documentos, planilhas, apresentações e PDF | Skills de artefatos correspondentes; renderização e verificação adequadas à entrega |
| Diagramas e explicações | Mermaid ou skill de visualização quando ajudar compreensão; não gerar visual sem finalidade |
| Imagens e vídeos | Skills de imagem/OpenArt/Hypit conforme formato e pedido; geração tem custo/tempo e não é necessária para tarefas sem conteúdo visual |
| Serviços externos e dados conectados | Descobrir ferramentas pertinentes pelo catálogo da sessão; preferir conector suficiente antes do navegador; não consultar Outlook/Teams ou outras contas sem relação com o pedido |
| Navegador/desktop | Ferramenta específica primeiro; computer-use quando for necessário operar interface real |
| Trabalho por outros agentes | Aplicar regras vigentes de delegação, autorização e isolamento; não confundir subagente Codex com execução ChatDev |

O catálogo instalado muda entre sessões: esta matriz não afirma que toda skill,
conta ou conector está autenticado. Consultar disponibilidade antes de prometer
execução. Recursos anteriormente excluídos pelo usuário continuam excluídos;
esta diretriz não reativa FreeLLMAPI, SupoClip, MoneyPrinterTurbo, Claw3D,
Habblaud ou VoiceStudio.

## Registro mínimo por implementação

Registrar na tarefa, no plano ou no PR, sem criar relatórios duplicados:

| Recurso pertinente | Aplicação concreta | Evidência / impedimento / próxima ação |
| --- | --- | --- |
| Recurso escolhido | O que será reaproveitado, lido ou executado | Comando, arquivo, teste, resultado ou dependência externa |

Não marcar um recurso como executado apenas por lê-lo ou ter seu pacote
instalado. Não registrar segredos. Para mensagens simples, responder diretamente
com as fontes/ferramentas pertinentes, sem exigir uma tabela em cada resposta.

## Aplicação imediata ao SaaS

1. Usar Spec Kit para organizar o próximo incremento com histórias e aceite,
   aproveitando PROJECT_AUDIT, SAAS_PRODUCT_SPEC e roadmap existentes.
2. Avaliar Supabase para identidade, RLS e arquivos antes de ampliar a solução
   própria de produção; aplicar a skill PostgreSQL no trabalho correspondente.
3. Implementar interface React com as skills React/interface e validar com
   Playwright/webapp-testing; manter API, dados e permissões reais.
4. Avaliar Vitest para novos testes e compatibilidade com as suítes atuais;
   conservar regressões de isolamento/concorrência já aprovadas.
5. Aplicar React-pdf às propostas comerciais quando implementar T002/T004/T005.
6. Avaliar ChatDev com provedor/isolamento/custos verificáveis; não simular uso
   de modelo nem iniciar execução cobrada sob a justificativa de usar tudo.
7. Preparar Coolify quando chegar à homologação/deploy, com revisão concreta,
   backup/restauração e rollback antes de publicação autorizada.

## Evidência desta orientação (T014)

- Spec Kit: consultados templates spec-template.md, plan-template.md e
  tasks-template.md na revisão fixada; estrutura de histórias/aceite/tarefas
  adaptada em docs/tarefas/T014-uso-dos-recursos.md. Não executada CLI Spec Kit.
- Sete checkouts: npm.cmd run tools:verify aprovado; não houve atualização,
  inferência, provisionamento ou modificação upstream.
- OpenAI Docs: consultada documentação oficial sobre instruções por AGENTS.md:
  https://learn.chatgpt.com/docs/agent-configuration/agents-md.
- Demais recursos: classificados por escopo acima; esta tarefa é de instruções,
  sem mudança React/SQL, artefato PDF ou implantação que justificasse executá-los.

T015 (13/11/2026): oitavo checkout, gosom/google-maps-scraper, fixado no manifesto.
Fonte vigente de prospecção: REST standalone local. Executável oficial Windows x64
fixado por SHA-256 em app/src/server/scraper-runtime.mts. A imagem anterior segue documentada
em docker-compose.scraper.yml e o checkout upstream permanece preservado.
Veja docs/MAPS-SCRAPER.md.
