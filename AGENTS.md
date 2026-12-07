# Sitelead - instrucoes de trabalho

Leia README.md, PRODUCT.md e docs/setup.md antes de continuar.
Ao avaliar ferramentas externas, agentes, arquitetura ou integrações, consulte também docs/INTELIGENCIA-ECOSSISTEMA.md; confirme no código e nos registros o que está implementado antes de afirmar disponibilidade.
Mantenha o produto e tools/ChatDev separados. Preserve o checkout upstream e seus lockfiles; registre qualquer alteracao necessaria.
Nao considere a instalacao da plataforma como validacao de execucao dos agentes nem como bootstrap completo do Toolkit.
Atualize a documentacao com comandos realmente executados e diferencie checks locais, inferencia com modelo e testes de produto.
Nao versione .env, credenciais, .runtime, ambientes virtuais ou artefatos gerados.
Use a menor mudanca completa, com validacao proporcional. Nao altere configuracoes globais de autenticacao ou aprovacao.

## Diretriz permanente do usuario — aproveitar os recursos existentes
Em toda solicitacao ou mensagem neste projeto, considere o conjunto de recursos de `docs/RECURSOS.md`: codigo, documentacao, repositorios em tools, dependencias instaladas, skills, conectores, ferramentas e automacoes disponiveis. Use proativamente todos os recursos pertinentes ao resultado, combinando-os quando necessario; nao espere o usuario citar cada ferramenta e nao reimplemente uma capacidade existente sem avaliar seu aproveitamento.

Antes de implementar, registre na tarefa os recursos escolhidos, seu uso concreto e os motivos dos recursos relevantes adiados ou bloqueados. Consulte o SKILL.md correspondente antes da atividade. Descubra conectores apropriados quando faltarem capacidades; disponibilidade nao comprova conexao, configuracao ou execucao. Ao encerrar, diferencie recurso consultado, aplicado, executado e validado.

Perguntas e mensagens simples recebem avaliacao proporcional, sem executar ferramentas sem utilidade nem gerar documentos por rotina. A diretriz nao autoriza custos, envio de mensagens, publicacao, acesso a dados alheios ao pedido, alteracao de credenciais ou mudancas globais fora do escopo autorizado. Se um recurso nao puder ser usado, explique o bloqueio e avance com os demais. Fonte compartilhada e procedimento: `docs/REGRAS-COMUNS.md` e `docs/RECURSOS.md`.

Preserve sempre as credenciais configuradas pelo usuario em atualizacoes, builds e instalacoes. A chave do Google Places usa armazenamento criptografado em %APPDATA%/Sitelead/credentials; nao sobrescreva, mova, registre em logs nem apague essa pasta sem migracao segura e validada.

## Colaboração entre sócios, Codex e Claude
Leia e siga docs/REGRAS-COMUNS.md. Consulte docs/ESTADO.md, docs/TAREFAS.md e docs/DECISOES.md antes de implementar. O diretório app contém o Sitelead existente; saas contém o backend local inicial, sem interface ou produção (saas/README.md). O comando de verificação comum na raiz é npm run check; teste de interface: npm run test:e2e após o build.

## Skills compartilhadas do projeto
As quatro skills em `.agents/skills/` fazem parte do repositório. Codex e Claude devem consultar o SKILL.md correspondente ao escopo: react-best-practices (React), web-design-guidelines (interface), supabase-postgres-best-practices (PostgreSQL/Supabase) e webapp-testing (testes web). Leia apenas as referências necessárias. O app atual usa SQLite; as orientações PostgreSQL se aplicam ao futuro SaaS quando essa tecnologia for adotada. Nenhuma dessas skills instala ou provisiona serviços.

Entradas de descoberta para Claude Code ficam em .claude/skills e encaminham à fonte canônica acima. As diretrizes de interface usam uma cópia versionada com origem e hash; os testes seguem Playwright/TypeScript e o lançamento Electron existente.

## Eficiência no Codex
Use buscas seletivas e leia só as referências pertinentes além dos documentos obrigatórios. Em tarefas grandes, trabalhe por módulo, com arquivos-alvo, critérios de aceite e checkpoints curtos. Preserve decisões, pendências e validações ao compactar. Mantenha os testes exigidos pelo risco e pelo projeto.
O comando `npm.cmd run codex:chat` seleciona modelo e esforço por mensagem no terminal. Consulte `docs/CODEX-CHAT.md` para perfis e compactação.
