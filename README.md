# Sitelead e Stylo Hub

Projeto compartilhado entre os sócios, com uso de Codex e Claude Code. **Stylo Hub** é a plataforma e **Stylo Control** é o SaaS de gestão.

- **Sitelead (`app/`)**: aplicativo desktop existente para prospecção, CRM e prévias. A nova direção é gerar propostas PDF padronizadas com a marca do cliente.
- **Stylo Control (`saas/`)**: produto vendido aos estabelecimentos prospectados com o Sitelead. Interface web local com empresas, catálogos, agenda e caixa. [Execução local e limites](saas/README.md) · [Inventário e paridade](docs/FEATURE_PARITY.md).
- **Site Stylo Hub**: página comercial local em http://127.0.0.1:3210/stylo após `npm.cmd run saas:start`.
- **Apresentação (`docs/projeto-web/index.html`)**: visão do negócio com mapas mentais. `docs/Apresentacao-Socios.html` é a cópia portátil.

## Começar em outro computador

Pré-requisitos: Git e Node.js **26.13.x** com npm. Para executar o aplicativo, use Windows, plataforma atualmente validada.

1. Clone o repositório privado (o endereço será registrado em `docs/ESTADO.md`).
2. Na raiz, execute `npm run setup`.
3. Execute `npm run check`.
4. Apresentação: `npm run presentation` e abra http://127.0.0.1:3190.
5. Aplicativo: `npm run build` e `npm start`.
6. Prospecção: o Sitelead inicia o scraper automaticamente no Windows x64. Consulte [operação do scraper](docs/MAPS-SCRAPER.md).
7. Ferramentas externas opcionais: `npm run tools:sync`.

A apresentação também abre diretamente como arquivo HTML, sem instalação. Instalar dependências não inicia serviços externos, envia mensagens nem cria infraestrutura de produção.

## Trabalhar em dupla

Leia [Comece aqui](docs/COMECE-AQUI.md), [Regras comuns](docs/REGRAS-COMUNS.md) e [Tarefas](docs/TAREFAS.md).

Diretriz permanente do usuário: avaliar os recursos disponíveis a cada solicitação e usar todos os pertinentes. Matriz, procedimento e limites em [Recursos](docs/RECURSOS.md), com aplicação compartilhada por Codex e Claude.

Uma tarefa por branch, um responsável por tarefa, revisão pelo outro sócio e integração por pull request. Cada pessoa usa seu próprio computador, suas contas e credenciais. Codex e Claude devem consultar a documentação versionada; conversas não são sincronizadas pelo Git.

## Documentação

| Documento | Papel |
| --- | --- |
| [Estado atual](docs/ESTADO.md) | O que existe e o que falta |
| [Plano do produto](docs/PROJETO-SAAS.md) | Objetivo, módulos e entrega |
| [Checklist para iniciar o negócio](docs/Checklist-Inicio-Negocio.html) | Etapas, prioridades e critérios de prontidão |
| [Inteligência do ecossistema](docs/INTELIGENCIA-ECOSSISTEMA.md) | Repositórios de referência, aplicação no produto e agentes recomendados |
| [Produto existente](PRODUCT.md) | Implementação e limites do Sitelead |
| [Decisões](docs/DECISOES.md) | Decisões aceitas e assuntos em aberto |
| [Ferramentas](tools/README.md) | Fontes externas e reprodução por commit |
| [Histórico de verificação](docs/setup.md) | Comandos executados e evidências |

## Comandos na raiz

- `npm run setup`: instala exatamente o lockfile do aplicativo.
- `npm run check`: tipos, testes, build e sintaxe da apresentação.
- `npm run test:e2e`: interface Electron com dados temporários; build necessário antes.
- `npm run saas:start`: interface e API locais em `http://127.0.0.1:3210`. Use uma conta criada no Sitelead local.
- `npm run saas:test`: integração HTTP e concorrência SaaS com dados temporários; incluídos no check.
- `npm run tools:sync`: obtém checkouts externos nas revisões do manifesto.
- `npm run tools:verify`: verifica versões e preserva qualquer alteração local.

A prospecção usa Google Maps Scraper local, sem chave ou chamadas Places. `scraper:start`, `scraper:stop` e `scraper:logs` operam o executável nativo no Windows.

Credenciais Google antigas preservadas ficam em `%APPDATA%/Sitelead/credentials`, fora do Git. Não copiar esse diretório entre pessoas. Não versionar `.env`, bases de clientes, logs ou chaves.
