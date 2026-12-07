import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { openDatabase } from './database.mjs';
import { Core, ApiError, requireThat, segments } from './core.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/stylo', ['stylo.html', 'text/html']],
  ['/stylo.css', ['stylo.css', 'text/css']],
  ['/stylo-hero.jpg', ['stylo-hero.jpg', 'image/jpeg']],
  ['/sitelead.js', ['sitelead.js', 'text/javascript']],
  ['/sitelead.css', ['sitelead.css', 'text/css']],
]);

// Serviço de desenvolvimento local com interface de mesma origem.
export function createSaasServer({ file = ':memory:', rateLimit = 300, authLimit = 20 } = {}) {
  const db = openDatabase(file), core = new Core(db), buckets = new Map();
  let authInFlight = 0;
  function throttle(key, limit) {
    const now = Date.now();
    for (const [id, bucket] of buckets) if (bucket.reset <= now) buckets.delete(id);
    let bucket = buckets.get(key);
    if (!bucket) {
      requireThat(buckets.size < 10000, 'Serviço ocupado.', 429);
      bucket = { count: 0, reset: now + 15 * 60000 }; buckets.set(key, bucket);
    }
    requireThat(++bucket.count <= limit, 'Limite de requisições atingido. Tente mais tarde.', 429);
  }
  const server = createServer({ requestTimeout: 10000, headersTimeout: 5000, maxHeaderSize: 8192 }, async (req, res) => {
    const reply = (status, value) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
        ...(status === 429 ? { 'Retry-After': '900' } : {}) });
      res.end(JSON.stringify(value));
    };
    try {
      requireThat(/^127\.0\.0\.1:\d+$/.test(req.headers.host ?? ''), 'Host não autorizado.', 403);
      const origin = `http://${req.headers.host}`;
      requireThat(!req.headers.origin || req.headers.origin === origin, 'Origem não autorizada.', 403);
      requireThat([undefined, 'same-origin', 'none'].includes(req.headers['sec-fetch-site']), 'Origem não autorizada.', 403);
      throttle(req.socket.remoteAddress, rateLimit);
      const url = new URL(req.url, 'http://127.0.0.1');
      requireThat([...url.searchParams.keys()].every(key => key === 'offset'), 'Filtro desconhecido.');
      const method = req.method, path = url.pathname;
      if (method === 'GET' && assets.has(path)) {
        const [file, type] = assets.get(path);
        const content = readFileSync(new URL(`../web/${file}`, import.meta.url));
        res.writeHead(200, {
          'Content-Type': type.startsWith('text/') ? `${type}; charset=utf-8` : type,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
        });
        return res.end(content);
      }
      if (method === 'GET' && path === '/health') return reply(200, { status: 'ok', mode: 'local-development' });
      if (method === 'GET' && path === '/api/segments') return reply(200, segments);
      if (method === 'POST' && ['/api/auth/register', '/api/auth/login'].includes(path)) {
        throttle(`auth:${req.socket.remoteAddress}`, authLimit);
        requireThat(authInFlight < 4, 'Serviço ocupado.', 429);
        authInFlight++;
        try {
          const data = await body(req);
          return reply(path.endsWith('register') ? 201 : 200, await (path.endsWith('register') ? core.register(data) : core.login(data)));
        } finally { authInFlight--; }
      }
      const matchToken = /^Bearer ([A-Za-z0-9_-]+)$/.exec(req.headers.authorization ?? '');
      const identity = core.authenticate(matchToken?.[1]);
      if (method === 'POST' && path === '/api/auth/logout') { core.logout(identity); return reply(200, { ok: true }); }
      if (method === 'GET' && path === '/api/organizations') return reply(200, core.organizations(identity));
      const supportMatch = /^\/api\/organizations\/([a-z0-9-]+)\/support(?:\/([a-z0-9-]+)(?:\/(reply|close))?)?$/.exec(path);
      if (supportMatch) {
        const [, organizationId, id, operation] = supportMatch;
        const context = core.context(identity, organizationId);
        const data = method === 'POST' ? await body(req) : undefined;
        const offset = url.searchParams.get('offset') ?? '0';
        requireThat(/^\d{1,8}$/.test(offset), 'Deslocamento inválido.');
        return reply(method === 'POST' && (!id || operation === 'reply') ? 201 : 200,
          core.support(context, method, id, operation, data, Number(offset)));
      }
      const match = /^\/api\/organizations\/([a-z0-9-]+)\/(units|customers|services|professionals|appointments|audit|cash|stock|stock-receipts|appointment-payments|team-payments)(?:\/([a-z0-9-]+)(?:\/(reschedule|cancel|complete|pay))?)?$/.exec(path);
      requireThat(match, 'Rota não encontrada.', 404);
      const [, organizationId, collection, id, operation] = match;
      const context = core.context(identity, organizationId);
      if (method === 'GET' && !id) {
        const offset = url.searchParams.get('offset') ?? '0';
        requireThat(/^\d{1,8}$/.test(offset), 'Deslocamento inválido.');
        if (collection === 'stock' || collection === 'stock-receipts') {
          return reply(200, { items: core.stock(context, collection, Number(offset)), limit: 100, offset: Number(offset) });
        }
        if (collection === 'appointment-payments' || collection === 'team-payments') {
          const items = collection === 'appointment-payments' ? core.appointmentPayments(context, Number(offset)) : core.teamPayments(context, Number(offset));
          return reply(200, { items, limit: 100, offset: Number(offset) });
        }
        const table = { audit: 'audit_logs', cash: 'cash_entries' }[collection] ?? collection;
        return reply(200, { items: core.list(context, table, Number(offset)), limit: 100, offset: Number(offset) });
      }
      if (method === 'POST' && collection === 'appointments') {
        const data = await body(req);
        if (operation === 'cancel') return reply(200, core.cancel(context, id, data));
        if (operation === 'complete') return reply(200, core.complete(context, id, data));
        if (operation === 'pay') return reply(200, core.payAppointment(context, id, data));
        if (!id || operation === 'reschedule') return reply(id ? 200 : 201, core.schedule(context, data, id));
      }
      if (method === 'POST' && !id && collection === 'cash') return reply(201, core.postCash(context, await body(req)));
      if (method === 'POST' && !id && collection === 'team-payments') return reply(201, core.payProfessional(context, await body(req)));
      if (method === 'POST' && !id && collection === 'stock-receipts') {
        core.permit(context, 'stock');
        return reply(201, core.receiveStock(context, await body(req, 256 * 1024)));
      }
      if (method === 'POST' && !id && ['units', 'customers', 'services', 'professionals'].includes(collection)) {
        return reply(201, core.create(context, collection, await body(req)));
      }
      if (method === 'PATCH' && id && !operation && ['units', 'customers', 'services', 'professionals'].includes(collection)) {
        return reply(200, core.create(context, collection, await body(req), id));
      }
      throw new ApiError(404, 'Rota não encontrada.');
    } catch (error) {
      if (error instanceof ApiError) return reply(error.status, { error: error.message });
      if (error.message?.includes('appointment_conflict')) return reply(409, { error: 'Horário já ocupado; consulte a agenda novamente.' });
      // Nunca expor SQL, credenciais, payload ou stack ao cliente.
      return reply(500, { error: 'Falha interna ao processar a operação.' });
    }
  });
  server.on('close', () => db.close());
  return { server, db };
}

async function body(req, maxBytes = 16384) {
  requireThat(req.headers['content-type']?.split(';')[0] === 'application/json', 'Use application/json.', 415);
  const chunks = []; let length = 0;
  try {
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      length += chunk.length;
      requireThat(length <= maxBytes, 'Corpo excede ' + maxBytes / 1024 + ' KiB.', 413);
      chunks.push(chunk);
    }
  } finally { if (!req.complete) req.resume(); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new ApiError(400, 'JSON inválido.'); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.SAAS_PORT ?? 3210);
  requireThat(Number.isInteger(port) && port > 0 && port < 65536, 'Porta inválida.');
  const file = resolve('.runtime/saas/local.sqlite');
  const { server } = createSaasServer({ file });
  server.listen(port, '127.0.0.1', () => console.log(`Studio OS local: http://127.0.0.1:${port}`));
  server.on('error', () => { console.error('Não foi possível iniciar a API local.'); process.exitCode = 1; });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { server.close(); server.closeIdleConnections(); });
}
