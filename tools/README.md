# Ferramentas externas

As fontes são checkouts Git independentes, ignorados no repositório principal. O manifesto tools/manifest.json fixa origem e commit para outro computador reproduzir o ambiente.

| Ferramenta | Papel |
| --- | --- |
| ChatDev | Desenvolvimento assistido e fluxos de agentes; provedor separado e execução real a validar. |
| Spec Kit | Especificações, hipóteses, critérios e tarefas. |
| React-pdf | Motor de PDFs comerciais em React; @react-pdf/renderer já é dependência do app. |
| Supabase | Base candidata de dados, identidade e arquivos do futuro SaaS; não provisionada. |
| Playwright | Jornadas e regressão de interface; @playwright/test já usado pelo aplicativo. |
| Vitest | Framework adicional para regras; instalado, mas testes existentes ainda usam node:test via tsx. |
| Google Maps Scraper | Fonte de prospecção; checkout para referência e serviço Docker fixado por digest. Operação: docs/MAPS-SCRAPER.md. |
| Coolify | Opção de deploy em servidor próprio; não instalado como serviço. |

Reproduzir: `npm run tools:sync`. Conferir sem mudanças: `npm run tools:verify`. Apenas uma: `npm run tools:sync -- --only ChatDev`.

O script não sobrescreve checkouts modificados ou em outra revisão. Atualizações são tarefas próprias, preservando arquivos upstream e licenças. Os provedores e serviços não são inicializados pela sincronização.

Vibe Coding Toolkit (soumatheusgomes/vibe-coding-toolkit) e REA (morluto/rea) continuam referências de desenvolvimento; não são dependências de execução do aplicativo. FreeLLMAPI, SupoClip, MoneyPrinterTurbo, Claw3D, Habblaud e VoiceStudio permanecem excluídos conforme decisão do usuário.