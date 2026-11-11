# Comece aqui — ambiente e colaboração

## Primeiro acesso do sócio
O dono publicará o endereço privado em docs/ESTADO.md. O convite de colaborador será feito quando o usuário informar o login do sócio; ele precisa aceitá-lo antes de clonar.

1. Instale Git e Node.js 26.13.x com npm.
2. Autentique sua própria conta do GitHub.
3. Clone o endereço informado e entre na pasta.
4. Execute `npm run setup` e `npm run check`.
5. Abra essa pasta como projeto no Codex ou Claude Code.
6. Peça ao agente: “Leia AGENTS.md, docs/REGRAS-COMUNS.md, docs/ESTADO.md e docs/TAREFAS.md. Trabalhe na tarefa Txxx em uma branch própria; preserve alterações existentes e registre a validação.”

O app atual é Windows. A apresentação HTML não depende de sistema operacional. Checkouts de Supabase/Coolify não instalam nem iniciam esses serviços; infraestrutura será uma etapa própria.

## Rotina diária

```text
git switch main
git pull --ff-only
git switch -c feat/T002-template-pdf
```

Trabalhe somente depois de verificar o estado local. Ao terminar:

```text
npm run check
git status
# Revise e adicione somente os arquivos da tarefa.
git commit -m "feat: resultado concreto"
git push -u origin HEAD
```

Abra um pull request para main e peça revisão ao outro sócio. Depois de aprovado e com checks verdes, integre a mudança. Não compartilhar uma única branch para tarefas simultâneas.

## Ferramentas externas

`npm run tools:sync` reproduz as revisões de tools/manifest.json. Para apenas uma: `npm run tools:sync -- --only spec-kit`. `npm run tools:verify` verifica todos os checkouts sem alterar arquivos. Fontes grandes podem consumir disco e tráfego; não são necessárias para executar a apresentação ou o app.

O script não altera pastas existentes divergentes ou sujas. Provedores, modelos, segredos e serviços exigem configuração independente. Cada pessoa configura suas próprias credenciais; nenhuma chave é distribuída pelo repositório.

## Abrir a apresentação

`npm run presentation` serve apenas em localhost. Se 3190 já estiver ocupado pela apresentação anterior, abra a URL existente. Para outro processo, no PowerShell: `$env:PORT='3191'; npm run presentation`. Esse endereço local não é um link público.

## Publicação no GitHub

O script `scripts/publish-github.ps1` usa GitHub CLI autenticado e publica **somente em repositório privado**, preservando o histórico local. Recebe `-Owner`, `-Repository` e, opcionalmente, `-GhPath`. Não convida pessoas automaticamente. Deve ser executado depois de revisar os arquivos do commit inicial.

CI em `.github/workflows/ci.yml`: Node 26.13 no Windows, dependências do lockfile, tipos, testes, build, sintaxe da apresentação e E2E Electron. O workflow só executa no GitHub após publicação; execução local não comprova um run remoto.
Após publicar, scripts/configure-github.ps1 configura squash/revisão, rótulos e quatro issues iniciais; tenta proteger main com uma aprovação e CI obrigatório. Proteção em repositório privado depende do plano e permissões; falha é reportada, sem fingir que foi aplicada. Nenhum convite é enviado por esses scripts.

