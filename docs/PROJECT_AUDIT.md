# Auditoria do projeto existente

Data: 12/11/2026. Responsável: Codex. Tarefa: T013.
Diretriz: `D:\Videos\PROMPT_CODEX_SAAS_MULTISSEGMENTO.md`, SHA-256
`21114c36103bafbe53059c5b3b0bf900aad9fcd87196c50a7e5b670572b73574`.

## Estado encontrado

O repositório contém o Sitelead comercial funcionando e planejamento de um
segundo produto. Não havia aplicação de gestão em saas. Evoluir este repositório
não significa converter leads comerciais em pacientes ou agenda operacional.

| Área | Evidência | Estado antes de T013 |
| --- | --- | --- |
| Desktop | app/src/main.ts e preload.ts | Electron 45, janela isolada/sandbox, IPC, navegação bloqueada |
| Interface | app/src/ui/main.tsx e style.css | React 19/TypeScript/Vite: busca, configurações, visão geral, leads, demonstrações, propostas |
| Domínio | app/src/domain.ts e server/service.ts | Zod, pontuação de leads, propostas e demonstrações; vários métodos sem tela/IPC |
| Banco | app/src/server/store.ts | node:sqlite local, tabelas JSON, transações e migração de IDs Google; sem tenant |
| Credenciais | google-credential.ts e main.ts | Google protegido por safeStorage; demais provedores recebem vault sem credenciais no lançamento |
| Google | discovery.ts e handlers IPC | Busca temporária, foto com créditos, cadastro de IDs/recuperação; API real pendente |
| Mensagens/IA | integrations.ts e queue.ts | Provedores, custos e fila preliminares; sem operação homologada |
| PDF | main.ts e WebsiteMockup | printToPDF de mockup; proposta comercial versionada com React-pdf pendente |
| HTTP/identidade | package.json e main.ts | Fastify instalado, desktop usa IPC; sem login, sessão ou API SaaS |
| SaaS | saas/README.md e docs/PROJETO-SAAS.md | Apenas planejamento: sem cadastros operacionais, agenda, portais ou financeiro |
| Apresentação | docs/projeto-web/index.html | Artefato comercial separado, não prova de implementação |
| Ferramentas | tools/manifest.json e scripts/sync-tools.mjs | Checkouts externos independentes, não serviços ativos |
| Qualidade | app/tests, app/e2e e CI | 4 testes de regras e 4 Electron; sem testes SaaS |

Node disponível: 26.13.0. Dependências do app: React/DOM, Zod, Fastify/static,
lucide-react e React-pdf. Desenvolvimento: TypeScript, tsx, Vite, esbuild,
Electron Builder, Playwright e Vitest. Testes de regras usam node:test via tsx,
não Vitest. Next, Nest, Prisma, Redis e BullMQ não estão implementados.

## Reaproveitamento e lacunas

Reaproveitar runtime Node, padrão de testes, comandos da raiz, CI e componentes
visuais adequados. Não reutilizar banco genérico de leads para operação clínica.
Faltam identidade SaaS, isolamento, catálogo, equipe, clientes e agenda; portais,
financeiro, cobrança, saúde e integrações são expansão. Reserva precisa de
garantia de conflito no banco, não apenas uma consulta prévia.

Provedores existentes não provam WhatsApp ou IA operacionais; nenhuma chamada
externa foi feita. A auditoria anterior relatou dependências vulneráveis;
T011 segue pendente, sem audit novo ou correção forçada. Saúde exige verificação
regulatória e controle clínico próprios antes de implementação.

Main local estava em 73c23cb. Pull remoto não respondeu e foi interrompido.
Branch T013 incorporou por fast-forward a branch local de skills até b152de8,
preservando os commits anteriores. Atualização remota não foi confirmada.

## Incremento resultante

API local em saas/src com banco próprio, identidade/vínculo/permissões, cadastros
mínimos e reserva/reagendamento/cancelamento auditados. Sem interface SaaS neste
incremento. Desktop, lockfiles, ferramentas e credenciais preservados.
Escopo: SAAS_PRODUCT_SPEC.md; validação/comandos: setup.md; evolução:
IMPLEMENTATION_ROADMAP.md. Não confundir este backend com SaaS comercial pronto.
