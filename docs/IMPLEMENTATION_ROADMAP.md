# Roadmap de implementação

Diretriz para todos os incrementos: aplicar docs/RECURSOS.md. Antes de expandir
a fundação, registrar uso concreto de Spec Kit, avaliação de Supabase/identidade,
skills correspondentes e estratégia Vitest/Playwright. React-pdf, ChatDev e
Coolify entram nas etapas pertinentes, com impedimentos e evidências explícitos.

12/11/2026. Escopo: SAAS_PRODUCT_SPEC.md. P0=fundação, P1=piloto,
P2=expansão, P3=escala. Esforço relativo P/M/G/GG não é prazo comercial.

| Item | Prioridade/esforço | Classificação | Dependências | Aceite |
| --- | --- | --- | --- | --- |
| Auditoria/especificação/arquitetura T013/T007 | P0/M | Implementada e validada localmente; revisão pendente | Repositório e prompt | Cinco documentos, diferenças e limites explícitos |
| Identidade/tenant por API T013 | P0/M | Implementada e validada | Auditoria | Cadastro/login/logout, vínculo, sessão e testes negativos |
| Cadastros mínimos/agenda individual T013 | P0/G | Implementada e validada | Identidade | Criar/listar, jornada, conflito no banco, reagendar/cancelar e auditoria |
| CRUD/configuração completos | P0/G | Implementada parcialmente | T013 | Editar/inativar com histórico, dados da empresa e regras configuráveis |
| Identidade comercial | P0/G | Implementada parcialmente | E-mail e decisão identidade | Convites, verificação, recuperação, MFA, dispositivos e revogação |
| Banco/isolamento de produção | P0/G | Bloqueada por decisão externa; solução local disponível | Provedor/infra | Migrações, RLS/permissões, conflitos, restauração e CI real |
| Interface operacional | P1/G | Não implementada | API, sessão web, piloto | Onboarding→catálogo→agenda no navegador com E2E/visual |
| Disponibilidade/recursos | P1/G | Implementada parcialmente (jornada/ocupação) | Agenda mínima | Slots únicos, salas, bloqueios, feriados, capacidade e fusos |
| Agenda avançada/estados | P1/GG | Não implementada | Disponibilidade | Múltiplos serviços, recorrência, grupos, espera e transições |
| Portais público/profissional/cliente | P1/GG | Não implementada | Sessão web, disponibilidade, RBAC | Reservas reais e acesso mínimo testado |
| Atendimento/PDV/financeiro | P1/GG | Não implementada | Agenda/contratos monetários | Finalização e estornos sem duplicar efeitos |
| Gateway/cobrança SaaS | P1/G | Bloqueada por integração/decisão externa | Provedor/conta/sandbox | Webhooks autenticados, idempotência, taxas e conciliação |
| Comissões/pacotes/assinaturas | P2/GG | Não implementada | Vendas/pagamentos | Regras, utilização, reversão, renovação e inadimplência |
| Saúde/odontologia/veterinária | P2/GG | Bloqueada por validação regulatória/produto | Especialistas, acesso e arquivos privados | Odontograma/prontuário/plano real e auditado |
| Estoque/fidelidade/marketing | P2/GG | Não implementada | Eventos/consentimento | Movimentos, reversão e automações deduplicadas |
| WhatsApp oficial/inbox | P2/G | Bloqueada por integração externa | Canal autorizado por empresa | Webhook/templates reais, opt-out e atendimento humano |
| IA administrativa | P2/G | Não implementada no SaaS | Ferramentas internas/provedor | Reserva real antes de confirmar, sem inventar horários; custo por tenant |
| Dashboard/relatórios/admin SaaS | P2/GG | Não implementada | Eventos, planos, pagamentos | Indicadores reais, filtros, limites/preços dinâmicos |
| Homologação/produção T009 | P3/GG | Não implementada | Piloto/etapas anteriores | Carga, recuperação, alertas, implantação e rollback |
| Dependências desktop T011 | P0/M | Necessita correção (avaliação pendente) | Audit atualizado | Avaliar exposição e atualizar sem force/quebra |
| Extrair core SaaS por domínio | P1/M | Necessita refatoração antes de expansão | Próximo incremento | Fronteiras tipadas mantendo contratos/garantias |

T013 entrega backend local por API; não conclui T008 nem remove validação
comercial T001/T006. Pedido atual autoriza fundação antes do piloto, sem presumir
segmento, preço, provedor, conformidade ou produção. Próximo incremento:
decidir identidade/banco de produção, implementar sessão web, CRUD completo,
interface mínima do gestor e disponibilidade real. Sem credenciais, avançar
contratos/testes locais sem simular sucesso de integração.

Qualidade: npm.cmd run saas:test aprovou 11 cenários de HTTP local/SQLite
temporário, incluindo duas conexões concorrentes, permissões, tenant, jornada,
rollback, versão, expiração/logout e entradas. Check completo e quatro E2E
Electron aprovados; detalhes em setup.md. Sem E2E SaaS no navegador, ensaio de carga,
teste PostgreSQL, inferência IA, provedor real, validação regulatória ou deploy.
