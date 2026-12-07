# T020 — Operação do Stylo Control

## Pedidos e critérios de aceite

- Agenda inspirada no Teams, com identidade Stylo. Validar semana e dia em grade horária, mês, lista, filtros, detalhes e reserva a partir de um horário.
- Revisar o SaaS em desktop e celular. Melhorar contraste, densidade, hierarquia, navegação e estados vazios.
- Clientes, Equipe, Serviços e Unidades abrem na listagem. Botões abrem formulários de criação e edição. Dias da jornada selecionáveis por toque ou clique, com faixas separadas quando necessário.
- Negócio contém Estoque e Entrada de mercadorias. Validar entrada manual, XML de NF-e com chave conferida, saldo por unidade e chave duplicada. Consulta automática por chave depende de um canal SEFAZ autorizado, certificado e regras do destinatário. Não simular uma integração em produção.
- Caixa lista cliente, agendamento, preço e situação. Registrar pagamento uma única vez. Equipe registra pagamentos a profissionais como despesas no Caixa.
- Preservar o banco local e usar dados fictícios nos checks. Não levar banco, certificados ou credenciais à nuvem.

## Retomada

Implementação no checkout de integração, baseada em `19b9e20`. Reutiliza Node/SQLite, API de mesma origem, auditoria, Playwright e os campos de formulário existentes. Consultados Graphify (relatório antigo), skills locais de interface e testes e documentação oficial da NF-e.

O teste Playwright e os 14 checks SaaS passaram após a agenda e os formulários sob demanda. As mudanças posteriores de estoque, pagamentos, edição e seleção de jornadas precisam de validação integrada. Executar `npm run saas:test` e `npm run check`; conferir migração SQLite até v6, reenvio de pagamento, isolamento e lançamentos concorrentes. Ampliar o teste web para percorrer edição, pagamento de cliente, despesa da equipe e entrada manual/XML com dados fictícios. Conferir capturas desktop e mobile.
