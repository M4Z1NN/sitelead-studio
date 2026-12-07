# Inteligência do ecossistema Sitelead

Atualizado em 21/11/2026. Este documento consolida o que o repositório já define, para que os sócios e agentes de IA compartilhem o mesmo contexto. As referências externas são fontes de aprendizado e componentes possíveis; não significam que uma função esteja integrada ou pronta.

## O que estamos construindo

- **Sitelead desktop** é a ferramenta interna de prospecção e venda: encontra candidatos, organiza o funil e prepara uma proposta revisável em PDF, apresentando site e gestão com a marca do estabelecimento.
- **Studio OS** é o nome provisório do SaaS futuro para barbearias, salões e estética. Ele atenderá a operação diária do estabelecimento. O SaaS ainda não está implementado.
- **Serviço de implantação e consultoria** pode acompanhar o produto, mas escopo, preço, capacidade de atendimento e promessa comercial precisam ser definidos pelos sócios.

Esta separação é a principal regra de produto: dados de prospecção e venda ficam no Sitelead; dados operacionais e de atendimento ficam no SaaS. Uma proposta ou apresentação pode demonstrar uma visão futura, desde que identifique o que é conceito e não prometa como disponível.

## Repositórios citados e o que aproveitamos

| Referência | Categoria e utilidade para o Sitelead | Situação no projeto e cuidado |
| --- | --- | --- |
| [ChatDev](https://github.com/OpenBMB/ChatDev) | Orquestração de fluxos com vários agentes, contexto entre etapas, paralelismo e pontos de revisão humana. Pode inspirar fluxos internos de análise e produção. | Checkout independente em `tools/`, com commit fixado no manifesto. A preparação local não prova que agentes com modelo real estejam configurados ou validados. O upstream atual é ChatDev 2.0; não assumir que a revisão fixada oferece o mesmo que a versão publicada hoje. Não é funcionalidade do Sitelead. |
| [Vibe Coding Toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit) | Método de preparação/manutenção de projetos com documentação, agentes, qualidade e contexto persistente. A lição central é adaptar ferramentas a um projeto existente e preservar seus contratos. | Referência consultada em commit registrado em `docs/setup.md`; cópia de referência não integra o produto. Usar como inspiração de processo, sem executar bootstrap remoto ou substituir as regras locais automaticamente. |
| [OpenWA](https://github.com/rmyndharis/OpenWA) | Gateway auto-hospedado para integração de WhatsApp. Pode informar uma prova de conceito de mensageria, filas, sessões e conectores. | O repositório registra apenas código preliminar e nenhuma sessão/mensagem real validada. O upstream informa ser uma integração comunitária não oficial baseada em clientes reversos e reconhece risco de restrição da conta. Tratar como avaliação de risco; não conectar número principal nem vender envio automatizado como recurso pronto. |
| [Spec Kit](https://github.com/github/spec-kit) | Estruturar descoberta, especificação, plano, tarefas e critérios antes de implementar, inclusive para avaliar se uma ideia merece investimento. | Checkout independente fixado em `tools/manifest.json`; opcional e fora do runtime do aplicativo. Os documentos Sitelead e o quadro de tarefas continuam sendo a fonte comum do projeto. |
| [React-pdf](https://github.com/diegomura/react-pdf) | Renderizar documentos PDF a partir de componentes React, adequado à proposta comercial padronizada, com páginas, fontes, imagens e layout controlados. | `@react-pdf/renderer` já está no app. A conclusão depende de templates, conteúdo realista e testes de acentos, paginação, nomes longos, imagem ausente e revisão/versionamento; a presença da biblioteca não comprova o fluxo comercial completo. |
| [Supabase](https://github.com/supabase/supabase) | Plataforma baseada em PostgreSQL com autenticação, APIs, arquivos e realtime; candidata para o núcleo web do Studio OS. | Apenas candidato planejado; serviço não provisionado. Antes de escolher, especificar tenancy, papéis, políticas de acesso, migrações, backup/restauração, custo e limites operacionais. Isolamento entre empresas deve ser testado no banco e nas APIs. |
| [Playwright](https://github.com/microsoft/playwright) | Automação de navegador e testes E2E em Chromium, Firefox e WebKit; fornece evidência repetível das jornadas. | `@playwright/test` já é usado no app. É ferramenta de validação, não agente de produto. Jornadas devem usar dados temporários e evitar serviços/custos reais. |
| [Vitest](https://github.com/vitest-dev/vitest) | Runner de testes integrado ao ecossistema Vite, útil para regras e regressões rápidas. | Está na lista de ferramentas, mas os testes atuais mencionados pelo projeto usam `node:test` via `tsx`. Manter apenas se houver uma decisão clara de migração ou benefício; evitar dois runners sem necessidade. |
| [Coolify](https://github.com/coollabsio/coolify) | Plataforma de deploy auto-hospedado que pode operar aplicação, banco e serviços em servidor próprio. | Opção futura, não serviço instalado/provisionado. Exige decisão sobre operação do servidor, atualizações, TLS, segredos, monitoramento, backups e restauração antes de produção. Não é requisito para desenvolver localmente. |
| [REA](https://github.com/morluto/rea) | Referência para investigação técnica de aplicativos, sites e comportamento com evidências. Pode apoiar análise de concorrentes e descoberta de fluxos públicos. | O projeto a classifica como referência de desenvolvimento, não como dependência do produto. Usar apenas em investigação autorizada, com conclusão separando observação, hipótese e evidência. |

O projeto também registra como excluídos FreeLLMAPI, SupoClip, MoneyPrinterTurbo, Claw3D, Habblaud e VoiceStudio; não foram incluídos na arquitetura nem recomendados como dependências. Os seis checkouts de ferramenta em `tools/manifest.json` e o ChatDev são independentes do produto e ignorados pelo Git principal. A sincronização reproduz commits, não inicia serviços. Para uma decisão de produção, revisar licença, versão efetivamente fixada, suporte e custo da opção concreta.

## Mapa de aplicação prática

1. **Descoberta e decisão**: documentar problema, perfil do piloto, rotina, hipóteses, evidências e critério para avançar; usar Spec Kit como método opcional.
2. **Sitelead e venda**: consolidar dados confirmados do candidato, marca e proposta versionada; revisão humana antes de apresentar ou enviar. React-pdf implementa o arquivo, enquanto o produto define conteúdo e processo.
3. **SaaS**: especificar jornada e modelo de dados antes do código. Avaliar Supabase depois de definir multiempresa, permissões e operação. Manter isolamento comprovável por testes.
4. **Comunicação**: desenhar um conector substituível e fila auditável. Comparar integração oficial disponível e gateways comunitários antes de decidir; não fazer disparos não autorizados nem colocar credenciais em código/logs.
5. **Entrega**: Playwright verifica jornadas; teste de regras valida conflitos e cálculos; segurança/privacy verifica autorização e dados; deploy só após backup/restauração, monitoramento, rollback e homologação.
6. **Agentes de IA**: tratar cada agente como função especializada que produz artefatos verificáveis. Orquestração (ChatDev ou semelhante) só é útil após definir limites de acesso, entradas/saídas, custo, aprovação humana e como medir qualidade.

## Agentes recomendados

O usuário esclareceu que já conta com agentes de **CEO da empresa** e **Design**. O repositório, por si só, não prova que esses agentes estejam configurados nele. Recomendo organizar por especialidade e contratar cada papel quando a tarefa exigir, sem criar uma equipe grande de execução autônoma desde o início.

| Prioridade | Agente/competência | Responsabilidade e saída esperada |
| --- | --- | --- |
| Essencial agora | **Produto e pesquisa de mercado** | Conduzir entrevistas e pesquisa, separar fatos de hipóteses, definir segmento piloto, proposta de valor e critérios de sucesso. Atualiza `docs/DECISOES.md`, jornada e tarefas; não inventa validação de demanda. |
| Essencial agora | **Operação de beleza e serviços** | Mapear agenda, profissionais, salas/recursos, serviços, encaixes, cancelamentos, atendimento, comanda e fechamento. Produz regras de negócio e cenários de exceção para T003/T007. |
| Essencial antes do SaaS | **Arquiteto(a) de software e dados** | Transformar jornada em arquitetura, entidades, tenancy, papéis, auditoria, integrações e ADRs. Expõe trade-offs antes de selecionar Supabase e evita misturar CRM de prospecção com dados operacionais. |
| Essencial em cada entrega | **QA e automação** | Definir critérios testáveis, casos de borda, isolamento por empresa e regressões; executar checks autorizados com dados temporários e registrar evidências e limites. |
| Essencial antes de dados reais | **Segurança, privacidade e LGPD** | Revisar minimização, finalidade, retenção, consentimento/base legal, acesso, segredos, logs, exportação e resposta a incidentes. Entrega riscos e controles para validação humana/jurídica; não substitui assessoria legal. |
| Já existe, segundo o usuário | **CEO da empresa** | Guardar a visão de negócio, priorizar objetivos, coordenar decisões entre sócios e validar modelo comercial e alocação de recursos. Decisões relevantes permanecem registradas em `docs/DECISOES.md` e são aprovadas pelos sócios. |
| Já existe, segundo o usuário | **Design** | Identidade visual, sistema de interface, acessibilidade, experiência web e apresentação. Entrega especificações e protótipos que design/dev podem validar; não decide sozinho regras do produto. |
| Recomendado para aquisição | **SEO** | Pesquisa de intenção e palavras-chave, arquitetura de conteúdo, SEO técnico, conteúdo local e mensuração da página de captura. Deve trabalhar junto de produto e não prometer resultados de ranking. |
| Recomendado para a venda | **Comercial, copy e growth** | Refinar ICP, oferta, demonstração, narrativa da proposta, funil, abordagem e métricas. Trabalha com dados verificáveis e versões reais do produto; não cria depoimentos, resultados ou funções fictícias. |
| Recomendado antes do piloto | **Implantação e sucesso do cliente** | Planejar onboarding, migração inicial, treinamento, suporte, SLAs, feedback e indicadores de ativação. Ajuda a verificar se o serviço pode ser entregue com consistência. |
| Recomendado antes de produção | **DevOps e confiabilidade** | CI/CD, ambientes, segredos, migrações, observabilidade, backup/restauração, deploy e rollback; compara Coolify e alternativas com custo e capacidade de operação. |

### Formação mínima de trabalho

Para o momento atual, a combinação enxuta é: **CEO + Design + Produto/pesquisa + Operação de beleza + Comercial**. Incluir SEO ao planejar aquisição e a página de captura. A cada tarefa de software, envolver **Arquitetura**, **QA** e **Segurança** conforme o risco; incluir **Implantação** para validar o piloto. Não é necessário rodar todos em toda tarefa.

Todos devem consultar README, `AGENTS.md`, `PRODUCT.md` e documentos aplicáveis antes de recomendar ou alterar algo. A fonte compartilhada é o conteúdo versionado; nenhuma resposta deve afirmar que integração, validação ou produto existe sem evidência registrada.

## Pendências que a pesquisa deixa explícitas

- Escolher perfil e segmento do piloto e conversar com clientes reais.
- Fechar preço, limites, investimento, responsabilidades, suporte e formato do serviço.
- Especificar jornada operacional e modelo de dados/tenancy antes de implementar o SaaS.
- Decidir canal de WhatsApp, política de uso e requisitos de consentimento antes de ativar mensageria.
- Formalizar critérios para selecionar banco, deploy e observabilidade; ferramentas listadas são candidatas, não decisões de produção.
- Definir como agentes recebem apenas contexto necessário, registram evidências, pedem aprovação e controlam custos.

## Fontes principais

- Estado e escopo do produto: [README.md](../README.md), [PRODUCT.md](../PRODUCT.md), [Estado atual](ESTADO.md), [Plano do SaaS](PROJETO-SAAS.md), [Decisões](DECISOES.md), [Ferramentas](../tools/README.md), [Preparação](setup.md) e [manifesto de ferramentas](../tools/manifest.json).
- Referências externas: links na tabela acima. O conteúdo upstream muda; as revisões locais reproduzíveis estão em `tools/manifest.json` e `docs/tooling-lock.json` quando aplicável.
