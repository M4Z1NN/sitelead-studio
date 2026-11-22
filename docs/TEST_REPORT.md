# Validação local

| Comando | Resultado |
| --- | --- |
| `npm.cmd run check` | Aprovado. Tipos, sete testes desktop, build, 12 testes SaaS de API/banco e sintaxe da apresentação. |
| `npm.cmd run saas:test` | Aprovado. 13 cenários incluindo E2E web no Chrome com banco SQLite temporário em memória. |
| `git diff --check` | Aprovado. Avisos de conversão CRLF para LF. |

O cenário web cria uma empresa e registros fictícios, abre agenda em viewport de 390 px, reserva, verifica erro de conflito, cancela, grava despesa e encerra sessão. A captura fica em `.runtime/saas/web-mobile.png`. A suíte HTTP verifica reagendamento, disputa entre conexões, sessão, permissões, isolamento, persistência e receita única em conclusões simultâneas.

A compilação desktop emite avisos de tamanho de bundle e comentários de dependências. O E2E Electron e os ambientes de produção ficaram fora desta execução. A observação do Salon e os testes do Sitelead são evidências independentes.

O incremento de suporte e configuração inicial acrescentou cobertura HTTP de isolamento, resposta e encerramento. O Playwright percorreu o checklist, abriu um chamado, registrou resposta, encerrou e encontrou o evento de auditoria.
