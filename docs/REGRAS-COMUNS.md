# Regras comuns — sócios, Codex e Claude

## Objetivo e contexto
O Sitelead é nossa ferramenta comercial. O cliente compra site + SaaS de gestão + implantação. Não transformar a apresentação aos sócios em documentação técnica. O SaaS completo ainda será construído. Não apresentar planejamento como funcionalidade pronta.

## Início de cada tarefa
1. Leia README.md, AGENTS.md, docs/ESTADO.md e a tarefa correspondente.
2. Confirme `git status` e a branch atual; preserve alterações de outras pessoas.
3. Atualize sua main com `git switch main` e `git pull --ff-only` quando o trabalho local permitir. Crie `feat/Txxx-descricao`, `fix/Txxx-descricao` ou `docs/Txxx-descricao`.
4. Registre responsável e estado da tarefa. Não iniciar trabalho concorrente nos mesmos arquivos sem combinar.

## Durante o trabalho
### Graphify como ponto de partida
Consulte o grafo do Sitelead ao iniciar trabalhos sobre o projeto, incluindo
status, planejamento, implementação e revisão. Use o relatório para a visão
geral e `graphify query` ou `graphify explain` para localizar fluxos,
dependências e testes. Compare o commit do relatório com o checkout e
reextraia o grafo se as mudanças afetarem a análise.

Confirme as relações relevantes no código e complemente o grafo com a
documentação do produto, o Git e os resultados de testes conforme a tarefa.
Para decisões dos sócios, apresente os fluxos em linguagem de negócio.
Os comandos de instalação e geração local estão em [setup.md](setup.md).

### Aproveitamento obrigatório dos recursos
Diretriz do usuário em 12/11/2026, válida para todas as solicitações e mensagens neste projeto: avaliar o conjunto disponível e usar todos os recursos pertinentes, sem depender de nova lembrança do usuário. Consulte `docs/RECURSOS.md` e o manifesto; use o catálogo de skills/conectores da sessão para capacidades adicionais. Não limitar a execução ao editor e ao terminal por hábito.

Para trabalho de implementação:
1. Identificar resultado e aceite; mapear os recursos para esse resultado antes de escolher a solução.
2. Consultar as instruções/skills e fontes canônicas relevantes; preservar checkouts upstream. Preferir capacidade já disponível à duplicação de infraestrutura ou ferramenta.
3. Registrar na tarefa uma tabela curta: recurso → aplicação concreta → evidência ou bloqueio. Reavaliar recursos relevantes quando o escopo mudar.
4. Executar os recursos aplicáveis dentro da autorização existente. Não pedir permissão de novo para ações já autorizadas. Se faltar configuração, credencial ou aprovação exigida pelo ambiente, registrar o impedimento e continuar o trabalho independente.
5. Informar na entrega quais recursos foram realmente usados e quais ficaram pendentes com motivo. Distinguir leitura de template, instalação, execução com modelo, teste simulado e validação real.

Para perguntas/status/mensagens simples, fazer a mesma avaliação de pertinência e responder de forma proporcional; não é necessário executar tudo, reler todo o catálogo ou atualizar documentos sem mudança de estado. Esta regra não concede autorização irrestrita para custo, publicação, mensagens, consultas de dados sem relação com o pedido ou alteração de configurações globais. Ferramentas instaladas não são automaticamente serviços operacionais.

### Preservação e colaboração
- Menor mudança completa que atenda ao aceite. Evite refatorações sem relação com a tarefa.
- Uma tarefa por branch. Evite que Codex e Claude editem simultaneamente a mesma pasta de trabalho; use cópias ou worktrees separadas.
- Documentos versionados são a memória comum. Registre decisões, pendências e validação; não é necessário copiar conversas inteiras.
- Não sobrescrever alterações, reescrever histórico de outra pessoa ou usar push forçado em main.
- Não alterar autenticação, regras globais de agentes ou aprovação. Não enviar mensagens reais nem efetuar cobranças durante testes.
- Credenciais e bancos reais ficam fora do Git. Preserve especialmente `%APPDATA%/Sitelead/credentials`.
- Ferramentas em `tools/` são checkouts externos independentes e ignorados pelo Git principal. Não editar seus lockfiles ou instalar serviços de produção como efeito colateral.
- Atualização de ferramenta exige mudança explícita em tools/manifest.json e validação proporcional. O sincronizador preserva pastas existentes divergentes ou modificadas.

## Antes de encerrar
1. Rode `npm run check`; para alteração no fluxo desktop, rode também `npm run test:e2e` após build.
2. Alteração visual: conferir interface e incluir captura sem dados reais. Não declarar teste não executado.
3. Revise `git diff` e os arquivos incluídos; adicione arquivos conscientemente.
4. Commit com problema/resultado claros, push da branch e PR com validação e limitações.
5. O outro sócio revisa antes de integrar em main. Até configurar proteção no GitHub, isso é um acordo de trabalho, não uma restrição automática.
6. Atualize tarefa, estado e decisões relevantes. Deixe o próximo passo explícito.

## Comunicação
Cada um usa suas contas do Codex, Claude e GitHub. Sincronização ocorre via commits, pull requests e documentos. Dados locais de clientes, sessões, custos de provedores e histórico de chat não são compartilhados automaticamente.
