# Prospecção com Google Maps Scraper

Fonte vigente a partir da T015. A interface continua em Sitelead/Electron;
o serviço externo executa somente coleta. Não é o SaaS de gestão em saas/.

## Executar no Windows

Requer Node conforme README, dependências do app e Docker Desktop com engine
Linux iniciado. Na raiz:

```powershell
npm.cmd run scraper:start
npm.cmd run build
npm.cmd start
```

Em Configurações, use **Verificar conexão**. Em Buscar leads, informe cidade,
UF e segmento. Não há chave Google Places. Serviço acessível somente no
loopback: http://127.0.0.1:3211. A porta 8080 já estava ocupada neste computador.

```powershell
npm.cmd run scraper:logs
npm.cmd run scraper:stop
```

O serviço usa restart unless-stopped: reinicia com Docker após ser iniciado,
até parada explícita. Fechar Sitelead não encerra Docker nem apaga trabalhos.
Instalador Electron não inclui Docker ou imagem; outro computador precisa
iniciar o serviço separadamente. Sem serviço, CRM e dados já cadastrados
continuam disponíveis; novas buscas mostram erro de conexão.

## Contrato e dados

- Standalone web/ upstream: POST /api/v1/jobs, GET /api/v1/jobs/{id},
  GET /api/v1/jobs/{id}/download. Não usar API da edição SaaS.
- Consulta em português, profundidade 3, concorrência do serviço 2,
  max_time 180 segundos; cliente aguarda até 5 minutos.
  Pool de navegador 1 e page reuse desativado evitam o travamento de
  browserContext.Close observado no primeiro ensaio da imagem v1.18.2. Serviço ocupado pode
  ultrapassar esse prazo. Não há cancelamento remoto implementado; interrupção
  do aplicativo ou timeout não garante encerramento do trabalho no servidor.
- Estado pending/working/ok/failed e CSV com campos oficiais. CSV suporta
  aspas, vírgulas e quebras em campos; resposta incompatível produz erro.
- Filtra website vazio e deduplica por place_id; fallback por cid ou hash da
  URL Google quando necessário. Cobertura parcial, sem garantia de localização
  nem de inexistência de site. E-mails e avaliações extras desativados.
- Cadastro guarda snapshot em source_refs e dados iniciais no lead; preserva
  etapas e edições de leads existentes. Cadastrar novamente não duplica o ID.
  Repetir busca continua consultando o scraper; a recuperação de um lead com
  snapshot usa dados locais e não representa atualização online.
- Referências Places antigas são preservadas. Sem snapshot, recuperar dados
  consulta um URL Maps pelo identificador usando o scraper; se não for
  encontrado, refazer busca por cidade. Não há chamadas à API Places.
- Fotos: miniatura quando fornecida, somente HTTPS googleusercontent.com;
  sem encaminhar credencial ou seguir redirecionamentos. Autor pode não ser
  informado pelo scraper. Ausência/falha de foto não impede demonstração.
- Conteúdo CSV limitado a 20 MB e foto a 8 MB. Dados operacionais do serviço
  em .runtime/maps-scraper, ignorados pelo Git; CRM no userData já existente.
- Credenciais Google antigas não são lidas, sobrescritas ou removidas.
  Campo legado placesRequestCost fica compatível com configurações antigas,
  sem reserva/cobrança Places nas campanhas.

## Reprodução e limites

Fonte em tools/manifest.json: 146aefe83844960bb534f335261a4435783a58cc.
Imagem em docker-compose.scraper.yml:
gosom/google-maps-scraper@sha256:6af44cb9f3393f4791ac5d0d3e2d60d71f785e2dcf9558697c87ff5cc1615c7f.
Imagem v1.18.2: a revisão declarada no label OCI foi conferida e usada no
checkout de referência; não houve rebuild independente. Nenhum arquivo
upstream foi alterado.

Sem proxies pagos configurados. Coleta pode sofrer bloqueios, mudanças no
Maps ou erros de rede; falha não é apresentada como lista vazia. Licença MIT
do software não concede licença sobre dados/fotos de terceiros. Condições
de uso/armazenamento precisam ser consideradas antes de distribuição comercial.

Testes HTTP simulados validam contrato e falhas; testes Electron usam perfil
temporário. Evidência de execução real e comandos constam em setup.md/T015.
