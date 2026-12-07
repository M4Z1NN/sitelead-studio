const get = id => document.getElementById(id);
const view = get('view');
const feedback = get('feedback');
const catalog = { customers: 'Clientes', services: 'Serviços', professionals: 'Equipe', units: 'Unidades' };
const pages = { dashboard: 'Visão geral', appointments: 'Agenda', ...catalog, cash: 'Caixa',
  stock: 'Estoque', 'stock-receipts': 'Entrada de mercadorias',
  audit: 'Auditoria', onboarding: 'Configuração inicial', support: 'Suporte' };
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
let token, organization, page = 'dashboard', revision = 0;
let agendaPeriod = 'week', agendaDay = '';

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
  agendaPeriod = 'week';
  agendaDay = '';
  revision++;
  view.replaceChildren();
  get('organization').replaceChildren();
  get('workspace').hidden = true;
  get('access').hidden = false;
}

async function api(path, data, method = data ? 'POST' : 'GET') {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  if (data) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/' + path, { headers, method, body: JSON.stringify(data) });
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
  const localFeedback = button.closest('dialog')?.querySelector('.dialog-feedback');
  if (localFeedback) localFeedback.textContent = '';
  try { await work(); }
  catch (error) {
    if (localFeedback?.isConnected) localFeedback.textContent = error.message;
    else message(error.message, true);
  }
  finally { button.disabled = false; }
}

function submit(form, work) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    run(event.submitter ?? form.querySelector('button[type="submit"], button:not([type])'), () => work(data));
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
  parent.append(rows.length ? wrapper : node('p', 'Nenhum registro encontrado.', { class: 'empty-state' }));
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

async function create(collection, data, id) {
  const company = organization;
  await api(route(collection, id ? '/' + id : ''), data, id ? 'PATCH' : 'POST');
  if (organization !== company) return;
  await render();
  message('Registro salvo.');
}

const weekdayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function choiceGroup(title, name, options, checked) {
  const group = node('fieldset', undefined, { class: 'choice-group' });
  group.append(node('legend', title));
  for (const [value, label] of options) {
    const choice = node('input', undefined, { type: 'checkbox', name, value });
    choice.checked = checked.includes(value);
    const item = node('label', undefined, { class: 'choice-chip' });
    item.append(choice, node('span', label));
    group.append(item);
  }
  return group;
}

function professionalFields(form, units, services, previous) {
  const unit = select('unitId', units);
  if (previous) unit.value = previous.unit_id;
  form.append(labeled('Unidade', unit), choiceGroup('Serviços habilitados', 'serviceIds',
    services.map(row => [row.id, row.name]), previous ? JSON.parse(previous.service_ids) : []));
  const schedule = node('div', undefined, { class: 'professional-schedule' });
  const add = node('button', 'Adicionar faixa de horário', { class: 'secondary', type: 'button' });
  const rows = node('div', undefined, { class: 'schedule-rows' });
  const append = (start, end, selected = []) => {
    const row = node('div', undefined, { class: 'schedule-row' });
    const dayGroup = choiceGroup('Dias de trabalho', 'days', [1, 2, 3, 4, 5, 6, 0].map(day => [day, weekdayNames[day]]), selected);
    const remove = node('button', 'Remover faixa', { class: 'secondary', type: 'button' });
    remove.addEventListener('click', () => {
      row.remove();
      if (!rows.childElementCount) append('09:00', '18:00');
      add.focus();
    });
    row.append(dayGroup, labeled('Início da jornada', input('start', 'time', { value: start })),
      labeled('Fim da jornada', input('end', 'time', { value: end })), remove);
    rows.append(row);
    return row;
  };
  if (previous) {
    const groups = Map.groupBy(JSON.parse(previous.hours), shift => clock(shift.start) + '–' + clock(shift.end));
    for (const [range, shifts] of groups) append(...range.split('–'), shifts.map(shift => shift.weekday));
  } else append('09:00', '18:00');
  add.addEventListener('click', () => append('09:00', '18:00').querySelector('input').focus());
  schedule.append(rows, add);
  form.append(schedule);
  return data => ({
    name: data.get('name'), unitId: data.get('unitId'), serviceIds: data.getAll('serviceIds'),
    hours: Array.from(rows.children).flatMap(row => {
      const days = Array.from(row.querySelectorAll('[name="days"]:checked'), control => Number(control.value));
      if (!days.length) throw new Error('Selecione ao menos um dia em cada faixa de horário.');
      return days.map(weekday => ({ weekday, start: row.querySelector('[name="start"]').value, end: row.querySelector('[name="end"]').value }));
    }),
  });
}

function catalogForm(collection, units, services, previous) {
  if (collection === 'professionals' && (!units.length || !services.length)) {
    return node('p', 'Cadastre uma unidade e um serviço para adicionar um profissional.');
  }
  const form = node('form', undefined, { class: 'grid', autocomplete: 'off' });
  form.append(labeled('Nome', input('name', 'text', { maxlength: 180, value: previous?.name ?? '' })));
  let payload = data => Object.fromEntries(data);
  if (collection === 'customers') {
    const phone = input('phone', 'tel', { pattern: '\\+?[1-9][0-9]{9,14}', value: previous?.phone ?? '' });
    phone.required = false;
    form.append(labeled('Telefone com DDD', phone));
  }
  if (collection === 'services') {
    form.append(labeled('Duração (min)', input('durationMinutes', 'number', { min: 5, max: 480, value: previous?.duration_minutes ?? '' })),
      labeled('Preço (centavos)', input('priceCents', 'number', { min: 0, max: 100000000, value: previous?.price_cents ?? '' })),
      labeled('Preparação (min)', input('preparationMinutes', 'number', { min: 0, max: 120, value: previous?.preparation_minutes ?? 0 })),
      labeled('Limpeza (min)', input('cleanupMinutes', 'number', { min: 0, max: 120, value: previous?.cleanup_minutes ?? 0 })));
    payload = data => Object.fromEntries([...data].map(([key, value]) => [key, key === 'name' ? value : Number(value)]));
  }
  if (collection === 'professionals') payload = professionalFields(form, units, services, previous);
  form.append(node('button', 'Salvar', { type: 'submit' }));
  submit(form, data => create(collection, payload(data), previous?.id));
  return form;
}

function catalogView(section, collection, items, units, services, teamPayments) {
  const writable = collection === 'customers' || ['owner', 'manager'].includes(organization.role);
  const dialog = modal('catalog-edit-title', 'Editar cadastro');
  const editContent = node('div');
  if (writable) {
    const editor = editorDialog(section, {
      customers: 'Novo cliente', professionals: 'Novo profissional', services: 'Novo serviço', units: 'Nova unidade',
    }[collection]);
    editor.append(catalogForm(collection, units, services));
    dialog.append(editContent);
    section.append(dialog);
  }
  const search = input('search', 'search');
  const results = node('div');
  const count = node('span', undefined, { class: 'list-count', 'aria-live': 'polite' });
  const extra = {
    customers: ['Telefone', row => row.phone],
    professionals: ['Unidade', row => units.find(unit => unit.id === row.unit_id)?.name],
    services: ['Preço', row => money.format(row.price_cents / 100)],
  }[collection];
  const update = () => {
    results.replaceChildren();
    const filtered = items.filter(item => item.name.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()));
    count.textContent = filtered.length + (filtered.length === 1 ? ' registro' : ' registros');
    const headings = extra ? ['Nome', extra[0]] : ['Nome'];
    if (writable) headings.push('Ações');
    table(results, headings, filtered.map(row => {
      const cells = extra ? [row.name, extra[1](row)] : [row.name];
      if (writable) {
        const edit = node('button', 'Editar', { class: 'secondary', 'aria-label': 'Editar ' + row.name });
        edit.addEventListener('click', () => {
          dialog.querySelector('.dialog-feedback').textContent = '';
          editContent.replaceChildren(catalogForm(collection, units, services, row));
          dialog.showModal();
        });
        cells.push(edit);
      }
      return cells;
    }));
  };
  const controls = node('div', undefined, { class: 'list-controls' });
  controls.append(labeled('Buscar por nome', search), count);
  section.append(controls, results);
  search.addEventListener('input', update);
  update();
  if (teamPayments) teamPaymentsView(section, items, teamPayments);
}

const appointmentStatus = row => row.completed_at != null ? 'completed' : row.status;
const statusLabels = { confirmed: 'Confirmado', completed: 'Concluído', cancelled: 'Cancelado' };
const clock = minutes => [Math.floor(minutes / 60), minutes % 60].map(number => String(number).padStart(2, '0')).join(':');
const dateKey = value => value.toISOString().slice(0, 10);
const addDays = (date, count) => new Date(+date + count * 86400000);

function modal(id, title) {
  const dialog = node('dialog', undefined, { class: 'agenda-dialog', 'aria-labelledby': id });
  const header = node('div', undefined, { class: 'dialog-heading' });
  const close = node('button', 'Fechar', { class: 'secondary', type: 'button' });
  close.addEventListener('click', () => dialog.close());
  header.append(node('h2', title, { id }), close);
  dialog.append(header, node('p', undefined, { class: 'dialog-feedback', role: 'alert' }));
  return dialog;
}

function editorDialog(section, title) {
  const header = node('div', undefined, { class: 'page-heading' });
  const button = node('button', title, { type: 'button' });
  const dialog = modal('editor-title', title);
  button.addEventListener('click', () => {
    dialog.querySelector('.dialog-feedback').textContent = '';
    dialog.showModal();
  });
  header.append(section.querySelector('h1'), button);
  section.prepend(header);
  section.append(dialog);
  return dialog;
}

function hourCalendar({ days, rows, date, time, selectedDay, selectDay, schedule, openBooking, openEvent, names }) {
  const current = today();
  const dateLabel = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', dateStyle: 'full' });
  const weekday = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'short' });
  const minute = instant => {
    const [hour, minute] = time.format(instant).split(':').map(Number);
    return hour * 60 + minute;
  };
  const columns = days.map(day => {
    const key = dateKey(day);
    const events = rows.filter(row => date.format(row.start_at) <= key && date.format(row.end_at) >= key)
      .map(row => ({
        row,
        start: date.format(row.start_at) === key ? minute(row.start_at) : 0,
        end: date.format(row.end_at) === key ? minute(row.end_at) : 1440,
      })).filter(event => event.end > event.start).sort((a, b) => a.start - b.start || b.end - a.end);
    return { day, key, events, shifts: schedule(day) };
  });
  const starts = columns.flatMap(({ shifts, events }) => [...shifts, ...events].map(item => item.start));
  const ends = columns.flatMap(({ shifts, events }) => [...shifts, ...events].map(item => item.end));
  const from = Math.floor(Math.min(8 * 60, ...starts) / 60) * 60;
  const until = Math.ceil(Math.max(19 * 60, ...ends) / 60) * 60;
  const hours = Array.from({ length: (until - from) / 60 }, (_, index) => from + index * 60);
  const grid = node('div', undefined, { class: 'hour-grid' });
  grid.classList.toggle('hour-grid-day', days.length === 1);
  const axis = node('div', undefined, { class: 'hour-axis', 'aria-hidden': 'true' });
  axis.append(node('span', 'Hora', { class: 'hour-heading' }), ...hours.map(hour => node('span', clock(hour), { class: 'hour-slot' })));
  grid.append(axis);
  for (const { day, key, events, shifts } of columns) {
    const column = node('div', undefined, { class: 'hour-column', 'data-day': key });
    column.classList.toggle('hour-today', key === current);
    const heading = node('button', undefined, {
      class: 'hour-heading secondary', 'aria-label': dateLabel.format(day) + ' · ' + events.length + ' agendamentos',
    });
    if (key === current) heading.setAttribute('aria-current', 'date');
    heading.classList.toggle('hour-selected', key === selectedDay);
    heading.append(node('span', weekday.format(day)), node('strong', day.getUTCDate()));
    heading.addEventListener('click', () => selectDay(key));
    const body = node('div', undefined, { class: 'hour-body' });
    for (const hour of hours) {
      const inShift = shifts.some(shift => shift.start <= hour && shift.end > hour);
      const available = openBooking && key >= current && inShift;
      const slot = available ? node('button', '+', {
        class: 'hour-slot hour-book', type: 'button', tabindex: days.length === 1 ? '0' : '-1',
        'aria-label': 'Preencher horário ' + clock(hour) + ' · ' + dateLabel.format(day),
      }) : node('span', undefined, { class: 'hour-slot' });
      slot.classList.toggle('hour-working', inShift);
      if (available) slot.addEventListener('click', () => openBooking(key, clock(hour)));
      body.append(slot);
    }
    let lanes = [];
    let cluster = [];
    let clusterEnd = -1;
    const layer = node('div', undefined, { class: 'event-layer' });
    const flush = () => {
      for (const { row, start, end, lane } of cluster) {
        const state = appointmentStatus(row);
        const client = names(row)[0];
        const event = node('button', undefined, { class: 'agenda-event ' + state, type: 'button',
          'aria-label': [client, ...names(row).slice(1), time.format(row.start_at), statusLabels[state]].join(' · ') });
        event.style.setProperty('--offset', (start - from) / 60);
        event.style.setProperty('--duration', (end - start) / 60);
        event.style.setProperty('--lane', lane);
        event.style.setProperty('--width', 100 / lanes.length + '%');
        event.append(node('strong', client), node('span', time.format(row.start_at) + '–' + time.format(row.end_at)));
        event.addEventListener('click', () => openEvent(row));
        layer.append(event);
      }
    };
    for (const event of events) {
      if (event.start >= clusterEnd) {
        flush();
        cluster = [];
        lanes = [];
        clusterEnd = -1;
      }
      const free = lanes.findIndex(end => end <= event.start);
      const lane = free === -1 ? lanes.length : free;
      lanes[lane] = event.end;
      clusterEnd = Math.max(clusterEnd, event.end);
      cluster.push({ ...event, lane });
    }
    flush();
    if (key === current) {
      const now = minute(Date.now());
      if (now >= from && now < until) {
        const marker = node('span', undefined, { class: 'hour-now', 'aria-hidden': 'true' });
        marker.style.setProperty('--offset', (now - from) / 60);
        body.append(marker);
      }
    }
    body.append(layer);
    column.append(heading, body);
    grid.append(column);
  }
  return grid;
}

function agenda(section, appointments, customers, services, professionals) {
  section.classList.add('agenda-page');
  const current = today();
  const header = node('div', undefined, { class: 'agenda-header' });
  header.append(section.querySelector('h1'));
  section.append(header);
  const bookingDate = input('day', 'date', { min: today() });
  const bookingTime = input('time', 'time');
  let openBooking;
  if (customers.length && services.length && professionals.length) {
    const editor = modal('booking-title', 'Novo agendamento');
    const bookingProfessional = select('professionalId', professionals);
    editor.append(formFor([
      ['Cliente', select('customerId', customers)], ['Serviço', select('serviceId', services)],
      ['Profissional', bookingProfessional],
      ['Data', bookingDate], ['Horário', bookingTime],
    ], 'Reservar', data => create('appointments', {
      customerId: data.get('customerId'), serviceId: data.get('serviceId'), professionalId: data.get('professionalId'),
      unitId: professionals.find(row => row.id === data.get('professionalId')).unit_id,
      startAt: iso(data.get('day'), data.get('time')),
    })));
    const newBooking = node('button', '+ Novo agendamento');
    newBooking.addEventListener('click', () => openBooking());
    header.append(newBooking);
    section.append(editor);
    openBooking = (key = day.value, time = '') => {
      bookingDate.value = key >= current ? key : current;
      bookingTime.value = time;
      bookingProfessional.value = professional.value || professionals[0].id;
      editor.querySelector('.dialog-feedback').textContent = '';
      editor.showModal();
      if (time) editor.querySelector('select').focus();
    };
  } else section.append(node('p', 'Para reservar, cadastre um cliente, um serviço e um profissional.', { class: 'agenda-notice' }));
  const day = input('filterDay', 'date');
  day.value = agendaPeriod === 'all' ? '' : agendaDay || current;
  const professional = select('filterProfessional', [{ name: 'Todos', id: '' }, ...professionals]);
  const service = select('filterService', [{ name: 'Todos', id: '' }, ...services]);
  const status = select('filterStatus', [
    { name: 'Todas', id: '' }, { name: 'Confirmado', id: 'confirmed' },
    { name: 'Concluído', id: 'completed' }, { name: 'Cancelado', id: 'cancelled' },
  ]);
  const calendar = node('div', undefined, { class: 'calendar', role: 'group', 'aria-label': 'Dias do período', hidden: '' });
  const timeGrid = node('div', undefined, { class: 'hour-scroll', role: 'region', tabindex: 0, 'aria-label': 'Calendário de horários', hidden: '' });
  const results = node('div');
  const filters = node('div', undefined, { class: 'agenda-filters' });
  const period = node('div', undefined, { class: 'agenda-period' });
  const range = node('strong', undefined, { class: 'agenda-range', 'aria-live': 'polite' });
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
  for (const [label, step, caption] of [['Período anterior', -1, '‹'], ['Hoje', 0, 'Hoje'], ['Próximo período', 1, '›']]) {
    const button = node('button', caption, { class: 'secondary', 'aria-label': label });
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
  const toolbar = node('div', undefined, { class: 'agenda-toolbar' });
  period.append(range);
  toolbar.append(period, scope);
  const legend = node('div', undefined, { class: 'agenda-legend' });
  for (const [state, label] of Object.entries(statusLabels)) legend.append(node('span', label, { class: 'status-pill ' + state }));
  legend.append(node('span', organization.timezone, { class: 'agenda-zone' }));
  const eventDialog = modal('event-title', 'Detalhes do agendamento');
  const eventDetail = node('div');
  eventDialog.append(eventDetail);
  section.append(toolbar, filters, legend, calendar, timeGrid, results, eventDialog);
  const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short' });
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: organization.timezone, dateStyle: 'short' });
  const time = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const rangeDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  const month = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const name = (rows, id) => rows.find(row => row.id === id)?.name ?? 'Registro indisponível';
  const names = row => [name(customers, row.customer_id), name(services, row.service_id), name(professionals, row.professional_id)];
  const shifts = professionals.flatMap(row => JSON.parse(row.hours).map(shift => ({ ...shift, professional: row.id })));
  const selectDay = key => {
    day.value = key;
    agendaPeriod = 'day';
    update();
    timeGrid.querySelector('.hour-heading.secondary')?.focus();
  };
  const openEvent = row => {
    eventDialog.querySelector('.dialog-feedback').textContent = '';
    eventDetail.replaceChildren(node('h3', names(row)[0]), node('p', names(row).slice(1).join(' · ')),
      node('p', format.format(row.start_at) + ' – ' + time.format(row.end_at)),
      node('span', statusLabels[appointmentStatus(row)], { class: 'status-pill ' + appointmentStatus(row) }), eventActions(row));
    eventDialog.showModal();
  };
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
      const lastDay = date.format(row.end_at - 1);
      const matchesPeriod = agendaPeriod === 'all' || (agendaPeriod === 'day' && scheduled <= day.value && lastDay >= day.value)
        || (agendaPeriod === 'week' && scheduled < end && lastDay >= start)
        || (agendaPeriod === 'month' && scheduled.slice(0, 7) === day.value.slice(0, 7));
      return matchesPeriod && (!professional.value || row.professional_id === professional.value)
        && (!service.value || row.service_id === service.value)
        && (!status.value || appointmentStatus(row) === status.value)
        && names(row).some(value => value.toLocaleLowerCase('pt-BR').includes(query));
    });
    range.textContent = { all: 'Todas as datas', day: rangeDate.format(anchor),
      week: rangeDate.formatRange(weekStart, addDays(weekEnd, -1)), month: month.format(anchor) }[agendaPeriod];
    calendar.hidden = agendaPeriod !== 'month';
    timeGrid.hidden = !['day', 'week'].includes(agendaPeriod);
    timeGrid.replaceChildren();
    if (!timeGrid.hidden) {
      const days = agendaPeriod === 'week' ? Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)) : [anchor];
      timeGrid.append(hourCalendar({ days, rows, date, time, selectedDay: day.value, selectDay, names, openBooking, openEvent,
        schedule: value => shifts.filter(shift => shift.weekday === value.getUTCDay()
          && (!professional.value || shift.professional === professional.value)) }));
    }
    calendar.replaceChildren();
    if (!calendar.hidden) {
      const first = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
      const count = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 0)).getUTCDate();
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
        button.addEventListener('click', () => selectDay(key));
        calendar.append(button);
      }
    }
    if (!timeGrid.hidden && rows.length) return;
    table(results, ['Data e hora', 'Cliente', 'Serviço', 'Profissional', 'Status', 'Ações'], rows.map(row => [
      format.format(row.start_at), ...names(row),
      node('span', statusLabels[appointmentStatus(row)], { class: 'status-pill ' + appointmentStatus(row) }), eventActions(row),
    ]));
  };
  function eventActions(row) {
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
        const complete = node('button', row.paid_at ? 'Concluir atendimento' : 'Concluir e registrar receita');
          complete.addEventListener('click', () => {
            if (window.confirm(row.paid_at ? 'Concluir este atendimento?' : 'Concluir o atendimento e registrar o preço da reserva como receita?')) {
              run(complete, () => change('complete', {}));
            }
          });
          actions.append(complete);
        }
      }
      return actions;
  }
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

const quantityFormat = new Intl.NumberFormat('pt-BR');
function stockQuantity(scaled) {
  const [whole, fraction] = [BigInt(scaled) / 10000n, String(scaled).padStart(4, '0').slice(-4).replace(/0+$/, '')];
  return quantityFormat.format(whole) + (fraction ? ',' + fraction : '');
}

function parseNfe(source, expectedKey) {
  if (/<!DOCTYPE/i.test(source)) throw new Error('Use um XML de NF-e sem declaração DOCTYPE.');
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  const namespace = 'http://www.portalfiscal.inf.br/nfe';
  const child = (parent, key) => Array.from(parent?.children ?? []).find(element => element.localName === key && element.namespaceURI === namespace);
  const value = (parent, key) => child(parent, key)?.textContent.trim() ?? '';
  const root = doc.documentElement;
  const nfe = root.localName === 'NFe' && root.namespaceURI === namespace ? root : child(root, 'NFe');
  const info = child(nfe, 'infNFe');
  const key = info?.getAttribute('Id')?.slice(3);
  if (doc.getElementsByTagName('parsererror').length || !info?.getAttribute('Id')?.startsWith('NFe')
    || !/^\d{6}[A-Z0-9]{12}\d{2}55\d{22}$/.test(key) || value(child(info, 'ide'), 'mod') !== '55') {
    throw new Error('Selecione um XML completo de NF-e modelo 55.');
  }
  if (expectedKey && expectedKey !== key) throw new Error('A chave informada é diferente da chave do XML.');
  const protocol = child(child(root, 'protNFe'), 'infProt');
  if (root.localName === 'nfeProc' && (!['100', '150'].includes(value(protocol, 'cStat')) || value(protocol, 'chNFe') !== key)) {
    throw new Error('O protocolo do XML não corresponde a uma autorização desta chave.');
  }
  const issuer = child(info, 'emit');
  const supplier = value(issuer, 'xNome');
  const lines = Array.from(info.children).filter(element => element.localName === 'det' && element.namespaceURI === namespace);
  const items = lines.map(line => {
    const product = child(line, 'prod');
    const gtin = value(product, 'cEAN');
    const reference = value(product, 'cProd');
    const code = /^\d{8,14}$/.test(gtin) ? gtin : key.slice(6, 20) + '/' + reference;
    return { code: reference ? code : '', name: value(product, 'xProd'), measure: value(product, 'uCom'),
      quantity: value(product, 'qCom'), unitCost: value(product, 'vUnCom') };
  });
  if (!supplier || !items.length || items.length > 500 || items.some(item =>
    !item.code || !item.name || !item.measure || !item.quantity)) throw new Error('O XML precisa ter fornecedor e de 1 a 500 itens completos.');
  return { key, supplier, items };
}

function stockView(section, { stock, units }) {
  const header = node('div', undefined, { class: 'page-heading' });
  const entries = node('button', 'Entrada de mercadorias');
  entries.addEventListener('click', () => openPage('stock-receipts'));
  header.append(section.querySelector('h1'), entries);
  section.append(header);
  const search = input('stockSearch', 'search');
  const unit = select('stockUnit', [{ id: '', name: 'Todas as unidades' }, ...units]);
  const controls = node('div', undefined, { class: 'list-controls' });
  controls.append(labeled('Buscar produto ou código', search), labeled('Unidade', unit));
  const results = node('div');
  section.append(controls, results);
  const unitNames = new Map(units.map(row => [row.id, row.name]));
  const update = () => {
    const query = search.value.trim().toLocaleLowerCase('pt-BR');
    const rows = stock.filter(row => (!unit.value || row.unit_id === unit.value)
      && [row.name, row.code].some(value => value.toLocaleLowerCase('pt-BR').includes(query)));
    results.replaceChildren();
    table(results, ['Produto', 'Código', 'Unidade', 'Saldo'], rows.map(row => [
      row.name, row.code, unitNames.get(row.unit_id), stockQuantity(row.quantity_scaled) + ' ' + row.measure,
    ]));
  };
  search.addEventListener('input', update);
  unit.addEventListener('change', update);
  update();
}

function stockEntryForm(units, stock) {
  const section = node('div');
  const unit = select('unitId', units);
  const supplier = input('supplier', 'text', { maxlength: 180 });
  supplier.required = false;
  const key = input('nfeKey', 'text', { maxlength: 60, autocapitalize: 'characters', spellcheck: 'false' });
  key.required = false;
  const file = node('input', undefined, { type: 'file', accept: '.xml,application/xml,text/xml' });
  const mode = select('stockSource', [{ id: 'manual', name: 'Manual' }, { id: 'xml', name: 'NF-e com XML' }]);
  const fiscal = node('div', undefined, { class: 'stock-fiscal', hidden: '' });
  const fiscalFeedback = node('p', undefined, { role: 'status' });
  fiscal.append(labeled('Chave da NF-e (opcional para conferir o XML)', key), labeled('Arquivo XML da NF-e', file),
    node('p', 'O XML preenche os produtos automaticamente. A consulta por chave na SEFAZ ainda não está conectada.'), fiscalFeedback);
  const lines = node('div', undefined, { class: 'stock-lines' });
  const add = node('button', 'Adicionar item', { class: 'secondary', type: 'button' });
  const save = node('button', 'Registrar entrada');
  const form = node('form', undefined, { class: 'stock-form', autocomplete: 'off' });
  const metadata = node('div', undefined, { class: 'grid stock-fields' });
  metadata.append(labeled('Unidade de recebimento', unit), labeled('Fornecedor', supplier), labeled('Origem dos itens', mode));
  form.append(metadata, fiscal, lines, add, save);
  section.append(form);
  const requestId = crypto.randomUUID();
  let importedKey = '';
  let fileRevision = 0;
  const normalizeKey = value => value.replace(/\s/g, '').toUpperCase();
  const addLine = (item = {}) => {
    const row = node('fieldset', undefined, { class: 'stock-line' });
    const code = input('code', 'text', { maxlength: 96, value: item.code ?? '' });
    const name = input('name', 'text', { maxlength: 180, value: item.name ?? '' });
    const measure = input('measure', 'text', { maxlength: 12, value: item.measure ?? 'UN' });
    const quantity = input('quantity', 'text', { inputmode: 'decimal', value: item.quantity ?? '' });
    const cost = input('unitCost', 'text', { inputmode: 'decimal', value: item.unitCost ?? '' });
    cost.required = false;
    const remove = node('button', 'Remover item', { class: 'secondary', type: 'button' });
    remove.addEventListener('click', () => {
      row.remove();
      if (!lines.childElementCount) addLine();
      add.focus();
    });
    row.append(labeled('Código', code), labeled('Produto', name), labeled('Medida', measure),
      labeled('Quantidade', quantity), labeled('Custo unitário (R$)', cost), remove);
    code.addEventListener('change', () => {
      const matches = stock.filter(product => product.unit_id === unit.value && product.code === code.value.trim().toUpperCase());
      if (matches.length === 1) {
        name.value = matches[0].name;
        measure.value = matches[0].measure;
      }
    });
    lines.append(row);
    return code;
  };
  add.addEventListener('click', () => {
    if (lines.childElementCount < 500) addLine().focus();
  });
  mode.addEventListener('change', () => {
    fileRevision++;
    importedKey = '';
    fiscal.hidden = mode.value !== 'xml';
    const xml = mode.value === 'xml';
    file.value = '';
    key.value = '';
    fiscalFeedback.textContent = '';
    lines.replaceChildren();
    save.disabled = xml;
    add.hidden = xml;
    if (!xml) addLine();
  });
  file.addEventListener('change', async () => {
    const current = ++fileRevision;
    importedKey = '';
    save.disabled = true;
    add.hidden = true;
    fiscalFeedback.textContent = '';
    lines.replaceChildren();
    const selected = file.files[0];
    if (!selected) return;
    try {
      if (selected.size > 8 * 1024 * 1024) throw new Error('Selecione um XML de até 8 MiB.');
      const source = await selected.text();
      if (current !== fileRevision) return;
      const parsed = parseNfe(source, normalizeKey(key.value));
      importedKey = parsed.key;
      key.value = parsed.key;
      supplier.value = parsed.supplier;
      for (const item of parsed.items) addLine(item);
      add.hidden = false;
      save.disabled = false;
      fiscalFeedback.textContent = parsed.items.length + ' itens importados. Confira códigos, unidades e quantidades.';
    } catch (error) {
      if (current === fileRevision) fiscalFeedback.textContent = error.message;
    }
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = Array.from(lines.children, row => Object.fromEntries(
      Array.from(row.querySelectorAll('input'), control => [control.name, control.value])));
    run(save, () => {
      if (mode.value === 'xml' && (!importedKey || importedKey !== normalizeKey(key.value))) {
        throw new Error('Confira a chave e importe novamente o XML da NF-e.');
      }
      return create('stock-receipts', { requestId, unitId: unit.value, supplier: supplier.value, nfeKey: importedKey, items: data });
    });
  });
  addLine();
  return section;
}

function stockReceiptsView(section, { 'stock-receipts': receipts, units, stock }) {
  editorDialog(section, 'Nova entrada').append(stockEntryForm(units, stock));
  const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short' });
  const unitNames = new Map(units.map(row => [row.id, row.name]));
  const search = input('receiptSearch', 'search');
  const controls = node('div', undefined, { class: 'list-controls' });
  controls.append(labeled('Buscar fornecedor, chave ou produto', search));
  const results = node('div');
  section.append(controls, results);
  const dialog = modal('receipt-detail', 'Itens da entrada');
  const detail = node('div');
  dialog.append(detail);
  section.append(dialog);
  const update = () => {
    const query = search.value.trim().toLocaleLowerCase('pt-BR');
    const visible = receipts.filter(row => [row.supplier, row.nfe_key, ...row.items.flatMap(item => [item.name, item.code])]
      .some(value => value?.toLocaleLowerCase('pt-BR').includes(query)));
    results.replaceChildren();
    table(results, ['Recebimento', 'Fornecedor', 'Unidade', 'Origem', 'Itens'], visible.map(row => {
      const inspect = node('button', 'Ver ' + row.items.length + (row.items.length === 1 ? ' item' : ' itens'), { class: 'secondary' });
      inspect.addEventListener('click', () => {
        detail.replaceChildren(node('p', [row.supplier, format.format(row.received_at), unitNames.get(row.unit_id)].filter(Boolean).join(' · ')));
        if (row.nfe_key) detail.append(node('p', row.nfe_key, { class: 'nfe-key' }));
        table(detail, ['Código', 'Produto', 'Quantidade', 'Custo unitário'], row.items.map(item => [
          item.code, item.name, stockQuantity(item.quantity_scaled) + ' ' + item.measure,
          item.unit_cost == null ? '—' : 'R$ ' + item.unit_cost.replace('.', ','),
        ]));
        dialog.showModal();
      });
      return [format.format(row.received_at), row.supplier || '—', unitNames.get(row.unit_id), row.nfe_key ? 'NF-e' : 'Manual', inspect];
    }));
  };
  search.addEventListener('input', update);
  update();
}

function currencyCents(value) {
  const parts = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(value.trim());
  if (!parts) throw new Error('Informe o valor em reais, com até duas casas decimais.');
  return Number(parts[1]) * 100 + Number((parts[2] ?? '').padEnd(2, '0'));
}

function teamPaymentsView(section, professionals, payments) {
  const history = panel('Pagamentos da equipe', section);
  const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short' });
  if (professionals.length) {
    const dialog = modal('team-payment-title', 'Registrar pagamento à equipe');
    const open = node('button', 'Registrar pagamento à equipe', { type: 'button' });
    open.addEventListener('click', () => {
      dialog.querySelector('.dialog-feedback').textContent = '';
      dialog.showModal();
    });
    const requestId = crypto.randomUUID();
    dialog.append(formFor([
      ['Profissional', select('professionalId', professionals)],
      ['Descrição do pagamento', input('description', 'text', { maxlength: 180 })],
      ['Valor (R$)', input('amount', 'text', { inputmode: 'decimal', maxlength: 10 })],
    ], 'Confirmar despesa', data => create('team-payments', {
      requestId, professionalId: data.get('professionalId'), description: data.get('description'),
      amountCents: currencyCents(data.get('amount')),
    })));
    history.append(open, dialog);
  }
  table(history, ['Data', 'Profissional', 'Descrição', 'Valor'], payments.map(row => [
    format.format(row.posted_at), row.professional, row.description, money.format(row.amount_cents / 100),
  ]));
}

function cashAppointmentList(section, items, format) {
  const panelSection = panel('Recebimentos de agendamentos', section);
  const filter = select('appointmentPayment', [
    { id: '', name: 'Todos' }, { id: 'pending', name: 'A receber' }, { id: 'paid', name: 'Pagos' },
  ]);
  const search = input('paymentSearch', 'search');
  const controls = node('div', undefined, { class: 'list-controls' });
  controls.append(labeled('Buscar cliente ou serviço', search), labeled('Situação do pagamento', filter));
  const results = node('div');
  panelSection.append(controls, results);
  const update = () => {
    const query = search.value.trim().toLocaleLowerCase('pt-BR');
    const rows = items.filter(row => (!filter.value || filter.value === (row.paid_at ? 'paid' : 'pending'))
      && [row.customer, row.service, row.professional].some(name => name.toLocaleLowerCase('pt-BR').includes(query)));
    results.replaceChildren();
    table(results, ['Agendamento', 'Cliente', 'Serviço', 'Valor', 'Pagamento', 'Ações'], rows.map(row => {
      const action = node('button', 'Pagamento realizado', { class: 'secondary', 'aria-label': 'Pagamento realizado · ' + row.customer });
      action.addEventListener('click', () => {
        if (!window.confirm('Confirmar recebimento de ' + money.format(row.price_cents / 100) + ' de ' + row.customer + '?')) return;
        run(action, async () => {
          const company = organization;
          await api(route('appointments', '/' + row.id + '/pay'), {});
          if (company !== organization) return;
          await render();
          message('Pagamento registrado no Caixa.');
        });
      });
      const state = node('span', row.paid_at ? 'Pago' : 'A receber', { class: 'status-pill ' + (row.paid_at ? 'completed' : 'pending') });
      return [format.format(row.start_at), row.customer, row.service + (row.status === 'cancelled' ? ' · Cancelado' : ''),
        money.format(row.price_cents / 100), state, row.paid_at ? '—' : action];
    }));
  };
  filter.addEventListener('change', update);
  search.addEventListener('input', update);
  update();
}

function cashView(section, items, appointments) {
  const editor = editorDialog(section, 'Novo lançamento');
  editor.append(formFor([
    ['Descrição', input('description', 'text', { maxlength: 180 })],
    ['Tipo', select('direction', [{ id: 'income', name: 'Receita' }, { id: 'expense', name: 'Despesa' }])],
    ['Valor (centavos)', input('amountCents', 'number', { min: 1, max: 100000000 })],
  ], 'Lançar', data => create('cash', { ...Object.fromEntries(data), amountCents: Number(data.get('amountCents')) })));
  const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short' });
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: organization.timezone, dateStyle: 'short' });
  cashAppointmentList(section, appointments, format);
  const ledger = panel('Movimentações do Caixa', section);
  const period = input('cashMonth', 'month');
  const direction = select('cashDirection', [
    { id: '', name: 'Todos' }, { id: 'income', name: 'Receitas' }, { id: 'expense', name: 'Despesas' },
  ]);
  const controls = node('div', undefined, { class: 'toolbar list-controls' });
  controls.append(labeled('Mês dos lançamentos', period), labeled('Filtrar lançamentos por tipo', direction));
  const results = node('div');
  ledger.append(controls, results);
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
  const forecast = ['Receita prevista para hoje', amount(dayAppointments.filter(row => open(row) && !row.paid_at)
    .reduce((sum, row) => sum + row.price_cents, 0)), 'Atendimentos em aberto a receber'];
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
  const list = node('ol', undefined, { class: 'setup-list' });
  for (const [label, destination, done] of steps) {
    const row = node('li');
    const button = node('button', label, { class: 'secondary' });
    button.addEventListener('click', () => openPage(destination));
    row.append(button, node('span', done ? 'Concluída' : 'Pendente', { class: 'status-pill ' + (done ? 'completed' : 'pending') }));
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
    'stock.received': 'Entrada de mercadorias registrada',
    'team.paid': 'Pagamento da equipe registrado', 'appointment.paid': 'Pagamento de agendamento registrado',
    'customers.updated': 'Cliente atualizado', 'services.updated': 'Serviço atualizado',
    'professionals.updated': 'Colaborador atualizado', 'units.updated': 'Unidade atualizada',
  };
  const search = input('auditSearch', 'search');
  const results = node('div');
  section.classList.add('audit-page');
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
  const editor = editorDialog(section, 'Novo chamado');
  editor.append(formFor([
    ['Assunto', input('subject', 'text', { maxlength: 180 })],
    ['Descrição do chamado', node('textarea', undefined, { name: 'description', required: '', maxlength: 3000 })],
  ], 'Abrir chamado', data => create('support', Object.fromEntries(data))));
  const search = input('ticketSearch', 'search');
  const list = node('div');
  const detail = node('div');
  const controls = node('div', undefined, { class: 'list-controls' });
  controls.append(labeled('Buscar por número ou assunto', search));
  section.append(controls, list, detail);
  const company = organization;
  let selection = 0;
  async function show(id) {
    const current = ++selection;
    const ticket = await api(route('support', '/' + id));
    if (organization !== company || !detail.isConnected || current !== selection) return;
    detail.replaceChildren();
    const card = panel(ticket.subject, detail);
    card.append(node('span', ticket.closed_at ? 'Encerrado' : 'Aberto', {
      class: 'status-pill ' + (ticket.closed_at ? 'completed' : 'confirmed'),
    }), node('p', ticket.description));
    const format = new Intl.DateTimeFormat('pt-BR', { timeZone: organization.timezone, dateStyle: 'short', timeStyle: 'short' });
    for (const reply of ticket.messages) {
      const item = node('div', undefined, { class: 'ticket-message' });
      item.append(node('small', format.format(reply.posted_at)), node('p', reply.message));
      card.append(item);
    }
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
        || (button.dataset.page === 'audit' && organization.role !== 'owner')
        || (['stock', 'stock-receipts'].includes(button.dataset.page) && !['owner', 'manager'].includes(organization.role)));
  }
  for (const group of get('navigation').children) group.hidden = !group.querySelector('button:not([hidden])');
  try {
    const collections = selected === 'dashboard' || selected === 'appointments'
      ? ['appointments', 'customers', 'services', 'professionals']
      : selected === 'professionals' ? [selected, 'units', 'services'] : selected === 'onboarding'
        ? ['units', 'services', 'professionals', 'appointments'] : [selected];
    if (selected === 'dashboard' && canManageCash()) collections.push('cash');
    if (selected === 'stock' || selected === 'stock-receipts') collections.push('units');
    if (selected === 'stock-receipts') collections.push('stock');
    if (selected === 'cash') collections.push('appointment-payments');
    if (selected === 'professionals' && ['owner', 'manager'].includes(organization.role)) collections.push('team-payments');
    const data = Object.fromEntries(await Promise.all(collections.map(async key => [key, await list(key)])));
    if (current !== revision) return;
    view.replaceChildren();
    const section = panel(pages[selected], view, 'h1');
    section.classList.toggle('dashboard', selected === 'dashboard');
    if (selected === 'dashboard') dashboardView(section, data);
    else if (selected === 'appointments') agenda(section, data.appointments, data.customers, data.services, data.professionals);
    else if (selected === 'cash') cashView(section, data.cash, data['appointment-payments']);
    else if (selected === 'stock') stockView(section, data);
    else if (selected === 'stock-receipts') stockReceiptsView(section, data);
    else if (selected === 'audit') auditView(section, data.audit);
    else if (selected === 'onboarding') onboardingView(section, data);
    else if (selected === 'support') supportView(section, data.support);
    else catalogView(section, selected, data[selected], data.units, data.services, data['team-payments']);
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
  ['Negócio', ['cash', 'stock', 'stock-receipts', 'audit']], ['Conta', ['onboarding', 'support']],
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
      agendaPeriod = 'week';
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
