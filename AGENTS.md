# Sitelead - instrucoes de trabalho

Leia README.md, PRODUCT.md e docs/setup.md antes de continuar.
Mantenha o produto e tools/ChatDev separados. Preserve o checkout upstream e seus lockfiles; registre qualquer alteracao necessaria.
Nao considere a instalacao da plataforma como validacao de execucao dos agentes nem como bootstrap completo do Toolkit.
Atualize a documentacao com comandos realmente executados e diferencie checks locais, inferencia com modelo e testes de produto.
Nao versione .env, credenciais, .runtime, ambientes virtuais ou artefatos gerados.
Use a menor mudanca completa, com validacao proporcional. Nao altere configuracoes globais de autenticacao ou aprovacao.

Preserve sempre as credenciais configuradas pelo usuario em atualizacoes, builds e instalacoes. A chave do Google Places usa armazenamento criptografado em %APPDATA%/Sitelead/credentials; nao sobrescreva, mova, registre em logs nem apague essa pasta sem migracao segura e validada.

## Colaboração entre sócios, Codex e Claude
Leia e siga docs/REGRAS-COMUNS.md. Consulte docs/ESTADO.md, docs/TAREFAS.md e docs/DECISOES.md antes de implementar. O diretório app contém o Sitelead existente; saas contém o backend local inicial, sem interface ou produção (saas/README.md). O comando de verificação comum na raiz é npm run check; teste de interface: npm run test:e2e após o build.

## Skills compartilhadas do projeto
As quatro skills em `.agents/skills/` fazem parte do repositório. Codex e Claude devem consultar o SKILL.md correspondente ao escopo: react-best-practices (React), web-design-guidelines (interface), supabase-postgres-best-practices (PostgreSQL/Supabase) e webapp-testing (testes web). Leia apenas as referências necessárias. O app atual usa SQLite; as orientações PostgreSQL se aplicam ao futuro SaaS quando essa tecnologia for adotada. Nenhuma dessas skills instala ou provisiona serviços.

Entradas de descoberta para Claude Code ficam em .claude/skills e encaminham à fonte canônica acima. As diretrizes de interface usam uma cópia versionada com origem e hash; os testes seguem Playwright/TypeScript e o lançamento Electron existente.
