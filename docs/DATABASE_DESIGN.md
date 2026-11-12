# Banco local v1

Banco próprio em .runtime/saas/local.sqlite, ignorado pelo Git. Não abre banco
ou credenciais do Electron. Modelagem SQLite, não esquema PostgreSQL/Supabase.

| Entidade | Chaves/relações | Invariantes |
| --- | --- | --- |
| users | id; email único global | Hash de senha e active 0/1 |
| organizations | id | Nome, segmento, timezone e status |
| memberships | (organization_id,user_id), FKs empresa/usuário | Papel enumerado e vínculo ativo |
| sessions | token_hash, FK usuário | Expiração epoch ms; índices por usuário/prazo |
| units | (organization_id,id), FK empresa | Nome |
| customers | (organization_id,id), FK empresa | Nome/telefone opcional, sem campo clínico |
| services | (organization_id,id), FK empresa | 5–480min, preparação/limpeza 0–120min, centavos inteiros |
| professionals | (organization_id,id), FK composta unidade | Nome e jornada JSON validada pelo domínio |
| professional_services | (organization_id,professional_id,service_id) | FKs compostas de habilitação no tenant |
| appointments | (organization_id,id) | FKs compostas, instantes UTC, preço snapshot, status e versão |
| audit_logs | id, FKs empresa/autor | Ação, entidade, instante e metadados mínimos JSON |

STRICT, foreign_keys=ON, WAL, busy_timeout=5000 por conexão. IDs gerados pelo
servidor; parâmetros SQL para valores e allowlist interna para tabelas.
Listas empresariais filtradas por organization_id e limitadas a 100 registros.

appointments exige end_at>start_at, occupied_start<=start_at,
occupied_end>=end_at e preço não negativo. FK composta de habilitação impede
profissional/serviço incompatíveis. Triggers INSERT/UPDATE validam unidade e
impedem sobreposição de profissional na empresa. Índice parcial por empresa,
profissional e intervalo quando confirmed; auditoria indexada por empresa/data.
Não há medição de volume ainda. status inicial confirmed/cancelled; demais
estados dependem de Attendance. Sem delete na API ou tabelas financeiras vazias.

## Migração e recuperação

PRAGMA user_version=0 cria v1 em transação única; reabrir v1 não altera dados;
versão futura é recusada. Sem seed demonstrativo: cadastro cria unidade real
do usuário. Novas versões exigem migrações sequenciais com cópias sintéticas.
Não baixar user_version nem recriar banco durante atualização.
Rollback destrutivo não implementado. Backup/restauração consistente precisam
de validação antes de dados reais; copiar só o arquivo com WAL em uso não basta.
Nenhum procedimento de backup foi homologado nesta tarefa.

## Expansão

Recursos/bloqueios/múltiplos serviços/recorrência/grupos antes de capacidade
avançada; atendimento/vendas/pagamentos com idempotência antes de indicadores.
Pacotes/comissões/estoque precisam de movimentos e reversões com origem.
Saúde terá entidades, permissões e arquivos próprios após verificação dos
requisitos aplicáveis. Não criar tabelas apenas para aparentar escopo concluído.
