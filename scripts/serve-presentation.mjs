import http from 'node:http';
import { readFile } from 'node:fs/promises';
const rawPort = process.env.PORT || '3190';
if (!/^\d+$/.test(rawPort) || Number(rawPort) < 1024 || Number(rawPort) > 65535) throw new Error('PORT deve ser um número entre 1024 e 65535.');
const server = http.createServer(async (req, res) => {
  if (!['/', '/index.html'].includes(req.url)) { res.writeHead(404); res.end('Não encontrado'); return; }
  try {
    const html = await readFile(new URL('../docs/projeto-web/index.html', import.meta.url));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(html);
  } catch { res.writeHead(500); res.end('Apresentação indisponível.'); }
});
server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? 'Porta ocupada. Use a apresentação já aberta ou configure PORT=3191.' : error.message); process.exitCode = 1; });
server.listen(Number(rawPort), '127.0.0.1', () => console.log(`Apresentação: http://127.0.0.1:${rawPort}. Ctrl+C para encerrar.`));