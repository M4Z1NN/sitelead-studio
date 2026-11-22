# API própria

O [guia do SaaS](../saas/README.md) contém os contratos base de identidade, empresas, catálogos e agenda. A origem é `http://127.0.0.1:3210` por padrão. As rotas empresariais exigem Bearer e vínculo ativo.

| Método e rota sob `/api/organizations/{id}` | Contrato |
| --- | --- |
| GET /appointments | Paginação existente. Cada agendamento inclui `completed_at` em epoch ms ou nulo. |
| POST /appointments/{appointmentId}/complete | Recebe `version` e retorna a receita registrada. Retorna 409 para reserva futura, cancelada, concluída ou versão desatualizada. |
| GET /cash | Retorna `items`, `limit` e `offset`. Ordenação por data decrescente e ID. |
| POST /cash | Recebe `description`, `direction` (`income` ou `expense`) e `amountCents` inteiro positivo. Retorna 201 e o registro persistido. |
| GET /support | Lista paginada de chamados da empresa. |
| POST /support | Cria chamado com `subject` e `description`. |
| GET /support/{id} | Detalhe com conversa e situação de encerramento. |
| POST /support/{id}/reply | Acrescenta `message` a um chamado aberto. |
| POST /support/{id}/close | Recebe objeto vazio. Autor, proprietário ou gestor pode encerrar. |

Caixa e conclusão exigem proprietário, gestor ou financeiro. A API aceita clientes locais e solicitações de navegador de mesma origem. Sessões web usam o Bearer em memória e expiram ao recarregar a página do ponto de vista da interface.
