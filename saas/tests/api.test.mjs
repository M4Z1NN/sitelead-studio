import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { request } from 'node:http';
import { createSaasServer } from '../src/server.mjs';
import { openDatabase } from '../src/database.mjs';

const secret = 'senha-de-teste-123456';
async function fixture(t, options = {}) {
  const instance = createSaasServer(options);
  instance.server.listen(0, '127.0.0.1');
  await once(instance.server, 'listening');
  const base = `http://127.0.0.1:${instance.server.address().port}`;
  t.after(async () => {
    if (!instance.server.listening) return;
    instance.server.closeIdleConnections();
    await new Promise(resolve => instance.server.close(resolve));
  });
  async function call(path, { method = 'GET', token, data, headers = {} } = {}) {
    const response = await fetch(base + path, { method, headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers,
    }, ...(data !== undefined ? { body: typeof data === 'string' ? data : JSON.stringify(data) } : {}) });
    return { status: response.status, data: await response.json(), headers: response.headers };
  }
  async function account(name = 'a') {
    const registration = await call('/api/auth/register', { method: 'POST', data: {
      email: `${name}@example.test`, password: secret, organizationName: `Empresa ${name}`, segment: 'barbershop', timezone: 'America/Sao_Paulo',
    } });
    assert.equal(registration.status, 201, JSON.stringify(registration.data));
    const login = await call('/api/auth/login', { method: 'POST', data: { email: `${name}@example.test`, password: secret } });
    assert.equal(login.status, 200);
    const result = { ...registration.data, token: login.data.token };
    result.path = `/api/organizations/${result.organizationId}`;
    result.call = (path, options = {}) => call(result.path + path, { token: result.token, ...options });
    return result;
  }
  return { ...instance, base, call, account };
}
async function catalog(account, overrides = {}) {
  const customer = await account.call('/customers', { method: 'POST', data: { name: 'Cliente de teste', phone: '+5511999999999' } });
  const service = await account.call('/services', { method: 'POST', data: { name: 'Corte', durationMinutes: 30, preparationMinutes: 10, cleanupMinutes: 10, priceCents: 5000, ...overrides } });
  assert.equal(customer.status, 201); assert.equal(service.status, 201);
  const hours = Array.from({ length: 7 }, (_, weekday) => ({ weekday, start: '08:00', end: '18:00' }));
  const professional = await account.call('/professionals', { method: 'POST', data: {
    name: 'Profissional de teste', unitId: account.unitId, serviceIds: [service.data.id], hours,
  } });
  assert.equal(professional.status, 201);
  return { unitId: account.unitId, customerId: customer.data.id, professionalId: professional.data.id, serviceId: service.data.id };
}
function futureAt(hour = 12, minute = 0) {
  const date = new Date(Date.now() + 7 * 86400000);
  date.setUTCHours(hour + 3, minute, 0, 0); // America/Sao_Paulo = UTC-3 no período do teste.
  return date.toISOString();
}

test('chamados têm conversa, encerramento e isolamento por empresa', async t => {
  const f = await fixture(t), a = await f.account('suporte-a'), b = await f.account('suporte-b');
  const ticket = await a.call('/support', { method: 'POST', data: { subject: 'Agenda', description: 'Dúvida de teste' } });
  assert.equal(ticket.status, 201);
  const path = '/support/' + ticket.data.id;
  const reply = () => a.call(path + '/reply', { method: 'POST', data: { message: 'Resposta de teste' } });
  assert.equal((await reply()).status, 201);
  assert.equal((await a.call(path)).data.messages[0].message, 'Resposta de teste');
  assert.equal((await b.call(path)).status, 404);
  assert.equal((await b.call('/support')).data.items.length, 0);
  assert.equal((await a.call(path + '/close', { method: 'POST', data: {} })).status, 200);
  assert.equal((await reply()).status, 409);
  assert.ok((await a.call(path)).data.closed_at > 0);
});

test('conclusão gera uma única receita auditada e mantém o caixa isolado', async t => {
  const f = await fixture(t), a = await f.account('caixa-a'), b = await f.account('caixa-b');
  const data = await catalog(a);
  const booking = await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt() } });
  assert.equal(booking.status, 201);
  const path = '/appointments/' + booking.data.id;
  const complete = () => a.call(path + '/complete', { method: 'POST', data: { version: 1 } });
  assert.equal((await complete()).status, 409);
  const delta = 14 * 86400000;
  f.db.prepare(`UPDATE appointments SET start_at=start_at-?, end_at=end_at-?,
    occupied_start=occupied_start-?, occupied_end=occupied_end-? WHERE id=?`).run(delta, delta, delta, delta, booking.data.id);
  const results = await Promise.all([complete(), complete()]);
  assert.deepEqual(results.map(row => row.status).sort(), [200, 409]);
  assert.equal((await a.call(path + '/cancel', { method: 'POST', data: { version: 2 } })).status, 409);
  assert.equal((await a.call('/appointments')).data.items[0].version, 2);
  assert.ok((await a.call('/appointments')).data.items[0].completed_at > 0);
  const cash = (await a.call('/cash')).data.items;
  assert.equal(cash.length, 1);
  assert.equal(cash[0].amount_cents, 5000);
  assert.equal(cash[0].appointment_id, booking.data.id);
  assert.equal((await b.call('/cash')).data.items.length, 0);
  assert.equal((await f.call(a.path + '/cash', { token: b.token })).status, 404);
  assert.equal((await a.call('/audit')).data.items.filter(row => row.action === 'appointment.completed').length, 1);
  assert.equal((await a.call('/cash', { method: 'POST', data: { description: 'Insumos', direction: 'expense', amountCents: 800 } })).status, 201);
  f.db.prepare("UPDATE memberships SET role='receptionist' WHERE user_id=?").run(a.userId);
  assert.equal((await a.call('/cash')).status, 403);
});

test('cadastro é atômico; senha e token ficam derivados; login, expiração e logout reais', async t => {
  const f = await fixture(t), a = await f.account();
  const user = f.db.prepare('SELECT * FROM users').get();
  assert.notEqual(user.password_hash, secret); assert.ok(!user.password_hash.includes(secret));
  const session = f.db.prepare('SELECT * FROM sessions').get();
  assert.notEqual(session.token_hash, a.token);
  const organizations = await f.call('/api/organizations', { token: a.token });
  assert.equal(organizations.data[0].id, a.organizationId);
  const duplicate = await f.call('/api/auth/register', { method: 'POST', data: {
    email: 'A@example.test', password: secret, organizationName: 'Duplicada', segment: 'salon',
  } });
  assert.equal(duplicate.status, 409);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM organizations').get().n, 1);
  for (const email of ['a@example.test', 'absent@example.test']) {
    const bad = await f.call('/api/auth/login', { method: 'POST', data: { email, password: 'senha-incorreta-123' } });
    assert.equal(bad.status, 401); assert.equal(bad.data.error, 'E-mail ou senha inválidos.');
  }
  assert.equal((await f.call('/api/auth/logout', { method: 'POST', token: a.token })).status, 200);
  assert.equal((await f.call('/api/organizations', { token: a.token })).status, 401);
  const login = await f.call('/api/auth/login', { method: 'POST', data: { email: 'a@example.test', password: secret } });
  f.db.prepare('UPDATE sessions SET expires_at=0').run();
  assert.equal((await f.call('/api/organizations', { token: login.data.token })).status, 401);
});

test('empresa A não lista nem referencia dados da B; FKs compostas protegem escrita direta', async t => {
  const f = await fixture(t), a = await f.account('a'), b = await f.account('b');
  const dataA = await catalog(a), dataB = await catalog(b);
  assert.equal((await b.call('/customers')).data.items.length, 1);
  assert.equal((await f.call(a.path + '/customers', { token: b.token })).status, 404);
  assert.equal((await f.call(a.path + '/audit', { token: b.token })).status, 404);
  const blocked = await a.call('/appointments', { method: 'POST', data: { ...dataA, customerId: dataB.customerId, startAt: futureAt() } });
  assert.equal(blocked.status, 404);
  assert.throws(() => f.db.prepare(`INSERT INTO appointments(organization_id,id,unit_id,customer_id,professional_id,service_id,
    start_at,end_at,occupied_start,occupied_end,price_cents,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,'confirmed')`).run(
    a.organizationId, 'forged', a.unitId, dataB.customerId, dataA.professionalId, dataA.serviceId, 100, 200, 100, 200, 5000), /FOREIGN KEY/);
  assert.equal((await a.call('/appointments')).data.items.length, 0);
});

test('papéis são aplicados no backend e revogação de vínculo/conta é imediata', async t => {
  const f = await fixture(t), a = await f.account();
  const data = await catalog(a);
  f.db.prepare("UPDATE memberships SET role='receptionist'").run();
  assert.equal((await a.call('/customers', { method: 'POST', data: { name: 'Outro cliente' } })).status, 201);
  assert.equal((await a.call('/services', { method: 'POST', data: {} })).status, 403);
  assert.equal((await a.call('/audit')).status, 403);
  assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt() } })).status, 201);
  for (const role of ['professional', 'finance']) {
    f.db.prepare('UPDATE memberships SET role=?').run(role);
    assert.equal((await a.call('/customers')).status, 403);
    assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt() } })).status, 403);
  }
  f.db.prepare("UPDATE memberships SET role='owner',active=0").run();
  assert.equal((await a.call('/customers')).status, 404);
  f.db.prepare('UPDATE memberships SET active=1').run();
  f.db.prepare('UPDATE organizations SET active=0').run();
  assert.equal((await a.call('/customers')).status, 404);
  f.db.prepare('UPDATE users SET active=0').run();
  assert.equal((await f.call('/api/organizations', { token: a.token })).status, 401);
});

test('reservas concorrentes retornam uma confirmação; preparação/limpeza impedem sobreposição', async t => {
  const f = await fixture(t), a = await f.account(), data = await catalog(a);
  const before = f.db.prepare('SELECT count(*) AS n FROM audit_logs').get().n;
  const results = await Promise.all(Array.from({ length: 8 }, () => a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt() } })));
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409, 409, 409, 409, 409, 409, 409]);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM audit_logs').get().n, before + 1);
  const overlap = await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt(12, 40) } });
  assert.equal(overlap.status, 409); // ocupado até 12:40; preparação do novo inicia às 12:30.
  const adjacent = await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt(12, 50) } });
  assert.equal(adjacent.status, 201); // intervalos semiabertos; próximo começa a ocupar às 12:40.
  assert.equal(adjacent.data.price_cents, 5000);
  assert.equal((await a.call('/appointments')).data.items.length, 2);
});

test('jornada em fuso local, intervalos, unidade e serviço habilitado são obrigatórios', async t => {
  const f = await fixture(t), a = await f.account(), data = await catalog(a);
  assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt(8) } })).status, 400);
  assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt(17, 30) } })).status, 400);
  const extraService = await a.call('/services', { method: 'POST', data: { name: 'Barba', durationMinutes: 20, priceCents: 3000 } });
  assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, serviceId: extraService.data.id, startAt: futureAt() } })).status, 400);
  const unit = await a.call('/units', { method: 'POST', data: { name: 'Filial' } });
  assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, unitId: unit.data.id, startAt: futureAt() } })).status, 400);
  const weekday = new Date(futureAt()).getUTCDay();
  f.db.prepare('UPDATE professionals SET hours=?').run(JSON.stringify([{ weekday, start: 480, end: 720 }, { weekday, start: 780, end: 1080 }]));
  assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt() } })).status, 400);
  assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt(13, 10) } })).status, 201);
});

test('reagendamento tem controle de versão, rollback em conflito e histórico; cancelar libera o horário', async t => {
  const f = await fixture(t), a = await f.account(), data = await catalog(a);
  const first = await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt() } });
  const second = await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt(14) } });
  const id = first.data.id;
  assert.equal((await a.call(`/appointments/${id}/reschedule`, { method: 'POST', data: { startAt: futureAt(14), version: 1 } })).status, 409);
  assert.equal(f.db.prepare('SELECT version FROM appointments WHERE id=?').get(id).version, 1);
  const moved = await a.call(`/appointments/${id}/reschedule`, { method: 'POST', data: { startAt: futureAt(15), version: 1 } });
  assert.equal(moved.status, 200); assert.equal(moved.data.version, 2);
  assert.equal((await a.call(`/appointments/${id}/cancel`, { method: 'POST', data: { version: 1 } })).status, 409);
  const cancelled = await a.call(`/appointments/${id}/cancel`, { method: 'POST', data: { version: 2 } });
  assert.equal(cancelled.data.status, 'cancelled'); assert.equal(cancelled.data.version, 3);
  assert.equal((await a.call(`/appointments/${id}/reschedule`, { method: 'POST', data: { startAt: futureAt(16), version: 3 } })).status, 409);
  assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, startAt: futureAt(15) } })).status, 201);
  const audit = (await a.call('/audit')).data.items.filter(row => row.entity_id === id);
  assert.equal(audit.length, 3);
  assert.ok(audit.every(row => row.actor_id === a.userId));
  assert.ok(!JSON.stringify(audit).includes(secret));
  assert.equal(second.status, 201);
});

test('validação rejeita payloads desconhecidos, valores monetários fracionários e datas inválidas', async t => {
  const f = await fixture(t), a = await f.account(), data = await catalog(a);
  for (const input of [[], null, { name: 'X', organizationId: 'forged' }, { name: 'X', notes: 'prontuário' }]) {
    assert.equal((await a.call('/customers', { method: 'POST', data: input })).status, 400);
  }
  for (const priceCents of [-1, 0.1, '5000']) {
    assert.equal((await a.call('/services', { method: 'POST', data: { name: 'Inválido', durationMinutes: 30, priceCents } })).status, 400);
  }
  for (const startAt of ['2027-02-30T15:00:00Z', 'not-a-date', '2020-01-01T15:00:00Z', futureAt().replace('Z', '-03:00')]) {
    assert.equal((await a.call('/appointments', { method: 'POST', data: { ...data, startAt } })).status, 400);
  }
  assert.equal((await a.call('/customers?offset=-1')).status, 400);
  assert.equal((await a.call('/customers?offset=10000001')).status, 400);
  assert.equal((await a.call('/customers?tenant=other')).status, 400);
  assert.equal((await a.call('/customers?offset=100')).data.items.length, 0);
  assert.equal((await a.call('/customers', { method: 'POST', data: { name: "Robert'); DROP TABLE users;--" } })).status, 201);
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM users').get().n, 1);
});

test('HTTP recusa host/origem externos, JSON malformado, conteúdo incorreto e payload excessivo', async t => {
  const f = await fixture(t);
  assert.equal((await f.call('/health')).status, 200);
  const rejectedHost = await new Promise((resolve, reject) => {
    const req = request(f.base + '/health', { headers: { Host: 'attacker.example' } }, res => {
      res.resume(); res.on('end', () => resolve(res.statusCode));
    });
    req.on('error', reject); req.end();
  });
  assert.equal(rejectedHost, 403);
  assert.equal((await f.call('/health', { headers: { Origin: 'https://attacker.example' } })).status, 403);
  assert.equal((await f.call('/api/organizations')).status, 401);
  assert.equal((await f.call('/api/auth/register', { method: 'POST', data: '{' })).status, 400);
  assert.equal((await f.call('/api/auth/register', { method: 'POST', data: '{}', headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await f.call('/api/auth/register', { method: 'POST', data: { padding: 'x'.repeat(17000) } })).status, 413);
  assert.equal((await f.call('/health')).headers.get('cache-control'), 'no-store');
  const available = (await f.call('/api/segments')).data;
  assert.ok(available.length > 1);
  assert.ok(available.every(s => s.clinicalRecords === false && !s.modules.includes('dentistry')));
});

test('limites de requisições e autenticação retornam 429', async t => {
  const f = await fixture(t, { authLimit: 1 });
  assert.equal((await f.call('/api/auth/login', { method: 'POST', data: {} })).status, 400);
  const limited = await f.call('/api/auth/login', { method: 'POST', data: {} });
  assert.equal(limited.status, 429); assert.equal(limited.headers.get('retry-after'), '900');
  const g = await fixture(t, { rateLimit: 1 });
  assert.equal((await g.call('/health')).status, 200);
  assert.equal((await g.call('/health')).status, 429);
});

test('banco persiste, migração é idempotente e versão futura é recusada', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'saas-persist-')), file = join(dir, 'test.sqlite');
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  let db = openDatabase(file);
  db.prepare("INSERT INTO users(id,email,password_hash) VALUES('u','test@example.test','not-a-password')").run();
  db.close(); db = openDatabase(file);
  assert.equal(db.prepare('SELECT count(*) AS n FROM users').get().n, 1);
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  db.exec('PRAGMA user_version=999'); db.close();
  assert.throws(() => openDatabase(file), /Versão de banco/);
});

test('conexões independentes concorrentes respeitam garantia de conflito no banco', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'saas-race-')), file = join(dir, 'test.sqlite');
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  // Este after foi registrado primeiro; feche explicitamente o servidor antes de limpar o diretório.
  const f = await fixture(t, { file }), a = await f.account(), data = await catalog(a);
  const org = a.organizationId;
  const workerFile = new URL('./race-worker.mjs', import.meta.url);
  const shared = new SharedArrayBuffer(4);
  const workers = [0, 1].map(i => new Worker(workerFile, { workerData: { file, org, ...data, id: `race-${i}`, shared } }));
  const ready = await Promise.all(workers.map(worker => once(worker, 'message')));
  assert.ok(ready.every(([message]) => message === 'ready'));
  const done = workers.map(worker => once(worker, 'message'));
  Atomics.store(new Int32Array(shared), 0, 1); Atomics.notify(new Int32Array(shared), 0, 2);
  const results = (await Promise.all(done)).map(([message]) => message).sort();
  assert.deepEqual(results, ['appointment_conflict', 'created']);
  await Promise.all(workers.map(worker => worker.terminate()));
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM appointments').get().n, 1);
  // Libera handles Windows antes do primeiro hook de limpeza.
  f.server.closeIdleConnections(); await new Promise(resolve => f.server.close(resolve));
});
