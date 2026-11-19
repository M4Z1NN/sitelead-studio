# Studio OS — fluxograma e mapa funcional do SaaS

**Planejamento para discussão dos sócios · 11/11/2026.** Studio OS é o nome provisório do SaaS, separado do Sitelead desktop. Os fluxogramas abaixo descrevem a visão de produto. O [mapa interativo do SaaS](../.runtime/mapa-saas/graph.html) usa o visualizador do Graphify e mostra os processos locais, parciais e planejados. Os [comandos de geração](setup.md#graphify--19112026) recriam o HTML a partir do [catálogo de processos](Mapa-SaaS-processos.txt).

## 1. Visão geral

```mermaid
flowchart LR
    A[Sitelead: prospecção e proposta] -->|Venda e implantação aprovadas| B[Cadastro da empresa no SaaS]
    B --> C[Configurar unidade, equipe e catálogo]
    C --> D[Publicar página e liberar agenda]
    D --> E[Cliente descobre e agenda]
    E --> F[Recepção e atendimento]
    F --> G[Comanda e pagamento]
    G --> H[Pós-atendimento e retorno]
    H --> E
    F --> I[Estoque e comissão]
    G --> J[Financeiro e indicadores]
    K[Gestor: administração e suporte] --> B
    K --> C
    K --> J
    L[Assinatura do estabelecimento] --> B
```

O Sitelead apoia a venda; o SaaS mantém a operação de cada estabelecimento. A passagem de dados entre os produtos exige definição e autorização; não há integração implementada.

## 2. Perfis e acessos

| Perfil | Funções previstas | Limites propostos |
| --- | --- | --- |
| Administrador da plataforma | Gerir empresas, planos, suporte, incidentes e cobrança do SaaS | Acesso de suporte controlado, justificado e auditado; não acesso irrestrito por padrão. |
| Proprietário da empresa | Configurar empresa, unidades, plano, equipe, permissões, financeiro e indicadores | Acessa somente suas empresas e unidades autorizadas. |
| Gerente | Operar agenda, equipe, clientes, caixa e relatórios | Permissões e unidades definidas pelo proprietário. |
| Recepção | Agendar, confirmar, atender clientes, comandas e caixa | Acesso conforme função; informações sensíveis restritas. |
| Profissional | Consultar própria agenda, registrar serviços e acompanhar comissões | Acesso apenas à agenda e aos dados necessários, conforme permissão. |
| Cliente final | Agendar, consultar e remarcar horários, visualizar histórico e pacotes | Somente dados e reservas próprios. |
| Contador ou parceiro | Consultar ou exportar informações autorizadas | Acesso opcional, limitado e revogável. |

Uma pessoa pode ter mais de um papel; convites, recuperação de acesso, desativação e troca de unidade devem respeitar as permissões. O desenho definitivo de autenticação e permissões é parte da arquitetura pendente.

## 3. Implantação e configuração

```mermaid
flowchart TD
    A[Venda aprovada] --> B[Criar empresa e responsável]
    B --> C[Selecionar plano e ativar assinatura]
    C --> D[Definir marca, dados e unidades]
    D --> E[Configurar horários e feriados]
    E --> F[Cadastrar serviços, duração e preços]
    F --> G[Convidar equipe e definir permissões]
    G --> H[Configurar recursos: salas e equipamentos]
    H --> I[Definir políticas, pagamentos e comunicação]
    I --> J{Importar cadastros?}
    J -->|Sim| K[Validar prévia, duplicidades e importar]
    J -->|Não| L[Revisar configuração]
    K --> L
    L --> M[Testar agendamento e operação]
    M --> N[Publicar página e iniciar uso]
```

Prevê-se importar clientes, serviços e equipe por arquivo, com mapeamento e relatório de erros; formatos e condições serão definidos. Uma empresa pode ter uma ou mais unidades, sem expor dados de outra empresa. Implantação, migração e treinamento precisam de responsável definido.

## 4. Jornada de agendamento

```mermaid
flowchart TD
    A[Cliente acessa site ou contato da unidade] --> B[Escolhe unidade e serviço]
    B --> C[Escolhe profissional ou qualquer disponível]
    C --> D[Consulta horários compatíveis]
    D --> E{Horário e recursos disponíveis?}
    E -->|Não| D
    E -->|Sim| F[Identificação e dados necessários]
    F --> G{Exige sinal?}
    G -->|Sim| H[Solicitar pagamento e aguardar confirmação]
    G -->|Não| I[Confirmar reserva]
    H -->|Confirmado| I
    H -->|Falhou ou expirou| J[Liberar reserva e informar cliente]
    I --> K[Confirmação e lembretes conforme preferências]
    K --> L{Cliente precisa alterar?}
    L -->|Remarcar| D
    L -->|Cancelar| M[Aplicar política e liberar recursos]
    L -->|Comparecer| N[Check-in e atendimento]
    N --> O[Concluir ou registrar falta]
```

**Regras a especificar:** duração, intervalos e tempo de preparo; agenda do profissional, unidade e equipamentos; horário comercial, férias e bloqueios; serviços simultâneos ou sequenciais; antecedência e lista de espera; políticas de sinal, cancelamento e falta. A confirmação deve verificar disponibilidade de forma atômica para impedir reservas simultâneas do mesmo recurso. Pagamento, comunicação e integrações dependem de provedor e testes reais.

## 5. Recepção, atendimento e caixa

```mermaid
flowchart TD
    A[Reserva ou atendimento sem agendamento] --> B[Identificar cliente e registrar chegada]
    B --> C[Abrir atendimento e comanda]
    C --> D[Executar serviços e registrar profissional]
    D --> E[Adicionar ou ajustar serviços e produtos]
    E --> F{Usa pacote ou benefício?}
    F -->|Sim| G[Validar e consumir saldo autorizado]
    F -->|Não| H[Calcular total, descontos e acréscimos]
    G --> H
    H --> I[Revisar comanda e receber pagamento]
    I --> J{Pagamento confirmado?}
    J -->|Não| K[Manter pendência ou tentar novamente]
    K --> I
    J -->|Sim| L[Fechar comanda e registrar movimento]
    L --> M[Atualizar estoque, comissões e indicadores]
    M --> N[Entregar comprovante e sugerir retorno]
    L --> O{Cancelamento ou estorno posterior?}
    O -->|Sim| P[Registrar motivo e refletir efeitos em caixa, pacote, estoque e comissão]
```

Regras de descontos, pagamentos divididos, sinal previamente pago, fechamento de caixa, estornos e permissões dependem de especificação. Em caso de falha em integração, registrar a pendência e permitir reconciliação sem duplicar movimentos.

## 6. Mapa de funções

| Módulo | Funções previstas | Relações principais |
| --- | --- | --- |
| Empresa e unidades | Identidade, horários, endereço, unidades, configurações e políticas | Equipe, agenda, site, caixa e relatórios. |
| Usuários e equipe | Convites, papéis, permissões, especialidades, escala, férias e histórico | Agenda, atendimento, comissões e auditoria. |
| Serviços e recursos | Categorias, preço, duração, adicionais, profissionais habilitados e recursos necessários | Agenda, comanda, estoque e indicadores. |
| Clientes e CRM | Cadastro, preferências, histórico, origem, etiquetas e acompanhamento | Reservas, comunicação, fidelização e atendimento. |
| Agenda | Calendários por unidade e profissional, bloqueios, encaixes, lista de espera e reagendamento | Disponibilidade, recursos, comunicação e pagamentos. |
| Site e portal | Página com marca, serviços, equipe, informações e agendamento; área do cliente | Catálogo, disponibilidade, reservas e preferências. Domínio e publicação serão definidos. |
| Atendimento e comanda | Check-in, serviços realizados, itens, descontos, observações e encerramento | Agenda, caixa, estoque, pacotes e comissões. |
| Caixa e financeiro gerencial | Abertura e fechamento, pagamentos, despesas, contas a pagar e receber, conciliação e relatórios | Comandas, cobrança, comissões e estornos. Requisitos fiscais específicos ainda precisam ser definidos. |
| Estoque e compras | Produtos, entradas e saídas, consumo, inventário, alertas, fornecedores e compras | Atendimento, venda de produtos e financeiro. |
| Equipe e comissões | Regras por serviço, produto ou profissional; apuração, ajustes e histórico | Comandas, pagamentos, descontos e estornos. |
| Pacotes e fidelização | Pacotes de sessões, validade, saldo, assinaturas do cliente final, cupons e benefícios | Atendimento, caixa, campanhas e regras de cancelamento. |
| Comunicação e marketing | Confirmações, lembretes, retorno, campanhas segmentadas e preferências de contato | Agenda, clientes e provedores externos; envio e custos dependem de configuração. |
| Gestão e indicadores | Faturamento, ocupação, faltas, ticket, retenção, retorno, vendas e desempenho por unidade | Dados operacionais e financeiros, filtrados por permissão. |
| Fichas e arquivos | Formulários de atendimento, anexos, consentimentos e histórico quando pertinentes | Atendimento e cliente; dados sensíveis exigem acesso restrito e avaliação específica antes do piloto. |
| Administração da plataforma | Empresas, planos, limites, assinatura, suporte, auditoria e saúde do serviço | Cobrança do SaaS, permissões e operação da plataforma. |
| Integrações e automações | Pagamentos, mensagens, calendários, importação/exportação e eventos | Cada integração requer escolha de provedor, credenciais, tratamento de falhas e homologação. |

## 7. Assinatura do estabelecimento e suporte

```mermaid
flowchart LR
    A[Empresa escolhe plano] --> B[Contratação e cobrança]
    B --> C{Pagamento confirmado?}
    C -->|Sim| D[Ativar acesso e limites contratados]
    C -->|Não| E[Informar pendência e nova tentativa]
    D --> F[Uso, suporte e acompanhamento]
    F --> G{Alteração ou cancelamento?}
    G -->|Alterar| H[Aplicar nova condição acordada]
    G -->|Cancelar| I[Encerramento, exportação e retenção conforme contrato]
    G -->|Continuar| J[Renovação e cobrança]
    J --> C
```

Separar a assinatura que o estabelecimento paga pelo SaaS dos pagamentos dos clientes por serviços. Planos, carência, inadimplência, limites, exportação e retenção são decisões comerciais em aberto. Suporte deve registrar solicitações e permitir acesso controlado quando necessário.

## 8. Dados, segurança e confiabilidade

- **Isolamento:** cada empresa acessa apenas seus dados; unidades e papéis limitam o acesso dentro da empresa. Testar inclusive arquivos, buscas, exportações e APIs.
- **Rastreabilidade:** registrar alterações relevantes, autoria e horário; controlar convites, acessos de suporte, descontos, estornos e exportações.
- **Proteção e privacidade:** minimizar dados, proteger credenciais, definir acesso a fichas e imagens, retenção, exclusão e atendimento a solicitações. Requisitos legais e contratuais aplicáveis precisam de avaliação específica.
- **Operação:** backups com restauração testada, monitoramento, alertas, recuperação, migrações e retorno de versão. Definir metas de disponibilidade e responsáveis.
- **Integrações:** webhooks autenticados e idempotentes, confirmação dos estados, tentativas controladas, filas e reconciliação de falhas. Nenhum serviço externo está provisionado por este planejamento.

## 9. Entregas propostas e critérios

| Etapa | Escopo sugerido | Evidência para avançar |
| --- | --- | --- |
| Descoberta | Escolher segmento e piloto; entrevistar usuários; mapear rotina, preços e restrições | Hipóteses, prioridades e aceite acordados pelos sócios. |
| Piloto operacional | Empresa e unidade, acesso e permissões, catálogo, profissionais, clientes, agenda, atendimento e caixa básico; página de agendamento se validada como necessária | Jornada ponta a ponta, conflito de reserva, permissões e isolamento testados; feedback do piloto. |
| Expansão operacional | Estoque, compras, comissões, pacotes, financeiro gerencial e comunicação conforme prioridade | Regras e correções de estorno testadas, integração homologada quando aplicável. |
| Crescimento | Multiunidade, campanhas, indicadores avançados, integrações adicionais e automações | Custos, suporte, segurança, recuperação e operação comprovados. |

Esta divisão é uma proposta para discussão, não um cronograma ou compromisso de escopo. O piloto depende da escolha de segmento e da validação de demanda; não é necessário construir todos os módulos antes de aprender com clientes.

## 10. Decisões em aberto

1. Segmento, região e perfil do piloto; quais tarefas mais urgentes resolvemos primeiro?
2. Nome comercial, planos, preço, limites, implantação e responsabilidades de suporte.
3. Serviços, recursos, horários, regras de conflito, cancelamento, sinal, no-show e estorno.
4. Quais papéis acessam cada unidade, dado, ficha, desconto e ação financeira?
5. Qual o alcance inicial do site e portal? Como será feita a publicação e em qual domínio?
6. Provedores e custos de pagamentos, mensagens, hospedagem e autenticação; tratamento de falhas.
7. Política de dados, importação, exportação, retenção e acesso a informações sensíveis.
8. Quais métricas comprovam valor no piloto e quais condições autorizam avançar?

Referências do projeto: [plano do produto](PROJETO-SAAS.md), [tarefas](TAREFAS.md), [decisões](DECISOES.md) e [estado compartilhado](ESTADO.md).
