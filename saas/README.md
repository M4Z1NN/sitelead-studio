# Stylo Control — execução local

Node 26.13 serve a interface web e a API local de empresa, conta, catálogos,
agenda individual e caixa. Para abrir a interface, use http://127.0.0.1:3210/.
O site comercial Stylo Hub está em http://127.0.0.1:3210/stylo.
Sitelead desktop permanece em app, com dados/credenciais separados.

Da raiz em PowerShell:

```powershell
npm.cmd run saas:test
npm.cmd run saas:start
```

API: http://127.0.0.1:3210. GET /health informa modo local.
Banco: .runtime/saas/local.sqlite, ignorado pelo Git. SAAS_PORT troca porta;
bind permanece no loopback. A interface usa a mesma origem e a API também
aceita clientes HTTP locais.
Guarde token Bearer em memória; não registrar senha/token em logs ou arquivos.
Crie credenciais exclusivas para a conta local. Recarregar a página exige novo login.

| Método/rota | Entrada JSON / saída |
| --- | --- |
| GET /api/segments | Configurações administrativas, sem prontuário |
| POST /api/auth/register | email, password (12–128), organizationName, segment, timezone opcional; retorna userId, organizationId, unitId |
| POST /api/auth/login | email, password; retorna token, expiresAt epoch ms |
| POST /api/auth/logout | Bearer; revoga sessão atual |
| GET /api/organizations | Bearer; vínculos ativos |
| GET/POST /api/organizations/{id}/units | Lista / cria com name |
| GET/POST /api/organizations/{id}/customers | Lista / cria com name, phone opcional internacional |
| GET/POST /api/organizations/{id}/services | Lista / cria com name, durationMinutes, priceCents; preparationMinutes/cleanupMinutes opcionais |
| GET/POST /api/organizations/{id}/professionals | Lista / cria com name, unitId, serviceIds, hours |
| GET/POST /api/organizations/{id}/appointments | Lista / reserva com unitId, customerId, professionalId, serviceId, startAt |
| POST /api/organizations/{id}/appointments/{appointmentId}/reschedule | startAt e version atual |
| POST /api/organizations/{id}/appointments/{appointmentId}/cancel | version atual |
| POST /api/organizations/{id}/appointments/{appointmentId}/complete | version atual; após o fim do atendimento; retorna receita |
| GET/POST /api/organizations/{id}/cash | Lista / grava description, direction e amountCents |
| GET /api/organizations/{id}/audit | Histórico, somente proprietário |

Rotas empresariais exigem Bearer. Listas retornam {items,limit:100,offset};
próxima página com ?offset=100. Respostas de entidades usam snake_case; entradas
usam nomes acima. Sem GET individual, edição de catálogo, delete ou filtros.

hours recebe [{"weekday":1,"start":"09:00","end":"18:00"}], 0=domingo,
6=sábado; múltiplos intervalos permitem pausas. Resposta guarda hours como JSON
de minutos. startAt usa UTC ISO no formato YYYY-MM-DDTHH:mm:00.000Z, data futura
real. Preparação/limpeza precisam caber na jornada e bloqueiam profissional.
Dinheiro é centavos inteiros; reserva não é recebimento.

Erros: 400 entrada, 401 sessão, 403 permissão/origem, 404 empresa/registro
inacessível, 409 conflito/versão, 413 tamanho, 415 formato, 429 limite.
Após 409 consulte novamente a agenda; não sobrescrever versão automaticamente.

Cadastro cria proprietário/unidade principal. Sem convite, e-mail verificado,
recuperação/MFA; profissional em uma unidade, reserva de um serviço. Sem
salas/equipamentos, grupos, pagamentos, prontuários, WhatsApp ou IA.
SQLite não oferece RLS; este servidor não deve ser implantado como SaaS público.

O teste web usa as dependências instaladas por `npm run setup` e o Google Chrome.
Veja [API](../docs/API.md), [banco](../docs/DATABASE.md) e
[paridade com a referência](../docs/FEATURE_PARITY.md).

Documentos: [auditoria](../docs/PROJECT_AUDIT.md),
[especificação](../docs/SAAS_PRODUCT_SPEC.md),
[arquitetura](../docs/ARCHITECTURE.md), [banco](../docs/DATABASE_DESIGN.md),
[roadmap](../docs/IMPLEMENTATION_ROADMAP.md).
