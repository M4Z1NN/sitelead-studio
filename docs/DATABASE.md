# Banco do Sitelead SaaS

O [modelo base](DATABASE_DESIGN.md) descreve usuários, sessões, empresas, unidades, vínculos, catálogos, agenda e auditoria. O banco local persistente continua em `.runtime/saas/local.sqlite`.

A migração SQLite v2 acrescenta `cash_entries`. Cada entrada tem direção, valor inteiro em centavos, descrição e instante. A FK composta para agendamento mantém o vínculo dentro da empresa. Uma receita vinculada é única por agendamento. Entradas manuais não têm agendamento.

A conclusão valida papel e versão, verifica que o horário terminou, usa o preço já gravado na reserva, insere receita, incrementa a versão e grava auditoria na mesma transação. A listagem expõe `completed_at` com o instante da receita. O status legado `confirmed` é preservado no banco e no contrato existente. Atendimento concluído deixa de aceitar reagendamento e cancelamento.

A migração v3 acrescenta `support_tickets` e `support_messages`. Ambos são isolados por empresa. A FK composta impede mensagens vinculadas a chamados de outra empresa. Abertura, resposta e encerramento são auditados. Encerramento e resposta são transacionais.
