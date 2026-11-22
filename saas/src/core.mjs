import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { transaction } from './database.mjs';

const scrypt = promisify(scryptCallback);
const hashToken = token => createHash('sha256').update(token).digest('hex');
const passwordOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const sessionLifetime = 8 * 60 * 60 * 1000;
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function requireThat(condition, message, status = 400) {
  if (!condition) throw new ApiError(status, message);
}
export function object(input, keys) {
  requireThat(input && typeof input === 'object' && !Array.isArray(input), 'Objeto JSON obrigatório.');
  requireThat(Object.keys(input).every(key => keys.includes(key)), 'Campo desconhecido.');
  return input;
}
function text(value, field, min = 1, max = 180) {
  requireThat(typeof value === 'string' && value.trim().length >= min && value.trim().length <= max, `${field} inválido.`);
  return value.trim();
}
function integer(value, field, min, max) {
  requireThat(Number.isSafeInteger(value) && value >= min && value <= max, `${field} inválido.`);
  return value;
}
function email(value) {
  const result = text(value, 'E-mail', 3, 254).toLowerCase();
  requireThat(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result), 'E-mail inválido.');
  return result;
}
function password(value) {
  requireThat(typeof value === 'string' && value.length >= 12 && value.length <= 128, 'Senha deve ter entre 12 e 128 caracteres.');
  return value;
}
async function derive(value, salt) {
  return Buffer.from(await scrypt(value, salt, 64, passwordOptions));
}
async function passwordHash(value) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await derive(value, salt)).toString('hex')}`;
}
// Mesmo custo de derivação quando não existe usuário.
const dummyHash = `${'0'.repeat(32)}:${'0'.repeat(128)}`;
async function verify(value, stored = dummyHash) {
  const [salt, expected] = stored.split(':');
  return timingSafeEqual(await derive(value, salt), Buffer.from(expected, 'hex'));
}

export const segments = Object.freeze([
  { id: 'barbershop', name: 'Barbearia', category: 'beauty', professional: 'Barbeiro', customer: 'Cliente' },
  { id: 'salon', name: 'Salão de beleza', category: 'beauty', professional: 'Profissional', customer: 'Cliente' },
  { id: 'wellness', name: 'Bem-estar e atividades físicas', category: 'wellness', professional: 'Instrutor', customer: 'Aluno' },
  { id: 'education', name: 'Educação e serviços profissionais', category: 'education', professional: 'Profissional', customer: 'Cliente' },
  { id: 'pet-services', name: 'Serviços para pets', category: 'services', professional: 'Profissional', customer: 'Tutor' },
  { id: 'general-services', name: 'Outros serviços agendados', category: 'services', professional: 'Profissional', customer: 'Cliente' },
  { id: 'dentistry', name: 'Odontologia (agenda administrativa)', category: 'health', professional: 'Dentista', customer: 'Paciente' },
  { id: 'healthcare', name: 'Saúde (agenda administrativa)', category: 'health', professional: 'Profissional', customer: 'Paciente' },
].map(segment => Object.freeze({ ...segment, modules: ['customers', 'services', 'professionals', 'scheduling'], clinicalRecords: false })));

const permissions = {
  read: ['owner', 'manager', 'receptionist'],
  catalog: ['owner', 'manager'],
  scheduling: ['owner', 'manager', 'receptionist'],
  audit: ['owner'],
  finance: ['owner', 'manager', 'finance'],
  support: ['owner', 'manager', 'receptionist', 'professional', 'finance'],
};
export class Core {
  constructor(db) { this.db = db; }
  audit(context, action, entityId, metadata = {}) {
    this.db.prepare('INSERT INTO audit_logs VALUES(?,?,?,?,?,?,?)').run(
      randomUUID(), context.organizationId, context.userId, action, entityId, Date.now(), JSON.stringify(metadata));
  }
  async register(input) {
    const data = object(input, ['email', 'password', 'organizationName', 'segment', 'timezone']);
    const address = email(data.email);
    const secret = password(data.password);
    const name = text(data.organizationName, 'Empresa');
    requireThat(segments.some(s => s.id === data.segment), 'Segmento inválido.');
    const timezone = data.timezone ?? 'America/Sao_Paulo';
    requireThat(typeof timezone === 'string' && timezone.length <= 80, 'Fuso horário inválido.');
    try { new Intl.DateTimeFormat('en', { timeZone: timezone }); } catch { throw new ApiError(400, 'Fuso horário inválido.'); }
    const stored = await passwordHash(secret);
    return transaction(this.db, () => {
      requireThat(!this.db.prepare('SELECT id FROM users WHERE email=?').get(address), 'Cadastro indisponível para estes dados.', 409);
      const userId = randomUUID(), organizationId = randomUUID(), unitId = randomUUID();
      this.db.prepare('INSERT INTO users(id,email,password_hash) VALUES(?,?,?)').run(userId, address, stored);
      this.db.prepare('INSERT INTO organizations(id,name,segment,timezone) VALUES(?,?,?,?)').run(organizationId, name, data.segment, timezone);
      this.db.prepare('INSERT INTO memberships(organization_id,user_id,role) VALUES(?,?,?)').run(organizationId, userId, 'owner');
      this.db.prepare('INSERT INTO units VALUES(?,?,?)').run(organizationId, unitId, 'Unidade principal');
      this.audit({ userId, organizationId }, 'organization.created', organizationId);
      return { userId, organizationId, unitId };
    });
  }
  async login(input) {
    const data = object(input, ['email', 'password']);
    const address = email(data.email), secret = password(data.password);
    const user = this.db.prepare('SELECT * FROM users WHERE email=?').get(address);
    const valid = await verify(secret, user?.password_hash);
    requireThat(valid && user?.active === 1, 'E-mail ou senha inválidos.', 401);
    const token = randomBytes(32).toString('base64url'), expiresAt = Date.now() + sessionLifetime;
    transaction(this.db, () => {
      this.db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(Date.now());
      this.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hashToken(token), user.id, expiresAt);
    });
    return { token, expiresAt };
  }
  authenticate(token) {
    requireThat(typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token), 'Autenticação necessária.', 401);
    const session = this.db.prepare(`SELECT s.user_id FROM sessions s JOIN users u ON u.id=s.user_id
      WHERE s.token_hash=? AND s.expires_at>? AND u.active=1`).get(hashToken(token), Date.now());
    requireThat(session, 'Sessão inválida ou expirada.', 401);
    return { userId: session.user_id, tokenHash: hashToken(token) };
  }
  logout(identity) { this.db.prepare('DELETE FROM sessions WHERE token_hash=?').run(identity.tokenHash); }
  organizations(identity) {
    return this.db.prepare(`SELECT o.id,o.name,o.segment,o.timezone,m.role FROM organizations o
      JOIN memberships m ON m.organization_id=o.id WHERE m.user_id=? AND m.active=1 AND o.active=1 ORDER BY o.name`).all(identity.userId);
  }
  context(identity, organizationId) {
    const membership = this.db.prepare(`SELECT m.role,o.timezone FROM memberships m JOIN organizations o ON o.id=m.organization_id
      WHERE m.user_id=? AND m.organization_id=? AND m.active=1 AND o.active=1`).get(identity.userId, organizationId);
    requireThat(membership, 'Empresa não encontrada.', 404);
    return { userId: identity.userId, organizationId, role: membership.role, timezone: membership.timezone };
  }
  permit(context, permission) { requireThat(permissions[permission]?.includes(context.role), 'Permissão insuficiente.', 403); }
  must(context, table, id) {
    // table sempre vem de constantes internas, nunca de entrada HTTP.
    const row = this.db.prepare(`SELECT * FROM ${table} WHERE organization_id=? AND id=?`).get(context.organizationId, text(id, 'Identificador', 1, 80));
    requireThat(row, 'Registro não encontrado.', 404);
    return row;
  }
  list(context, collection, offset = 0) {
    this.permit(context, collection === 'audit_logs' ? 'audit' : collection === 'cash_entries' ? 'finance' : 'read');
    requireThat(['units', 'customers', 'services', 'professionals', 'appointments', 'audit_logs', 'cash_entries'].includes(collection), 'Coleção inválida.', 404);
    integer(offset, 'Deslocamento', 0, 10000000);
    if (collection === 'appointments') {
      return this.db.prepare(`SELECT a.*, c.posted_at AS completed_at FROM appointments a LEFT JOIN cash_entries c
        ON c.organization_id=a.organization_id AND c.appointment_id=a.id
        WHERE a.organization_id=? ORDER BY a.start_at,a.id LIMIT 100 OFFSET ?`).all(context.organizationId, offset);
    }
    const order = collection === 'audit_logs' ? 'created_at,id' : collection === 'cash_entries' ? 'posted_at DESC,id' : 'id';
    return this.db.prepare(`SELECT * FROM ${collection} WHERE organization_id=? ORDER BY ${order} LIMIT 100 OFFSET ?`).all(context.organizationId, offset);
  }
  create(context, collection, input) {
    this.permit(context, collection === 'customers' ? 'scheduling' : 'catalog');
    const id = randomUUID(), org = context.organizationId;
    return transaction(this.db, () => {
      if (collection === 'units') {
        const data = object(input, ['name']);
        this.db.prepare('INSERT INTO units VALUES(?,?,?)').run(org, id, text(data.name, 'Nome'));
      } else if (collection === 'customers') {
        const data = object(input, ['name', 'phone']);
        const phone = data.phone === undefined || data.phone === '' ? '' : text(data.phone, 'Telefone', 10, 16);
        requireThat(phone === '' || /^\+?[1-9]\d{9,14}$/.test(phone), 'Telefone inválido.');
        this.db.prepare('INSERT INTO customers VALUES(?,?,?,?)').run(org, id, text(data.name, 'Nome'), phone);
      } else if (collection === 'services') {
        const data = object(input, ['name', 'durationMinutes', 'preparationMinutes', 'cleanupMinutes', 'priceCents']);
        this.db.prepare('INSERT INTO services VALUES(?,?,?,?,?,?,?)').run(org, id, text(data.name, 'Nome'),
          integer(data.durationMinutes, 'Duração', 5, 480), integer(data.preparationMinutes ?? 0, 'Preparação', 0, 120),
          integer(data.cleanupMinutes ?? 0, 'Limpeza', 0, 120), integer(data.priceCents, 'Preço em centavos', 0, 100000000));
      } else if (collection === 'professionals') {
        const data = object(input, ['name', 'unitId', 'serviceIds', 'hours']);
        this.must(context, 'units', data.unitId);
        requireThat(Array.isArray(data.serviceIds) && data.serviceIds.length > 0 && data.serviceIds.length <= 100 && new Set(data.serviceIds).size === data.serviceIds.length, 'Serviços inválidos.');
        for (const serviceId of data.serviceIds) this.must(context, 'services', serviceId);
        const hours = validateHours(data.hours);
        this.db.prepare('INSERT INTO professionals VALUES(?,?,?,?,?)').run(org, id, data.unitId, text(data.name, 'Nome'), JSON.stringify(hours));
        for (const serviceId of data.serviceIds) this.db.prepare('INSERT INTO professional_services VALUES(?,?,?)').run(org, id, serviceId);
      } else { throw new ApiError(404, 'Coleção inválida.'); }
      this.audit(context, `${collection}.created`, id);
      return this.must(context, collection, id);
    });
  }
  schedule(context, input, previousId) {
    this.permit(context, 'scheduling');
    const data = object(input, previousId ? ['startAt', 'version'] : ['unitId', 'customerId', 'professionalId', 'serviceId', 'startAt']);
    return transaction(this.db, () => {
      const previous = previousId ? this.must(context, 'appointments', previousId) : undefined;
      if (previous) {
        this.requireOpen(context, previous.id);
        integer(data.version, 'Versão', 1, Number.MAX_SAFE_INTEGER);
        requireThat(previous.version === data.version && previous.status === 'confirmed', 'Agendamento alterado ou cancelado; atualize a agenda.', 409);
      }
      const unitId = previous?.unit_id ?? data.unitId, customerId = previous?.customer_id ?? data.customerId;
      const professionalId = previous?.professional_id ?? data.professionalId, serviceId = previous?.service_id ?? data.serviceId;
      this.must(context, 'units', unitId); this.must(context, 'customers', customerId);
      const professional = this.must(context, 'professionals', professionalId), service = this.must(context, 'services', serviceId);
      requireThat(professional.unit_id === unitId, 'Profissional não atua nesta unidade.');
      requireThat(this.db.prepare('SELECT 1 FROM professional_services WHERE organization_id=? AND professional_id=? AND service_id=?').get(context.organizationId, professionalId, serviceId), 'Profissional não habilitado para o serviço.');
      const start = timestamp(data.startAt);
      requireThat(start > Date.now() && start < Date.now() + 366 * 86400000, 'Agende no futuro, em até 366 dias.');
      const end = start + service.duration_minutes * 60000;
      const occupiedStart = start - service.preparation_minutes * 60000, occupiedEnd = end + service.cleanup_minutes * 60000;
      requireThat(inWorkingHours(professional.hours, occupiedStart, occupiedEnd, context.timezone), 'Horário fora da jornada do profissional.');
      const id = previous?.id ?? randomUUID();
      if (previous) {
        this.db.prepare(`UPDATE appointments SET start_at=?,end_at=?,occupied_start=?,occupied_end=?,version=version+1
          WHERE organization_id=? AND id=?`).run(start, end, occupiedStart, occupiedEnd, context.organizationId, id);
      } else {
        this.db.prepare(`INSERT INTO appointments(organization_id,id,unit_id,customer_id,professional_id,service_id,start_at,end_at,
          occupied_start,occupied_end,price_cents,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,'confirmed')`).run(
          context.organizationId, id, unitId, customerId, professionalId, serviceId, start, end, occupiedStart, occupiedEnd, service.price_cents);
      }
      this.audit(context, previous ? 'appointment.rescheduled' : 'appointment.created', id,
        { startAt: start, previousStartAt: previous?.start_at ?? null });
      return this.must(context, 'appointments', id);
    });
  }
  cancel(context, id, input) {
    this.permit(context, 'scheduling');
    const data = object(input, ['version']);
    integer(data.version, 'Versão', 1, Number.MAX_SAFE_INTEGER);
    return transaction(this.db, () => {
      const old = this.must(context, 'appointments', id);
      this.requireOpen(context, id);
      requireThat(old.version === data.version && old.status === 'confirmed', 'Agendamento alterado ou cancelado; atualize a agenda.', 409);
      this.db.prepare("UPDATE appointments SET status='cancelled',version=version+1 WHERE organization_id=? AND id=?").run(context.organizationId, id);
      this.audit(context, 'appointment.cancelled', id);
      return this.must(context, 'appointments', id);
    });
  }
  requireOpen(context, appointmentId) {
    const entry = this.db.prepare('SELECT 1 FROM cash_entries WHERE organization_id=? AND appointment_id=?')
      .get(context.organizationId, appointmentId);
    requireThat(!entry, 'Atendimento já concluído.', 409);
  }
  support(context, method, id, operation, input, offset = 0) {
    this.permit(context, 'support');
    const org = context.organizationId;
    if (method === 'GET' && !id) {
      integer(offset, 'Deslocamento', 0, 10000000);
      return { items: this.db.prepare(`SELECT * FROM support_tickets WHERE organization_id=?
        ORDER BY created_at DESC, id LIMIT 100 OFFSET ?`).all(org, offset), limit: 100, offset };
    }
    if (method === 'GET' && id && !operation) {
      const ticket = this.must(context, 'support_tickets', id);
      const messages = this.db.prepare(`SELECT id,message,posted_at FROM support_messages
        WHERE organization_id=? AND ticket_id=? ORDER BY posted_at,id`).all(org, id);
      return { ...ticket, messages };
    }
    requireThat(method === 'POST', 'Rota não encontrada.', 404);
    return transaction(this.db, () => {
      if (!id) {
        const data = object(input, ['subject', 'description']);
        const ticketId = randomUUID();
        this.db.prepare('INSERT INTO support_tickets VALUES(?,?,?,?,?,NULL,?)').run(
          org, ticketId, text(data.subject, 'Assunto'), text(data.description, 'Descrição', 1, 3000), Date.now(), context.userId);
        this.audit(context, 'support.opened', ticketId);
        return this.must(context, 'support_tickets', ticketId);
      }
      const ticket = this.must(context, 'support_tickets', id);
      requireThat(ticket.closed_at === null, 'Chamado já encerrado.', 409);
      if (operation === 'reply') {
        const data = object(input, ['message']);
        const messageId = randomUUID();
        this.db.prepare('INSERT INTO support_messages VALUES(?,?,?,?,?,?)').run(
          org, id, messageId, text(data.message, 'Mensagem', 1, 3000), Date.now(), context.userId);
        this.audit(context, 'support.replied', id);
        return { id: messageId };
      }
      requireThat(operation === 'close', 'Rota não encontrada.', 404);
      requireThat(ticket.author_id === context.userId || ['owner', 'manager'].includes(context.role), 'Permissão insuficiente.', 403);
      object(input, []);
      this.db.prepare('UPDATE support_tickets SET closed_at=? WHERE organization_id=? AND id=?').run(Date.now(), org, id);
      this.audit(context, 'support.closed', id);
      return this.must(context, 'support_tickets', id);
    });
  }
  postCash(context, input) {
    this.permit(context, 'finance');
    const data = object(input, ['description', 'direction', 'amountCents']);
    requireThat(['income', 'expense'].includes(data.direction), 'Tipo de lançamento inválido.');
    const description = text(data.description, 'Descrição');
    const amount = integer(data.amountCents, 'Valor em centavos', 1, 100000000);
    return transaction(this.db, () => this.insertCash(context, description, data.direction, amount, null));
  }
  insertCash(context, description, direction, amount, appointmentId) {
    const id = randomUUID();
    this.db.prepare('INSERT INTO cash_entries VALUES(?,?,?,?,?,?,?)')
      .run(context.organizationId, id, appointmentId, description, direction, amount, Date.now());
    this.audit(context, 'cash.posted', id, { appointmentId });
    return this.must(context, 'cash_entries', id);
  }
  complete(context, id, input) {
    this.permit(context, 'finance');
    const data = object(input, ['version']);
    integer(data.version, 'Versão', 1, Number.MAX_SAFE_INTEGER);
    return transaction(this.db, () => {
      const row = this.must(context, 'appointments', id);
      this.requireOpen(context, id);
      requireThat(row.version === data.version && row.status === 'confirmed', 'Agendamento alterado ou cancelado; atualize a agenda.', 409);
      requireThat(row.end_at <= Date.now(), 'Aguarde o fim do horário agendado para concluir.', 409);
      const service = this.must(context, 'services', row.service_id);
      const entry = this.insertCash(context, service.name, 'income', row.price_cents, id);
      this.db.prepare('UPDATE appointments SET version=version+1 WHERE organization_id=? AND id=?').run(context.organizationId, id);
      this.audit(context, 'appointment.completed', id, { cashEntryId: entry.id });
      return entry;
    });
  }
}

function minute(value) {
  requireThat(typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value), 'Horário deve usar HH:mm.');
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}
function validateHours(value) {
  requireThat(Array.isArray(value) && value.length > 0 && value.length <= 28, 'Jornada obrigatória (até 28 intervalos).');
  const result = value.map(item => {
    object(item, ['weekday', 'start', 'end']);
    const weekday = integer(item.weekday, 'Dia da semana', 0, 6), start = minute(item.start), end = minute(item.end);
    requireThat(start < end, 'Intervalo da jornada inválido.');
    return { weekday, start, end };
  });
  for (let i = 0; i < result.length; i++) for (let j = i + 1; j < result.length; j++) {
    const a = result[i], b = result[j];
    requireThat(a.weekday !== b.weekday || a.end <= b.start || b.end <= a.start, 'Intervalos da jornada sobrepostos.');
  }
  return result;
}
function timestamp(value) {
  requireThat(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00(?:\.000)?Z$/.test(value), 'Use data UTC ISO com precisão de minuto.');
  const result = Date.parse(value);
  requireThat(Number.isFinite(result) && new Date(result).toISOString() === value.replace(/:00Z$/, ':00.000Z'), 'Data inválida.');
  return result;
}
function localParts(value, timezone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
    weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(value).map(part => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday), minute: Number(parts.hour) * 60 + Number(parts.minute) };
}
function inWorkingHours(hours, start, end, timezone) {
  const a = localParts(start, timezone), b = localParts(end, timezone);
  return a.date === b.date && JSON.parse(hours).some(h => h.weekday === a.weekday && h.start <= a.minute && h.end >= b.minute);
}
