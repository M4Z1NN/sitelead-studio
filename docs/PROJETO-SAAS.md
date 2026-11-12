# Nova direção: Sitelead + SaaS de beleza e estética

Definida em 10/11/2026. Esta direção substitui a geração individual de sites como objetivo principal do Sitelead. O aplicativo existente continua sendo a base comercial. Em 12/11/2026, o prompt multissegmento ampliou a visão e iniciou o backend local em saas. Especificação vigente: SAAS_PRODUCT_SPEC.md; roadmap: IMPLEMENTATION_ROADMAP.md. A visão histórica abaixo não representa módulos implementados.

## Produtos
- Sitelead: pesquisa, qualificação, CRM, identidade visual, modelo PDF padrão por segmento, geração versionada, revisão e acompanhamento da proposta.
- Studio OS (nome provisório): SaaS web para barbearias, salões e estética. Uma base de código, empresas isoladas, unidades, marca e módulos configuráveis.
- A proposta apresenta o site e o SaaS com a marca do cliente; não cria uma aplicação diferente para cada lead.

## Entregável navegável
Apresentação para discutir a ideia com o sócio: docs/Apresentacao-Socios.html ou docs/projeto-web/index.html. Versão 2 centrada no problema, na proposta de valor, no que vamos criar e vender, na operação e no modelo de receita. Contém quatro mapas mentais com ramificações e conexões entre processos, seleção de pontos, zoom, arraste e tela cheia. A tecnologia ficou em apêndice; o formulário de personalização de PDF foi removido desta apresentação. A oferta e o SaaS descritos são a visão planejada, com exemplos fictícios.

## Modelo PDF
Capa; diagnóstico verificado; prévia do site; agendamento; painel; módulos; condições e escopo; próximos passos. Dados e template congelados por versão. Revisão obrigatória antes de apresentar. Geração separada de envio. Informações ausentes não são inventadas.

## Entrega
1. Descoberta: entrevistas, hipóteses, segmento piloto e critérios de aceite.
2. Sitelead: marca, três templates por segmento, revisão e PDF versionado.
3. Núcleo SaaS: empresa, login, papéis, serviços, equipe, recursos, clientes, agenda, site, portal, comanda e caixa.
4. Expansão: estoque, compras, comissões, pacotes, financeiro gerencial, comunicação e multiunidade.
5. Homologação: regras, integrações, navegador, concorrência, isolamento e recuperação.
6. Produção: CI, imagem versionada, migrações compatíveis, deploy, smoke tests, alertas, backup e rollback.

## Ferramentas
Seis checkouts independentes em tools, com origens e commits em docs/tooling-lock.json:
- github/spec-kit: especificações e validação.
- diegomura/react-pdf: gerador de propostas com React.
- supabase/supabase: banco, identidade e arquivos do futuro SaaS.
- vitest-dev/vitest: testes de regras e regressão.
- microsoft/playwright: jornadas no navegador; o app já utilizava @playwright/test.
- coollabsio/coolify: opção de deploy em servidor próprio.

Checkouts não equivalem a serviços instalados e ativos. Supabase e Coolify não foram provisionados; não foram criados domínios, contas, cobrança ou banco de produção. As licenças e requisitos deverão ser registrados ao integrar cada componente. Os checkouts upstream e lockfiles são preservados.

ChatDev permanece como ferramenta separada. Vibe Coding Toolkit e REA são referências existentes. OpenWA continua preliminar. FreeLLMAPI, SupoClip, MoneyPrinterTurbo, Claw3D, Habblaud e VoiceStudio foram excluídos por solicitação do usuário.

## Qualidade
Reservas simultâneas não podem confirmar o mesmo recurso; webhooks repetidos não duplicam recebimentos; empresa A não acessa B; estornos afetam caixa, sessões e comissões; backups precisam de restauração testada. Dados de leads separados de dados operacionais e atendimento. Fichas e imagens restritas; requisitos aplicáveis devem ser validados antes do piloto de estética.

## Preparação verificada em 10/11/2026
Os seis repositórios foram clonados em tools e verificados com origem, HEAD e checkout limpo (docs/tooling-lock.json). @react-pdf/renderer foi instalado como dependência do app e vitest como dependência de desenvolvimento; @playwright/test já existia. npm run build e npm test passaram (4 testes). JavaScript da apresentação passou em node --check; servidor local respondeu HTTP 200 em http://127.0.0.1:3190. Layout ainda não foi validado visualmente no navegador. A publicação externa não concluiu: terminal interativo necessário ao helper Sites retornou acesso negado. Identidade do Site preservada em docs/projeto-web/.openai/hosting.json para retomada. npm relatou 8 vulnerabilidades (7 moderadas e 1 alta); correção não foi aplicada automaticamente. Serviços Supabase/Coolify não foram iniciados nem provisionados.
