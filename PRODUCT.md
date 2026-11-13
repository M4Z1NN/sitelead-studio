# Sitelead / SiteProspect AI

## Objetivo

Aplicação desktop Windows para prospecção comercial: o usuário informa cidade, estado e tipo de negócio; o sistema pesquisa estabelecimentos no Google e apresenta como candidatos aqueles sem site identificado, sem exigir cadastro manual. A ausência de site cadastrado não comprova que a empresa não tenha site e deve ser apresentada como indicação sujeita a verificação. A fonte e a cobertura da pesquisa precisam ser definidas e validadas. O produto completo ainda não está pronto.

## Implementado nesta etapa

- Pesquisa experimental por cidade, UF e tipo de negócio via Google Places, com chave persistente em Configurações; cadastra resultados individuais ou em lote pelo identificador e permite recuperar dados posteriormente. A consulta real ainda não foi validada.
- Persistência em SQLite no diretório de dados do usuário do aplicativo.
- 24 nichos iniciais; pontuação baseada em dados informados e regras existentes, sem inferir fatos não verificados.
- Demonstrações de leads independentes abrem mockup em tela cheia e podem ser exportadas em PDF. Leads do Google e independentes compartilham a lista, etapas, demonstrações e propostas; uma demonstração Google pode usar a primeira imagem disponível e seus créditos, e gerar PDF. Preços são propostas que exigem revisão.

## Pendente

- Validação com credenciais e dados reais da pesquisa Google Places, cobertura, seleção inteligente e critérios para registrar oportunidades com fonte permitida.
- Campos restantes de leads, campanhas, funil avançado, gerenciamento de nichos e configurações.
- Mockups refinados por nicho vinculados às oportunidades, uso autorizado de imagens e dados, templates completos e publicação; geração de propostas em PDF e controles de revisão.
- Configuração e teste real de IA, mensageria, recebimento e aprovações; credenciais de serviços além do Google ainda pendentes.
- Orquestração dos agentes, custos, tratamento de falhas e integração de serviços pela interface.
- Backup, instalação e atualização de produção, testes de segurança e de ponta a ponta com serviços autorizados.

O ChatDev em tools/ChatDev é ferramenta separada e sua instalação não equivale à execução dos agentes.

## WhatsApp

O briefing aponta https://github.com/rmyndharis/OpenWA. Existe código preliminar de integração; o repositório não está instalado em tools, a integração não foi validada e nenhuma sessão ou mensagem real foi testada.

## Direção revisada — 10/11/2026
O objetivo atual é prospecção e PDF padrão personalizado com a marca do cliente, apresentando site e SaaS de gestão. O SaaS será um produto web separado, com empresas isoladas e módulos por segmento. O escopo anterior acima registra a implementação existente. Plano vigente: docs/PROJETO-SAAS.md e docs/projeto-web/index.html.

## Fundação multissegmento — 12/11/2026
SaaS separado ganhou backend local em saas: identidade, empresa, cadastros mínimos e agenda por API. Sitelead comercial preservado. Sem interface SaaS, produção ou módulos clínicos. Especificação: docs/SAAS_PRODUCT_SPEC.md; entrega/pendências: docs/IMPLEMENTATION_ROADMAP.md.

## Fonte de prospecção vigente — 13/11/2026
T015 substitui as chamadas Places pelo Google Maps Scraper standalone. Busca por
cidade/UF/segmento e campanhas usam jobs assíncronos do serviço local. Cadastro
preserva os dados coletados e referência no SQLite; leads antigos não são
apagados. Fotos disponíveis são carregadas sob demanda, sem chave.

A configuração Places anterior é histórica; credenciais antigas permanecem
intocadas, sem leitura ou fallback automático. Instalação e limites em
docs/MAPS-SCRAPER.md. Ausência de website informado continua indício sujeito
a verificação; não atribuir telefone validado, consentimento ou atividade
confirmada automaticamente. Os demais módulos pendentes continuam pendentes.
