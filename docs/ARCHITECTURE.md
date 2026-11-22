# Arquitetura incremental

app continua Electron/React/TypeScript/SQLite comercial. saas contém backend
operacional local; tools são checkouts independentes; apresentação é artefato
comercial. Não compartilhar banco, sessão ou credenciais entre esses produtos.

Monólito modular Node 26, sem dependência adicional ou alteração de stack do app.
Módulos .mjs executam diretamente com Node/node:test. SaaS ainda não possui
tipagem estática; validação/testes não equivalem a TypeScript. Antes de expandir
domínios, decidir tipagem e extrair módulos de core.mjs.

| Arquivo | Responsabilidade |
| --- | --- |
| saas/src/server.mjs | HTTP, limites, Bearer, API e lista explícita de arquivos web de mesma origem |
| saas/src/core.mjs | Identity, Tenancy, Organizations, cadastros, Scheduling e Audit |
| saas/src/database.mjs | Migrações locais v1/v2, integridade e transações |
| saas/web | Interface nativa HTML, CSS e módulos JavaScript |
| saas/tests | Contrato HTTP, autorização, persistência e disputa entre conexões |

Fluxo: token → usuário ativo → vínculo/empresa ativos → permissão → validação
de entidades no tenant → transação → constraints/triggers → auditoria na mesma
transação → resposta. Falha reverte operação e auditoria. Sem transação de banco
aberta durante scrypt ou chamadas externas.

## Identidade e isolamento

scrypt N=32768/r=8/p=1, salt de 16 bytes, derivação de 64 bytes; timingSafeEqual.
Usuário inexistente também executa derivação. Token de 32 bytes aleatórios,
somente SHA-256 persistido, oito horas de validade e revogação no logout.
Conta e vínculo revalidados em toda requisição. Cadastro não vincula a empresa
preexistente nem aceita papel informado pelo cliente.

Tenant operacional é organization_id. Usuário global, vínculo por empresa,
unidades subordinadas à organização. Consultas parametrizadas sempre filtradas
por organização autorizada. FKs compostas impedem referências entre empresas.
SQLite não tem RLS: acesso SQL irrestrito ao arquivo pode ler todos os tenants.
Isolamento de leitura depende do servidor confiável. Nunca conectar clientes ao
banco. Produção deverá provar isolamento no banco e no backend.

## Transporte local e segurança

CLI fixa bind 127.0.0.1, porta padrão 3210. A interface é servida pela mesma
origem. O servidor valida Host, Origin e Sec-Fetch-Site. A interface mantém o
Bearer em memória, sem cookies, armazenamento web ou CORS. O servidor continua
voltado à execução local.

JSON até 16 KiB, cabeçalhos até 8 KiB, prazos HTTP; 300 requisições e 20 tentativas
de autenticação/IP/15 minutos; quatro derivações simultâneas; mapa até 10 mil
entradas. Limites em memória não são controles distribuídos de produção.
Respostas sem cache, stack ou SQL; servidor não registra tokens/payloads.

## Consistência da agenda

Profissional ocupado desde preparação até limpeza. Jornada avaliada no fuso IANA
da empresa. Cliente/unidade/serviço/habilitação validados no tenant.
BEGIN IMMEDIATE serializa escritas; triggers e índice verificam interseção dos
intervalos ativos. Versão esperada validada dentro da transação evita perda de
alteração. Auditoria identifica autor, entidade e instantes, sem dados clínicos.
Sem efeitos financeiros, mensagens ou confirmações por canais externos.

## Produção e expansão

PostgreSQL/Supabase segue candidato do planejamento, sem provisionamento ou SQL
de produção nesta entrega. Decidir identidade gerenciada, RLS, papéis sem bypass,
conflito transacional e migrações em etapa própria. Testes SQLite não validam
RLS ou concorrência PostgreSQL. Nenhuma migração de dados desktop é prevista.
Antes da homologação: CRUD/interface, disponibilidade compartilhada, identidade
comercial, limites por unidade, TLS/segredos, backup/restauração, métricas/alertas,
retenção, implantação e rollback. Adaptadores de pagamentos/mensagens/IA/arquivos
devem falhar explicitamente sem credenciais. Webhooks exigem assinatura,
idempotência e trilha operacional. Saúde exige validação regulatória prévia.
