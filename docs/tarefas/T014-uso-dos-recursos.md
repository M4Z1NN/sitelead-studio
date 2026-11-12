# T014 — Aproveitamento dos recursos

Branch: docs/T014-uso-dos-recursos. Responsável: Codex. Data: 12/11/2026.
Estrutura adaptada manualmente dos templates locais de Spec Kit
(especificação, plano e tarefas); não houve geração por CLI/modelo ChatDev.

## Histórias e aceite

### US1 — Orientação persistente (P1)
Como usuário, quero que Codex e Claude aproveitem os recursos disponíveis sem
que eu precise citá-los em cada pedido.

Aceite: dada uma nova mensagem neste projeto, o agente considera os recursos
e usa os pertinentes. AGENTS e CLAUDE encaminham para a mesma fonte; não há
regra global alterada, ação paga automática ou consulta de dados sem finalidade.

### US2 — Evidência de uso (P1)
Como sócio, quero distinguir recurso instalado, consultado, executado e validado.

Aceite: dada uma implementação, a tarefa/PR registra aplicação e evidência ou
impedimento de cada recurso pertinente. Dada uma pergunta simples, o agente
responde proporcionalmente, sem acionar ferramentas sem utilidade.

## Plano e recursos

Alterar somente instruções e documentação; reutilizar entradas existentes,
inventariar manifesto, validar checkouts e conferir referências/diff/check.
Não modificar upstream, dependências, banco, credenciais, políticas globais
ou funcionalidades do produto nesta tarefa.

| Recurso | Aplicação | Evidência |
| --- | --- | --- |
| Spec Kit | Histórias, aceite, plano e tarefas | Três templates locais consultados/adaptados aqui |
| OpenAI Docs | Instruções no escopo de repositório | Skill lida e documentação oficial consultada |
| Git/manifesto | Preservar trabalho e inventariar sete ferramentas | Branch própria; tools:verify aprovado |
| Skills/conectores | Mapear uso por domínio | docs/RECURSOS.md, sem declarar execução das demais skills |
| Scripts de check | Verificar compatibilidade | Resultado registrado em setup.md após execução |

## Tarefas

- [x] T014-01 Ler instruções/estado/manifesto e confirmar checkout limpo.
- [x] T014-02 Consultar templates Spec Kit e documentação oficial AGENTS.md.
- [x] T014-03 Verificar revisões e preservação dos sete checkouts.
- [x] T014-04 Registrar diretriz em AGENTS, regras comuns e entrada Claude.
- [x] T014-05 Criar matriz docs/RECURSOS.md e orientar próximo incremento SaaS.
- [x] T014-06 Concluir check e revisão do diff; branch destinada à revisão por PR.

Não afirmar teste comportamental de uma sessão futura de Codex/Claude a partir
de uma verificação de arquivos. Aceite de produto SaaS continua nas tarefas
próprias; T014 não conclui módulos futuros.
