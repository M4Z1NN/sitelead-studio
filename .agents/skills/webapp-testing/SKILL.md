---
name: webapp-testing
description: Testar fluxos do Sitelead Electron e páginas locais com Playwright/TypeScript, dados temporários, capturas e diagnóstico de falhas de interface.
license: Complete terms in LICENSE.txt
---

# Testes de interface do Sitelead

Use o Playwright/TypeScript já instalado em app; consulte app/playwright.config.ts e app/e2e antes de criar testes. Da raiz, npm run build seguido de npm run test:e2e executa a suíte Electron existente. npm run check cobre tipos, testes locais, build e sintaxe da apresentação; não executa E2E.

## Electron

Reutilize o lançamento e encerramento usados em app/e2e. Os testes existentes iniciam Electron com diretório de dados temporário e conectam via CDP. Preserve esse isolamento; não use o perfil real nem a pasta de credenciais do usuário. Exercite a interface e a ponte IPC pelos fluxos reais, com respostas externas simuladas. Não envie mensagens, faça consultas cobradas ou use dados reais como efeito colateral.

## Páginas e apresentação

Use Playwright/TypeScript para páginas HTTP locais e a apresentação. Se necessário, inicie npm run presentation e aguarde uma resposta HTTP e um elemento que identifique a tela pronta. Encerre apenas os processos iniciados pela própria tarefa. O servidor web não substitui o processo Electron nos testes desktop.

## Esperas e evidências

Prefira getByRole/getByLabel e asserções com repetição automática, por exemplo await expect(page.getByRole('heading', { name: 'Buscar leads' })).toBeVisible(). Espere a resposta ou condição específica quando o teste depender dela. Não use networkidle ou waitForTimeout como critério geral de prontidão: silêncio de rede não comprova interface pronta e pode nunca ocorrer.

Verifique resultados observáveis: persistência após reiniciar, ausência de duplicatas, erro exibido e PDF realmente criado, conforme o fluxo alterado. Capturas usam dados fictícios e ficam em .runtime ou nos diretórios de resultados ignorados. Diferencie testes simulados, inspeção visual e validação de serviços reais. Feche páginas, contextos e processos em finally/teardown.

Os exemplos Python em examples e scripts/with_server.py são referências opcionais para tarefas isoladas que realmente precisem de Python; não são o caminho padrão nem exigem instalar outra cadeia de dependências. Se usar o helper, execute --help primeiro.

Referência técnica: https://playwright.dev/docs/api/class-page#page-wait-for-load-state
