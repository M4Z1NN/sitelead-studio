const get = id => document.getElementById(id);
const view = get('view');
const feedback = get('feedback');
const catalog = { customers: 'Clientes', services: 'Serviços', professionals: 'Equipe', units: 'Unidades' };
const pages = { dashboard: 'Visão geral', appointments: 'Agenda', ...catalog, cash: 'Caixa',
  audit: 'Auditoria', onboarding: 'Configuração inicial', support: 'Suporte' };
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
let token, organization, page = 'dashboard', revision = 0;
let agendaPeriod = 'all', agendaDay = '';

function node(tag, content, attributes = {}) {
  const element = document.createElement(tag);
  if (content !== undefined) element.textContent = content;
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function message(text, error = false) {
  feedback.textContent = text;
  feedback.toggleAttribute('data-error', error);
}

function endSession() {
  token = undefined;
  organization = undefined;
  agendaPeriod = 'all';
  agendaDay = '';
  revision++;
  view.replaceChildren();
  get('organization').replaceChildren();
  get('workspace').hidden = true;
  get('access').hidden = false;
}

async function api(path, data) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  if (data) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/' + path, { headers, method: data ? 'POST' : 'GET', body: JSON.stringify(data) });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && token) endSession();
    throw new Error(result.error);
  }
  return result;
}

function route(collection, suffix = '') {
  return 'organizations/' + organization.id + '/' + collection + suffix;
}

async function list(collection) {
  const base = route(collection);
  const items = [];
  for (let offset = 0; ; offset += 100) {
    const result = await api(base + '?offset=' + offset);
    items.push(...result.items);
    if (result.items.length < result.limit) return items;
  }
}

async function run(button, work) {
  button.disabled = true;
  message('');
  try { await work(); }
  catch (error) { message(error.message, true); }
  finally { button.disabled = false; }
}

function submit(form, work) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    run(form.querySelector('button'), () => work(data));
  });
}

function select(name, rows, multiple = false) {
  const control = node('select', undefined, { name, required: '' });
  control.multiple = multiple;
  for (const row of rows) control.add(new Option(row.name, row.id));
  return control;
}

function input(name, type = 'text', attributes = {}) {
  return node('input', undefined, { name, type, required: '', ...attributes });
}

function labeled(label, control) {
  const element = node('label', label);
  element.append(control);
  return element;
}

function formFor(fields, caption, work) {
  const form = node('form', undefined, { class: 'grid', autocomplete: 'off' });
  form.append(...fields.map(([label, control]) => labeled(label, control)), node('button', caption));
  submit(form, work);
  return form;
}

function panel(heading, parent = view, level = 'h2') {
  const section = node('section', undefined, { class: 'panel' });
  section.append(node(level, heading));
  parent.append(section);
  return section;
}

function table(parent, columns, rows) {
  const wrapper = node('div', undefined, { class: 'table', tabindex: 0, role: 'region', 'aria-label': 'Tabela de resultados' });
  const table = node('table');
  const headings = table.createTHead().insertRow();
  for (const column of columns) headings.append(node('th', column, { scope: 'col' }));
  const body = table.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().append(value ?? '');
  }
  wrapper.append(table);
  parent.append(rows.length ? wrapper : node('p', 'Nenhum registro encontrado.'));
}

function iso(day, time) {
  const local = day + 'T' + time;
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short',
  });
  const wanted = Date.parse(local + 'Z');
  let instant = wanted;
  for (let iteration = 0; iteration < 3; iteration++) {
    const actual = formatter.format(instant).replace(' ', 'T');
    if (actual === local) return new Date(instant).toISOString();
    instant += wanted - Date.parse(actual + 'Z');
  }
  throw new Error('Horário inválido no fuso da empresa.');
}

function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: organization.timezone, dateStyle: 'short' }).format(new Date());
}

async function create(collection, data) {
  const company = organization;
  await api(route(collection), data);
  if (organization !== company) return;
  await render();
  message('Registro salvo.');
}

function catalogView(section, collection, items, units, services) {
  const writable = collection === 'customers' || ['owner', 'manager'].includes(organization.role);
  if (writable) {
    const editor = panel('Novo registro', section);
    const fields = [['Nome', input('name', 'text', { maxlength: 180 })]];
    let payload = data => Object.fromEntries(data);
    if (collection === 'customers') {
      const phone = input('phone', 'tel', { pattern: '\\+?[1-9][0-9]{9,14}' });
      phone.required = false;
      fields.push(['Telefone com DDD', phone]);
    }
    if (collection === 'services') {
      fields.push(['Duração (min)', input('durationMinutes', 'number', { min: 5, max: 480 })],
        ['Preço (centavos)', input('priceCents', 'number', { min: 0, max: 100000000 })],
        ['Preparação (min)', input('preparationMinutes', 'number', { min: 0, max: 120, value: 0 })],
        ['Limpeza (min)', input('cleanupMinutes', 'number', { min: 0, max: 120, value: 0 })]);
      payload = data => Object.fromEntries([...data].map(([key, value]) => [key, key === 'name' ? value : Number(value)]));
    }
    if (collection === 'professionals') {
      const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
      fields.push(['Unidade', select('unitId', units)], ['Serviços habilitados', select('serviceIds', services, true)],
        ['Dias de trabalho', select('days', days.map((name, id) => ({ name, id })), true)],
        ['Início da jornada', input('start', 'time', { value: '09:00' })],
        ['Fim da jornada', input('end', 'time', { value: '18:00' })]);
      payload = data => ({
        name: data.get('name'), unitId: data.get('unitId'), serviceIds: data.getAll('serviceIds'),
        hours: data.getAll('days').map(day => ({ weekday: Number(day), start: data.get('start'), end: data.get('end') })),
      });
    }
    if (collection === 'professionals' && (!units.length || !services.length)) {
      editor.append(node('p', 'Cadastre uma unidade e um serviço para adicionar um profissional.'));
    } else editor.append(formFor(fields, 'Salvar', data => create(collection, payload(data))));
  }
  const search = input('search', 'search');
  const results = node('div');
  const extra = {
    customers: ['Telefone', row => row.phone],
    professionals: ['Unidade', row => units.find(unit => unit.id === row.unit_id)?.name],
    services: ['Preço', row => money.format(row.price_cents / 100)],
  }[collection];
  const update = () => {
    results.replaceChildren();
    const filtered = items.filter(item => item.name.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()));
    table(results, extra ? ['Nome', extra[0]] : ['Nome'], filtered.map(row => extra ? [row.name, extra[1](row)] : [row.name]));
  };
  section.append(labeled('Buscar por nome', search), results);
  search.addEventListener('input', update);
  update();
}

function agenda(section, appointments, customers, services, professionals) {
  const bookingDate = input('day', 'date', { min: today() });
  const bookingTime = input('time', 'time');
  if (customers.length && services.length && professionals.length) {
    const editor = panel('Novo agendamento', section);
    editor.append(formFor([
      ['Cliente', select('customerId', customers)], ['Serviço', select('serviceId', services)],
      ['Profissional', select('professionalId', professionals)],
      ['Data', bookingDate], ['Horário', bookingTime],
    ], 'Reservar', data => create('appointments', {
      customerId: data.get('customerId'), serviceId: data.get('serviceId'), professionalId: data.get('professionalId'),
      unitId: professionals.find(row => row.id === data.get('professionalId')).unit_id,
      startAt: iso(data.get('day'), data.get('time')),
    })));
  } else section.append(node('p', 'Para reservar, cadastre um cliente, um serviço e um profissional.'));
  const day = input('filterDay', 'date');
  day.value = agendaDay;
  const professional = select('filterProfessional', [{ name: 'Todos', id: '' }, ...professionals]);
  const service = select('filterService', [{ name: 'Todos', id: '' }, ...services]);
  const status = select('filterStatus', [
    { name: 'Todas', id: '' }, { name: 'Confirmado', id: 'confirmed' },
    { name: 'Concluído', id: 'completed' }, { name: 'Cancelado', id: 'cancelled' },
  ]);
  const calendar = node('div', undefined, { class: 'calendar', role: 'group', 'aria-label': 'Dias do período', hidden: '' });
  const timeGrid = node('div', undefined, { class: 'actions', role: 'group', 'aria-label': 'Horários da jornada', hidden: '' });
  const results = node('div');
  const filters = node('div', undefined, { class: 'toolbar' });
  const period = node('div', undefined, { class: 'actions' });
  const scope = node('div', undefined, { class: 'actions', role: 'group', 'aria-label': 'Visão da agenda' });
  for (const [value, label] of [['day', 'Dia'], ['week', 'Semana'], ['month', 'Mês'], ['all', 'Todas as datas']]) {
    const button = node('button', label, { class: 'secondary', 'data-period': value });
    button.addEventListener('click', () => {
      agendaPeriod = value;
      day.value = value === 'all' ? '' : day.value || today();
      update();
    });
    scope.append(button);
  }
  for (const [label, step] of [['Período anterior', -1], ['Hoje', 0], ['Próximo período', 1]]) {
    const button = node('button', label, { class: 'secondary' });
    button.addEventListener('click', () => {
      if (agendaPeriod === 'all') agendaPeriod = 'day';
      const base = new Date((day.value || today()) + 'T00:00Z');
      if (agendaPeriod === 'month') base.setUTCMonth(base.getUTCMonth() + step, 1);
      else base.setUTCDate(base.getUTCDate() + step * (agendaPeriod === 'week' ? 7 : 1));
      day.value = step === 0 ? today() : base.toISOString().slice(0, 10);
      update();
    });
    period.append(button);
  }
  const search = input('appointmentSearch', 'search');
  filters.append(labeled('Filtrar por data', day), labeled('Filtrar por profissional', professional),
    labeled('Filtrar por serviço', service), labeled('Filtrar por situação', status), labeled('Pesquisar agendamentos', search));
  section.append(node('p', 'Fuso da agenda · ' + organization.timezone), scope, period, filters, calendar, timeGrid, results);
  const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short' });
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: organization.timezone, dateStyle: 'short' });
  const name = (rows, id) => rows.find(row => row.id === id)?.name ?? 'Registro indisponível';
  const update = () => {
    agendaDay = day.value;
    for (const button of scope.children) button.setAttribute('aria-pressed', String(button.dataset.period === agendaPeriod));
    results.replaceChildren();
    const anchor = new Date((day.value || today()) + 'T00:00Z');
    const weekStart = new Date(anchor);
    weekStart.setUTCDate(anchor.getUTCDate() - (anchor.getUTCDay() + 6) % 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekStart.getUTCDate() + 7);
    const start = weekStart.toISOString().slice(0, 10), end = weekEnd.toISOString().slice(0, 10);
    const query = search.value.trim().toLocaleLowerCase('pt-BR');
    const rows = appointments.filter(row => {
      const scheduled = date.format(row.start_at);
      const matchesPeriod = agendaPeriod === 'all' || (agendaPeriod === 'day' && scheduled === day.value)
        || (agendaPeriod === 'week' && scheduled >= start && scheduled < end)
        || (agendaPeriod === 'month' && scheduled.slice(0, 7) === day.value.slice(0, 7));
      return matchesPeriod && (!professional.value || row.professional_id === professional.value)
        && (!service.value || row.service_id === service.value)
        && (!status.value || (row.completed_at != null ? 'completed' : row.status) === status.value)
        && [name(customers, row.customer_id), name(services, row.service_id), name(professionals, row.professional_id)]
          .some(value => value.toLocaleLowerCase('pt-BR').includes(query));
    });
    calendar.hidden = !['week', 'month'].includes(agendaPeriod);
    timeGrid.hidden = agendaPeriod !== 'day' || day.value < today() || !bookingTime.isConnected;
    timeGrid.replaceChildren();
    if (!timeGrid.hidden) {
      const schedules = professionals.filter(row => !professional.value || row.id === professional.value)
        .flatMap(row => JSON.parse(row.hours)).filter(row => row.weekday === anchor.getUTCDay());
      for (let hour = 0; hour < 24; hour++) {
        if (!schedules.some(row => row.start <= hour * 60 && row.end > hour * 60)) continue;
        const value = String(hour).padStart(2, '0') + ':00';
        const button = node('button', value, { class: 'secondary', 'aria-label': 'Preencher horário ' + value });
        button.addEventListener('click', () => {
          bookingDate.value = day.value;
          bookingTime.value = value;
          bookingTime.focus();
        });
        timeGrid.append(button);
      }
      if (timeGrid.childElementCount === 0) timeGrid.hidden = true;
    }
    calendar.replaceChildren();
    if (!calendar.hidden) {
      const weekly = agendaPeriod === 'week';
      const first = weekly ? weekStart : new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
      const count = weekly ? 7 : new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 0)).getUTCDate();
      const dateLabel = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', dateStyle: 'full' });
      for (const label of ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']) {
        calendar.append(node('span', label, { class: 'calendar-weekday', 'aria-hidden': 'true' }));
      }
      const offset = (first.getUTCDay() + 6) % 7;
      for (let index = 0; index < offset; index++) calendar.append(node('span', undefined, { 'aria-hidden': 'true' }));
      const totals = new Map();
      for (const row of rows) {
        const key = date.format(row.start_at);
        totals.set(key, (totals.get(key) ?? 0) + 1);
      }
      for (let index = 0; index < count; index++) {
        const cell = new Date(first);
        cell.setUTCDate(first.getUTCDate() + index);
        const key = cell.toISOString().slice(0, 10);
        const total = totals.get(key) ?? 0;
        const button = node('button', String(cell.getUTCDate()), {
          class: 'secondary', 'aria-label': dateLabel.format(cell) + ' · ' + total + ' agendamentos',
        });
        if (total) button.append(node('span', total, { class: 'calendar-count', 'aria-hidden': 'true' }));
        if (key === today()) button.setAttribute('aria-current', 'date');
        button.addEventListener('click', () => {
          day.value = key;
          agendaPeriod = 'day';
          update();
          day.focus();
        });
        calendar.append(button);
      }
    }
    table(results, ['Data e hora', 'Cliente', 'Serviço', 'Profissional', 'Status', 'Ações'], rows.map(row => {
      const actions = node('div', undefined, { class: 'actions' });
      if (row.status === 'confirmed' && row.completed_at == null) {
        const change = async (operation, data) => {
          const company = organization;
          await api(route('appointments', '/' + row.id + '/' + operation), { ...data, version: row.version });
          if (organization !== company) return;
          await render();
          message('Agenda atualizada.');
        };
        const cancel = node('button', 'Cancelar', { class: 'secondary' });
        cancel.addEventListener('click', () => {
          if (window.confirm('Cancelar este agendamento?')) run(cancel, () => change('cancel', {}));
        });
        const details = node('details');
        details.append(node('summary', 'Reagendar'), formFor([
          ['Nova data', input('day', 'date', { min: today() })], ['Novo horário', input('time', 'time')],
        ], 'Confirmar alteração', data => change('reschedule', { startAt: iso(data.get('day'), data.get('time')) })));
        actions.append(cancel, details);
        if (row.end_at <= Date.now() && canManageCash()) {
          const complete = node('button', 'Concluir e registrar receita');
          complete.addEventListener('click', () => {
            if (window.confirm('Concluir o atendimento e registrar o preço da reserva como receita?')) {
              run(complete, () => change('complete', {}));
            }
          });
          actions.append(complete);
        }
      }
      return [format.format(row.start_at), name(customers, row.customer_id), name(services, row.service_id),
        name(professionals, row.professional_id), row.completed_at != null ? 'Concluído' : row.status === 'confirmed' ? 'Confirmado' : 'Cancelado', actions];
    }));
  };
  day.addEventListener('change', () => {
    if (!day.value) agendaPeriod = 'all';
    else if (agendaPeriod === 'all') agendaPeriod = 'day';
    update();
  });
  professional.addEventListener('change', update);
  service.addEventListener('change', update);
  status.addEventListener('change', update);
  search.addEventListener('input', update);
  update();
}

function canManageCash() {
  return ['owner', 'manager', 'finance'].includes(organization.role);
}

function cashView(section, items) {
  const editor = panel('Novo lançamento', section);
  editor.append(formFor([
    ['Descrição', input('description', 'text', { maxlength: 180 })],
    ['Tipo', select('direction', [{ id: 'income', name: 'Receita' }, { id: 'expense', name: 'Despesa' }])],
    ['Valor (centavos)', input('amountCents', 'number', { min: 1, max: 100000000 })],
  ], 'Lançar', data => create('cash', { ...Object.fromEntries(data), amountCents: Number(data.get('amountCents')) })));
  const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short' });
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: organization.timezone, dateStyle: 'short' });
  const period = input('cashMonth', 'month');
  const direction = select('cashDirection', [
    { id: '', name: 'Todos' }, { id: 'income', name: 'Receitas' }, { id: 'expense', name: 'Despesas' },
  ]);
  const controls = node('div', undefined, { class: 'toolbar' });
  controls.append(labeled('Mês dos lançamentos', period), labeled('Filtrar lançamentos por tipo', direction));
  const results = node('div');
  section.append(controls, results);
  const update = () => {
    const filtered = items.filter(row => (!period.value || date.format(row.posted_at).startsWith(period.value))
      && (!direction.value || row.direction === direction.value));
    const totals = { income: 0, expense: 0 };
    for (const row of filtered) totals[row.direction] += row.amount_cents;
    const cards = node('div', undefined, { class: 'metrics' });
    for (const [label, total] of [['Receitas', totals.income], ['Despesas', totals.expense], ['Saldo', totals.income - totals.expense]]) {
      const card = node('p', label);
      card.append(node('strong', money.format(total / 100)));
      cards.append(card);
    }
    results.replaceChildren(cards);
    table(results, ['Data', 'Descrição', 'Tipo', 'Valor'], filtered.map(row => [
      format.format(row.posted_at), row.description, row.direction === 'income' ? 'Receita' : 'Despesa', money.format(row.amount_cents / 100),
    ]));
  };
  period.addEventListener('change', update);
  direction.addEventListener('change', update);
  update();
}

function dashboardView(section, { appointments, customers, services, professionals, cash }) {
  const now = Date.now();
  const currentDay = today();
  const currentMonth = currentDay.slice(0, 7);
  const previousMonthDate = new Date(currentMonth + '-01T00:00:00Z');
  previousMonthDate.setUTCMonth(previousMonthDate.getUTCMonth() - 1);
  const previousMonth = previousMonthDate.toISOString().slice(0, 7);
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: organization.timezone, dateStyle: 'short' });
  const time = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short' });
  const dayAppointments = appointments.filter(row => date.format(row.start_at) === currentDay);
  const monthAppointments = appointments.filter(row => date.format(row.start_at).startsWith(currentMonth));
  const open = row => row.status === 'confirmed' && row.completed_at == null;
  const upcoming = appointments.filter(row => open(row) && row.start_at >= now);
  const amount = cents => money.format(cents / 100);
  const bookings = ['Agendamentos do mês', monthAppointments.length, `${dayAppointments.length} hoje`];
  const forecast = ['Receita prevista para hoje', amount(dayAppointments.filter(open).reduce((sum, row) => sum + row.price_cents, 0)), 'Atendimentos em aberto'];
  const future = ['Reservas futuras', upcoming.length, 'Horários confirmados'];
  let metrics = [bookings, forecast, future];
  if (cash) {
    const revenue = cash.filter(row => row.direction === 'income');
    const sum = rows => rows.reduce((total, row) => total + row.amount_cents, 0);
    const monthly = revenue.filter(row => date.format(row.posted_at).startsWith(currentMonth));
    const prior = revenue.filter(row => date.format(row.posted_at).startsWith(previousMonth));
    const expenses = cash.filter(row => row.direction === 'expense' && date.format(row.posted_at).startsWith(currentMonth));
    metrics = [bookings, ['Faturamento do mês', amount(sum(monthly)), `Mês anterior: ${amount(sum(prior))}`],
      ['Receita registrada hoje', amount(sum(revenue.filter(row => date.format(row.posted_at) === currentDay))), 'Receitas do caixa'],
      forecast, future, ['Resultado do caixa no mês', amount(sum(monthly) - sum(expenses)), 'Receitas menos despesas']];
  }
  section.append(node('p', 'Acompanhe os atendimentos e os resultados da sua empresa.', { class: 'dashboard-intro' }));
  const cards = node('div', undefined, { class: 'metrics dashboard-metrics' });
  for (const [label, total, note] of metrics) {
    const metric = node('p', label);
    metric.append(node('strong', total), node('small', note));
    cards.append(metric);
  }
  section.append(cards);
  const bottom = node('div', undefined, { class: 'dashboard-detail' });
  section.append(bottom);
  const next = panel('Próximos atendimentos', bottom);
  const lookup = rows => new Map(rows.map(row => [row.id, row.name]));
  const customerNames = lookup(customers), serviceNames = lookup(services), professionalNames = lookup(professionals);
  table(next, ['Data e hora', 'Cliente', 'Serviço', 'Profissional'], upcoming.slice(0, 8).map(row => [
    time.format(row.start_at), customerNames.get(row.customer_id), serviceNames.get(row.service_id), professionalNames.get(row.professional_id),
  ]));
  const pending = appointments.filter(row => open(row) && row.end_at <= now).length;
  const alerts = panel('Alertas operacionais', bottom);
  alerts.append(node('p', pending ? `${pending} atendimento(s) com horário encerrado aguardando conclusão ou cancelamento.`
    : 'Nenhum atendimento pendente de encerramento.'));
}

function openPage(key) {
  page = key;
  message('');
  return render();
}

function onboardingView(section, data) {
  const steps = [
    ['Unidade', 'units', data.units.length > 0],
    ['Primeiro serviço', 'services', data.services.length > 0],
    ['Profissional com jornada e serviços', 'professionals', data.professionals.length > 0],
    ['Primeira reserva ativa', 'appointments', data.appointments.some(row => row.status === 'confirmed')],
  ];
  const completed = steps.filter(([, , done]) => done).length;
  section.append(node('p', `${completed} de ${steps.length} etapas concluídas`),
    node('progress', undefined, { value: completed, max: steps.length, 'aria-label': 'Progresso da configuração' }));
  const list = node('ol');
  for (const [label, destination, done] of steps) {
    const row = node('li');
    const button = node('button', label, { class: 'secondary' });
    button.addEventListener('click', () => openPage(destination));
    row.append(button, node('span', done ? ' Concluída' : ' Pendente'));
    list.append(row);
  }
  section.append(list);
}

function auditView(section, events) {
  const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'medium' });
  const labels = {
    'organization.created': 'Empresa criada', 'units.created': 'Unidade cadastrada',
    'customers.created': 'Cliente cadastrado', 'services.created': 'Serviço cadastrado',
    'professionals.created': 'Colaborador cadastrado', 'appointment.created': 'Reserva criada',
    'appointment.rescheduled': 'Reserva reagendada', 'appointment.cancelled': 'Reserva cancelada',
    'appointment.completed': 'Atendimento concluído', 'cash.posted': 'Lançamento registrado',
    'support.opened': 'Chamado aberto', 'support.replied': 'Resposta registrada', 'support.closed': 'Chamado encerrado',
  };
  const search = input('auditSearch', 'search');
  const results = node('div');
  section.append(labeled('Buscar ação ou registro', search), results);
  const update = () => {
    const query = search.value.trim().toLocaleLowerCase('pt-BR');
    results.replaceChildren();
    const rows = events.toReversed().filter(event =>
      (labels[event.action] ?? event.action).toLocaleLowerCase('pt-BR').includes(query) || event.entity_id.includes(query));
    table(results, ['Data e hora', 'Ação', 'Registro'], rows.map(event => [
      format.format(event.created_at), labels[event.action] ?? event.action, event.entity_id,
    ]));
  };
  search.addEventListener('input', update);
  update();
}

function supportView(section, tickets) {
  const editor = panel('Novo chamado', section);
  editor.append(formFor([
    ['Assunto', input('subject', 'text', { maxlength: 180 })],
    ['Descrição do chamado', node('textarea', undefined, { name: 'description', required: '', maxlength: 3000 })],
  ], 'Abrir chamado', data => create('support', Object.fromEntries(data))));
  const search = input('ticketSearch', 'search');
  const list = node('div');
  const detail = node('div');
  section.append(labeled('Buscar por número ou assunto', search), list, detail);
  const company = organization;
  let selection = 0;
  async function show(id) {
    const current = ++selection;
    const ticket = await api(route('support', '/' + id));
    if (organization !== company || !detail.isConnected || current !== selection) return;
    detail.replaceChildren();
    const card = panel(ticket.subject, detail);
    card.append(node('p', ticket.description), node('p', ticket.closed_at ? 'Encerrado' : 'Aberto'));
    const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short' });
    for (const reply of ticket.messages) card.append(node('p', format.format(reply.posted_at)), node('p', reply.message));
    if (ticket.closed_at) return;
    card.append(formFor([['Resposta', node('textarea', undefined, { name: 'message', required: '', maxlength: 3000 })]],
      'Registrar resposta', async data => {
        await api(route('support', '/' + id + '/reply'), Object.fromEntries(data));
        if (organization === company && detail.isConnected && current === selection) await show(id);
      }));
    const close = node('button', 'Encerrar chamado', { class: 'secondary' });
    close.addEventListener('click', () => {
      if (!window.confirm('Encerrar este chamado?')) return;
      run(close, async () => {
        await api(route('support', '/' + id + '/close'), {});
        if (organization === company && detail.isConnected) await render();
      });
    });
    card.append(close);
  }
  const update = () => {
    const query = search.value.trim().toLocaleLowerCase('pt-BR');
    list.replaceChildren();
    table(list, ['Número', 'Assunto', 'Situação'], tickets.filter(row =>
      row.id.startsWith(query) || row.subject.toLocaleLowerCase('pt-BR').includes(query)).map(row => {
      const open = node('button', row.subject, { class: 'secondary' });
      open.addEventListener('click', () => run(open, () => show(row.id)));
      return [row.id.slice(0, 8), open, row.closed_at ? 'Encerrado' : 'Aberto'];
    }));
  };
  search.addEventListener('input', update);
  update();
}

async function render() {
  const current = ++revision;
  const selected = page;
  get('workspace-location').textContent = pages[selected];
  view.replaceChildren(node('p', 'Carregando…'));
  view.setAttribute('aria-busy', 'true');
  for (const button of get('navigation').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.page === selected));
    button.hidden = button.dataset.page !== 'support' && (organization.role === 'finance' ? button.dataset.page !== 'cash'
      : organization.role === 'professional' || (button.dataset.page === 'cash' && !canManageCash())
        || (button.dataset.page === 'audit' && organization.role !== 'owner'));
  }
  for (const group of get('navigation').children) group.hidden = !group.querySelector('button:not([hidden])');
  try {
    const collections = selected === 'dashboard' || selected === 'appointments'
      ? ['appointments', 'customers', 'services', 'professionals']
      : selected === 'professionals' ? [selected, 'units', 'services'] : selected === 'onboarding'
        ? ['units', 'services', 'professionals', 'appointments'] : [selected];
    if (selected === 'dashboard' && canManageCash()) collections.push('cash');
    const data = Object.fromEntries(await Promise.all(collections.map(async key => [key, await list(key)])));
    if (current !== revision) return;
    view.replaceChildren();
    const section = panel(pages[selected], view, 'h1');
    section.classList.toggle('dashboard', selected === 'dashboard');
    if (selected === 'dashboard') dashboardView(section, data);
    else if (selected === 'appointments') agenda(section, data.appointments, data.customers, data.services, data.professionals);
    else if (selected === 'cash') cashView(section, data.cash);
    else if (selected === 'audit') auditView(section, data.audit);
    else if (selected === 'onboarding') onboardingView(section, data);
    else if (selected === 'support') supportView(section, data.support);
    else catalogView(section, selected, data[selected], data.units, data.services);
  } catch (error) {
    if (current === revision) {
      const retry = node('button', 'Tentar novamente');
      retry.addEventListener('click', render);
      view.replaceChildren(node('p', error.message), retry);
    } else if (!token) message(error.message, true);
  } finally {
    if (current === revision) view.setAttribute('aria-busy', 'false');
  }
}

const organizations = get('organization');
for (const [heading, keys] of [
  ['Operação', ['dashboard', 'appointments', 'customers', 'professionals', 'services', 'units']],
  ['Negócio', ['cash', 'audit']], ['Conta', ['onboarding', 'support']],
]) {
  const group = node('div', undefined, { class: 'nav-group', role: 'group', 'aria-label': heading });
  group.append(node('p', heading, { class: 'nav-heading', 'aria-hidden': 'true' }));
  for (const key of keys) {
    const button = node('button', pages[key], { 'data-page': key, 'aria-pressed': 'false' });
    button.addEventListener('click', () => openPage(key));
    group.append(button);
  }
  get('navigation').append(group);
}

async function login(credentials) {
  token = (await api('auth/login', credentials)).token;
  try {
    const items = await api('organizations');
    if (!items.length) throw new Error('Sua conta não tem uma empresa ativa.');
    organizations.replaceChildren(...items.map(row => new Option(row.name, row.id)));
    organizations.onchange = () => {
      organization = items.find(row => row.id === organizations.value);
      agendaPeriod = 'all';
      agendaDay = '';
      page = organization.role === 'finance' ? 'cash' : organization.role === 'professional' ? 'support' : 'dashboard';
      render();
    };
    get('access').hidden = true;
    get('workspace').hidden = false;
    get('login').reset();
    organization = items[0];
    page = organization.role === 'finance' ? 'cash' : organization.role === 'professional' ? 'support' : 'dashboard';
    await render();
  } catch (error) {
    await api('auth/logout', {}).catch(() => {});
    endSession();
    throw error;
  }
}

submit(get('login'), data => login(Object.fromEntries(data)));
submit(get('register'), async data => {
  await api('auth/register', Object.fromEntries(data));
  get('register').reset();
  await login({ email: data.get('email'), password: data.get('password') });
});
get('logout').addEventListener('click', event => run(event.currentTarget, async () => {
  await api('auth/logout', {});
  endSession();
  message('Sessão encerrada.');
}));
api('segments').then(segments => {
  const control = get('register').elements.segment;
  for (const segment of segments) control.add(new Option(segment.name, segment.id));
}).catch(error => message(error.message, true));
