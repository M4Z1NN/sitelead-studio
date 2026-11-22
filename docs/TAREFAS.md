# Quadro inicial de tarefas

Estados: a definir → pronta → em andamento → revisão → concluída. Um responsável por tarefa; atualizar na mesma branch do trabalho.

| ID | Tarefa | Estado | Responsável | Critério de aceite |
| --- | --- | --- | --- | --- |
| T001 | Escolher segmento e perfil do piloto | A definir | Sócios | Perfil, rotina e hipóteses de demanda documentados; sem promessas de produto pronto. |
| T002 | Especificar PDF comercial padrão | Pronta | A assumir | Estrutura por segmento, dados de marca, blocos, revisão e versionamento definidos. |
| T003 | Desenhar jornada do SaaS | Pronta | A assumir | Fluxo do cliente e do gestor com regras de agenda, recursos, atendimento e caixa; alinhado à apresentação. |
| T004 | Implementar kit de marca no Sitelead | Depende de T002 | A assumir | Campos e validações; credenciais e dados locais preservados. |
| T005 | Implementar PDF comercial com React-pdf | Depende de T002/T004 | A assumir | PDF real, acentos, nomes longos, imagens ausentes, paginação e versão testados. |
| T006 | Validar demanda e proposta com piloto | Depende de T001/T002 | Sócios | Registrar feedback e decisão de avançar/ajustar. |
| T007 | Especificar arquitetura SaaS e dados | Depende de T003 | A assumir | Empresas isoladas, usuários, permissões, entidades, integrações e decisões registradas. |
| T008 | Implementar núcleo operacional SaaS | Depende de T006/T007 | A assumir | Login, empresa, catálogo, profissionais, clientes, agenda e atendimento com testes de isolamento e conflito. |
| T009 | Homologar e preparar produção | Depende de T008 | A assumir | Fluxos críticos, pagamentos quando integrados, backup/restauração e rollback comprovados. |
| T011 | Avaliar vulnerabilidades das dependências | Pronta | A assumir | Exposição avaliada e atualização compatível validada; sem correção forçada. |
| T012 | Checklist de preparação para início do negócio | Revisão | Codex | Área responsiva integrada ao Sitelead com etapas, prioridade, progresso por etapa e total, persistência local e orientação de prontidão; sem alegações de conformidade. |
| T010 | Convidar sócio no GitHub | Aguardando login | Usuário + assistente | Convite enviado somente após receber login e publicação do repositório privado. |

Trabalho paralelo inicial sugerido: uma pessoa em T002; outra em T003. As decisões comerciais de T001 são conjuntas. Cada uma usa branch própria e evita editar os mesmos arquivos sem acordo.
