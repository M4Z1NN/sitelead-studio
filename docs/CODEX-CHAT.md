# Codex no terminal do Sitelead

Na raiz do projeto, abra o chat com `npm.cmd run codex:chat`. Digite um pedido por linha. O roteador classifica cada mensagem pelo texto, mostra o perfil escolhido e usa a conversa anterior na próxima execução. A classificação usa regras locais e dispensa uma segunda chamada ao modelo.

| Tarefa | Modelo solicitado | Esforço |
| --- | --- | --- |
| Texto, tradução e correções pontuais | GPT-6 Luna | Baixo |
| CSS, layout e ajustes visuais | GPT-6.1 Terra | Médio |
| Implementação ou correção de rotina | GPT-6.1 Sol | Médio |
| Arquitetura, migração ou refatoração | GPT-6.1 Sol | Alto |
| Arquitetura distribuída, falha entre serviços ou refatoração difícil | GPT-6.2 Astra | Alto |

As regras usam apenas o texto da mensagem atual, então inclua o módulo e o risco também ao retomar uma tarefa complexa. A CLI precisa estar autenticada e os modelos precisam estar disponíveis na conta. Se a CLI falhar, o roteador mostra o erro e aguarda o próximo pedido.

- `:status` mostra o ID da conversa. `:new` limpa a referência local para o próximo pedido começar outra conversa. `:exit` fecha o chat.
- `npm.cmd run codex:chat -- --dry-run` mostra as escolhas sem invocar o Codex ou escrever estado.
- O Codex mantém o histórico da sessão. O roteador salva apenas o ID em `.runtime/codex-chat-session`, ignorado pelo Git. Use uma instância do roteador por checkout.
- Em sessões longas, a CLI gerencia a compactação automática. Para compactar explicitamente, digite `/compact` no roteador para obter o comando `codex.cmd resume <ID>`. Execute-o na raiz em outro terminal, use `/compact` na interface interativa e volte ao roteador após a compactação. A operação também consome processamento.
- Para tarefas grandes, indique o módulo, os arquivos ou símbolos relevantes e o critério de aceite. Os checkpoints devem preservar decisões, mudanças, testes e pendências.

O roteamento funciona no terminal aberto por esse comando. As instruções de eficiência em `AGENTS.md` também se aplicam ao Codex no aplicativo, onde a seleção de modelo da sessão é feita pelo cliente.
