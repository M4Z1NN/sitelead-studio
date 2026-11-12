# Especificação funcional multissegmento

Direção autorizada em 12/11/2026 pelo prompt identificado em PROJECT_AUDIT.md.
Studio OS é nome provisório. Sitelead permanece produto comercial separado.

## Produto, segmentos e perfis

Uma base operacional compartilhada, empresas isoladas, unidades, permissões,
terminologias e módulos por configuração. Famílias: beleza/cuidados pessoais;
saúde/odontologia/veterinária; bem-estar/esportes; educação/consultoria;
pets, automotivo, manutenção, fotografia, locação e outros serviços agendados.
Não desenvolver aplicações independentes para cada segmento.

API inicial contém oito configurações administrativas, sem todos os subsegmentos,
templates ou campos especializados. Saúde/odontologia habilitam somente agenda
administrativa. Prontuário, odontograma e decisões clínicas não são suportados.

Visão de perfis: superadmin SaaS, proprietário, administrador da empresa,
gerente, recepcionista, profissional, financeiro e cliente. T013 cria somente
proprietário; gerente pode operar catálogo/agenda; recepcionista lê cadastros,
cria clientes e opera agenda. Auditoria exclusiva do proprietário.
Papéis professional/finance são reconhecidos, mas negados nas rotas gerais
enquanto não existem permissões específicas. Sem convite, promoção de papel,
vínculo adicional, portal ou superadmin neste incremento.

## Fluxo disponível por API

1. Consultar segmentos; cadastrar e-mail, senha, empresa, segmento e fuso IANA.
2. Entrar; receber sessão de oito horas. Sair revoga a sessão.
3. Consultar empresas vinculadas; selecionar empresa na URL autorizada.
4. Cadastrar unidades, clientes, serviços em centavos e profissionais.
5. Definir unidade, serviços habilitados e jornada semanal do profissional.
6. Reservar serviço individual; consultar agenda; reagendar/cancelar com versão.
7. Proprietário consulta histórico de alterações com autor identificado.

Regras: tenant/papel não vêm do payload; campos desconhecidos são rejeitados.
E-mail único normalizado; senha 12–128 caracteres; hash scrypt e sessão derivada.
Conta/empresa/vínculo inativo bloqueiam imediatamente o acesso seguinte.
Profissional atua em uma unidade e só executa serviços habilitados na empresa.

Jornada usa intervalos não sobrepostos (0=domingo), no fuso da empresa.
Reserva usa UTC ISO com precisão de minuto, no futuro em até 366 dias.
Preparação/limpeza ocupam o profissional e precisam caber na jornada. Não há
atendimento atravessando dias locais. Intervalos ocupados são semiabertos;
triggers impedem conflito entre conexões. Reagendamento conserva demais vínculos
e preço original, incrementa versão e rejeita versão desatualizada.
Cancelar libera ocupação e mantém histórico; cancelado não pode ser reagendado.
Preço da reserva é snapshot, não venda/recebimento/comissão/receita.
Listas paginadas de 100 itens; filtros de disponibilidade ainda não existem.

## Visão completa e critérios de aceite

| Domínio | Funcionalidades previstas | Aceite antes de declarar concluído |
| --- | --- | --- |
| Identidade/empresa | Verificação de e-mail, recuperação, MFA, convites, dispositivos, RBAC por unidade | Fluxos reais, revogação e testes negativos entre empresas |
| Configuração | Marca, endereço, plano, módulos, terminologia e multiunidade | Persistência e experiência alterada sem editar código |
| CRM/equipe/catálogo | Preferências, consentimentos, duplicidades, escalas, preços, serviços compostos | CRUD autorizado, histórico e regras de vínculo |
| Agenda | Slots comuns a todos os canais, salas/equipamentos, bloqueios, feriados, grupos, recorrência, múltiplos serviços e estados completos | Mesma fonte de verdade; testes de lotação, colisão, fusos e concorrência |
| Portais | Público, profissional e cliente; calendário responsivo | Reserva real, acesso mínimo, E2E e revisão visual |
| Atendimento/PDV | Check-in, execução, comanda, descontos e divisão de pagamentos | Finalização transacional sem duplicar efeitos |
| Financeiro | Recebíveis/pagáveis, caixa, transferências, taxas, estornos, conciliação e DRE | Separar venda, recebimento, lucro e caixa; reversões testadas |
| Comissões | Por serviço/produto/profissional, metas, pacotes e ajustes | Base explícita e estorno consistente; não substituir folha formal |
| Recorrência/pacotes | Créditos, validade, utilização, renovação, suspensão e reembolso | Consumo/estorno atômicos, cobrança idempotente |
| Produtos/estoque | Fornecedores, custos, entradas/saídas, materiais e rastreabilidade | Movimentos auditáveis integrados ao atendimento |
| Fidelidade/marketing | Pontos, cupons, indicação, eventos/condições/ações | Consentimento, limites, deduplicação e reversões |
| WhatsApp/IA | Canal oficial por empresa, inbox, ferramentas administrativas e transferência humana | Webhook autenticado; reserva real antes de confirmar; custos por tenant |
| Saúde/odontologia | Responsáveis, CRO/especialidades, prontuário, arquivos privados, odontograma por superfície, planos e sessões | Requisitos vigentes verificados antes da implementação; acesso clínico segregado e auditado |
| Administração SaaS | Planos/preços dinâmicos, franquias, cobranças, custos, assinantes e suporte | Sem preços rígidos de oferta; superadmin sem acesso clínico rotineiro |
| Dashboard/relatórios | Ocupação, receita, recebimentos, margem, recorrência e filtros | Dados operacionais reais e definições explícitas de indicadores |

## Qualidade e integrações

Produção exige HTTPS, arquivos privados, segredos, retenção, backup/restauração,
observabilidade, migrações e rollback comprovados. Interface terá acessibilidade,
responsividade e estados vazios/carregando/erro. Interface ainda não criada.
WhatsApp oficial, gateway a decidir, e-mail, arquivos e IA entrarão por adaptadores.
Não reutilizar credencial Google do desktop. Sem dados clínicos para marketing
ou treinamento; IA não diagnostica/prescreve. Não presumir conformidade técnica
como conformidade jurídica. Nenhum provedor foi conectado ou cobrança realizada.
