# Registro de decisões

## D001 — Separar venda e operação (aceita)
Sitelead atende à nossa prospecção e proposta. O SaaS web atende à gestão do estabelecimento. Uma base de produto, personalização por configuração e templates.

## D002 — Proposta visual com PDF padrão (aceita)
Apresentar site e SaaS com a identidade do lead usando modelo pré-pronto, dados confirmados, revisão e versões. PDF de proposta é diferente da apresentação do negócio aos sócios.

## D003 — Colaboração por Git (aceita)
Repositório privado compartilhado, branches por tarefa, PRs revisados pelo outro sócio e validação automática. Codex e Claude usam as mesmas regras e documentos.

## D004 — Fontes externas por manifesto (aceita)
Checkouts independentes em tools, ignorados pelo repositório principal, com URL e commit fixados em tools/manifest.json. Não copiar dependências instaladas para o Git.

## D005 — Fundação local multissegmento (implementada; revisão pendente)
Em 12/11/2026 o usuário autorizou seguir o prompt D:\Videos\PROMPT_CODEX_SAAS_MULTISSEGMENTO.md. Isso permite iniciar a fundação antes do piloto, mantendo T001/T006 em aberto. O escopo passa a incluir outras famílias de serviços, sem presumir módulos clínicos prontos.

Sitelead permanece em app; API operacional local em saas, Node 26 e SQLite próprio, sem dependência ou serviço novo. SQLite é etapa verificável local, não decisão de banco de produção. Não compartilhar dados/credenciais Electron nem converter leads em pacientes. Não criar tabelas vazias para aparentar funcionalidades. Produção, identidade gerenciada, RLS e requisitos regulatórios serão decididos/validados nas etapas próprias. Referências: ARCHITECTURE.md, DATABASE_DESIGN.md e IMPLEMENTATION_ROADMAP.md.

## D006 — Aproveitar recursos em toda solicitação (orientação do usuário)
Em 12/11/2026 o usuário determinou usar os recursos disponíveis sem depender de lembretes em cada mensagem. AGENTS e REGRAS-COMUNS exigem avaliar o conjunto e aplicar todos os recursos pertinentes; docs/RECURSOS.md registra aplicações, evidências e impedimentos. A regra é compartilhada por Codex e Claude neste repositório. Não autoriza ações externas sem relação com o pedido, custos automáticos, mudança global de permissões/autenticação ou alegações de execução sem evidência. Mensagens simples recebem avaliação proporcional. T014 aplica Spec Kit por consulta/adaptação dos templates e verifica os sete checkouts, sem presumir que isso executou agentes/modelos ou serviços.

## Identidade comercial (aceita)

Stylo Hub é o nome da plataforma. Stylo Control é o SaaS de gestão, com as assinaturas Control Plus e Control Pro. A identidade visual usa grafite azulado, branco e roxo.

## Em aberto
- Segmento e região do piloto.
- Preços, diferenciação entre as assinaturas, limites e investimento.
- Responsáveis por produto, vendas, implantação e suporte.
- Provedor de pagamentos, comunicação e hospedagem de produção.
- Login GitHub do sócio (convite por último, conforme pedido).

## D007 — Substituir Places por scraper (13/11/2026)
Pedido explícito do usuário: Google Maps Scraper passa a ser a fonte de busca
do Sitelead. Serviço standalone Docker local, API de jobs e CSV, imagem por
digest e fonte por commit. Sem fallback Places, proxy pago ou nova chave.
Preservar credenciais e referências antigas; snapshots coletados ficam locais.
Detalhes operacionais e limites: MAPS-SCRAPER.md.
