# Estado compartilhado do projeto

## Produtos
- Sitelead desktop: existe em app; pesquisa Google e integrações externas ainda têm validações pendentes. Prévia local pode exportar PDF; o modelo comercial completo e padronizado ainda será implementado.
- Checklist de início do negócio: área integrada ao app em desenvolvimento, com etapas de oferta, presença comercial, vendas, preparo do SaaS, privacidade/segurança, rotinas pós-CNPJ e entrega. Progresso persiste localmente no navegador; não atesta cumprimento de obrigações.
- SaaS de gestão: planejado, sem aplicação funcional em saas.
- Apresentação aos sócios: pronta em docs/projeto-web/index.html e cópia portátil docs/Apresentacao-Socios.html.

## Colaboração preparada
- Repositório Git próprio na raiz Sitelead, separado da pasta pessoal.
- Regras comuns em docs/REGRAS-COMUNS.md, lidas por AGENTS.md e CLAUDE.md.
- Instalação: npm run setup. Verificação: npm run check. Interface: npm run test:e2e.
- Fontes externas: tools/manifest.json fixa ChatDev e os seis repositórios adicionais. Todos são opcionais para rodar o app; não são serviços de produção.
- GitHub Actions configurado para Windows/Node 26.13; só rodará remotamente após publicação.
- Modelos de PR/issue e quadro inicial em docs/TAREFAS.md.

## GitHub
Destino planejado: https://github.com/M4Z1NN/sitelead-studio (privado). Este endereço só deve ser usado após confirmação da publicação.
Publicação: scripts/publish-github.ps1. A CLI está disponível localmente em .local-tools/gh/bin/gh.exe; essa pasta não entra no Git. Login no terminal é separado da conexão do aplicativo.
Convite do sócio: intencionalmente por último; aguardando o usuário informar seu login.

## Próximo trabalho de produto
T001 (decisão dos sócios), T002 (especificar o PDF) e T003 (jornada do SaaS). Evitar desenvolver o SaaS completo antes de validar o piloto.

## Limites conhecidos
Credenciais e bases reais são locais e não compartilhadas. Publicação da apresentação por Sites ficou bloqueada pela política do terminal; o HTML portátil pode ser enviado ao sócio. O audit anterior relatou dependências vulneráveis, a tratar em tarefa específica sem correção forçada ou quebra silenciosa.
## Última validação
Clone limpo: setup, check, 4 testes de regras, 4 testes de interface e sincronização do Spec Kit passaram com Node 26.13.0. A configuração remota ainda aguarda autenticação; o convite será feito por último.

## Checklist de início — 21/11/2026
Adicionada ao aplicativo uma área com oito etapas para preparar a oferta, presença comercial, vendas, SaaS para piloto, privacidade/segurança, rotinas aplicáveis após CNPJ, entrega e prontidão. Os itens distinguem tarefas necessárias para começar dos que podem vir depois. O progresso é salvo em localStorage no dispositivo e não pede dados pessoais nem conecta serviços. A etapa fiscal orienta a verificar obrigações aplicáveis, sem declarar conformidade. Interface adaptada à paleta e navegação atuais, com estados vazios/concluídos, progresso geral e por etapa e marcação por teclado.
Validação local: `npm run check` passou com Node 26.13.0; `npm run test:e2e` passou (5 testes), incluindo marcação/persistência após reinício e largura de 390 px sem rolagem horizontal. Captura sem dados reais: `app/test-results/checklist-mobile.png` (artefato local ignorado pelo Git).
