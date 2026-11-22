# Salon como referência funcional

Observação de 22/11/2026 com REA MCP e Chrome. Login realizado manualmente em perfil isolado. O inventário registra rótulos e rotas. A sessão e os dados do estabelecimento permanecem no navegador.

| Evidência REA | Resultado confirmado |
| --- | --- |
| `ev_0c03cb214bba3da6ae6265fec8153f8f82d64e27d7f4180b75bd66ffebdb1f0d` | A abertura anônima de [landing-page](https://www.salon.app.br/landing-page) redireciona para [login](https://www.salon.app.br/login). |
| `ev_81d73e6a9490bcb51b35f523915f2ab51ec9ff41e91015b8f914e2d0baed70cc` | Login administrativo e de colaborador, Google, recuperação de senha, convite e portal do cliente. A rede solicitou chunks com nomes React, React DOM e Rolldown. |
| `ev_6ee1159c3dc083ba9910bbe2236a219894fdc1d3cdc359de52dc95b40c43e7fe` | Onboarding com quatro passos. O texto de ajuda informa que o serviço deve ser vinculado aos colaboradores habilitados para aparecer no agendamento. O clique no dashboard retornou ao onboarding. |
| `ev_1a296121dc9fa6da5fdab8732dd31ea841bf6c05815511697cafdf044afd3236` | Navegação pelas rotas identificadas. Foram observados o estado vazio de clientes, os controles de serviços/equipe, o financeiro, o aviso de preparação do estoque e a assinatura. Algumas telas redirecionaram ao onboarding depois da renderização. |
| `ev_ee3cf804ab93eb600c853fa171eed721cd8bfc4f875b9b51846d9c5bb068cc7c` | Agenda diária vazia, calendário, filtros de situação e catálogos. Editor da página, conta/permissões e suporte. |
| `ev_b9bafcd4d243462b34ebce2c8dee41c7093872cb884c64a21fdcd71ccfd6747f` | Abertura dos formulários de agenda, clientes, serviços e equipe sem submissão. A rede registrou GET, POST e HEAD iniciados pela página durante a navegação. |
| `ev_f51f09c7e54cd8a166fc0fe5a1e6d25371f5077d957c698e56837c16230b412a` | Análise estática de bundle no alvo CDP. O resumo contabilizou 99 fontes, 98 completas e uma indisponível. O detector não retornou padrões de rota nessa análise. O mapa deste relatório baseia-se na navegação observada. |

**Inferido** a partir do frontend público: os chunks sugerem um frontend React modular. A renderização do financeiro antes do redirecionamento demonstra exposição da interface e deixa em aberto a disponibilidade das operações para a conta.

## Campos observados sem submissão

- **Agenda** inclui cliente, telefone opcional, serviço, colaborador, forma de pagamento opcional, data, início, duração, valor, situação e observações.
- **Clientes** inclui nome, sobrenome, telefone, WhatsApp, e-mail, nascimento, endereço, cidade, estado, situação e observações.
- **Serviços** inclui nome, categoria, situação, descrição, duração, preço, custo e ordem de exibição.
- **Colaboradores** inclui nome, sobrenome, contatos, cargo, especialidade, contratação, apresentação, nome público, função, tipo, percentual e observações internas. O campo percentual confirma exposição de configuração, sem estabelecer como é calculada a comissão.

**Não verificado**: validação efetiva de gravações, regras internas de conflito, recebimento, comissão, perfis alternativos, estruturas JSON e backend do Salon. Os registros autenticados foram sintetizados por rótulos. Não foram retidos screenshots autenticados nem corpos de requisição. O cenário de resolução de tela mobile do Salon ficou pendente.

## Revisita autenticada

O alvo CDP estava em `/dashboard`. O REA percorreu as 12 rotas do menu e devolveu observações parciais das árvores de acessibilidade com a falha `cleanup_incomplete` na desconexão. A leitura do dashboard nesta sessão confirma acesso a indicadores mensais, realizado/previsto de hoje, comissão, lucro, próximos atendimentos e alertas. Também foram observados contadores na agenda, onboarding em estado concluído e limites de equipe por plano anunciados na assinatura.

Após a falha de desconexão do REA, um Chrome independente via Playwright confirmou três telas públicas em 390 px, todas sem rolagem horizontal da página. O portal do cliente oferece login por e-mail e senha e cadastro com nome, e-mail, WhatsApp/telefone e confirmação de senha. A recuperação pede e-mail. O cadastro do gestor pede nome, negócio, endereço da página, e-mail e confirmação de senha, e oferece Google. A interface mobile autenticada continua sem verificação.

As observações confirmam os rótulos e estados vistos na interface. Nenhuma ação de gravação ou cobrança foi acionada. A lista de lacunas está em [FEATURE_PARITY.md](FEATURE_PARITY.md).
