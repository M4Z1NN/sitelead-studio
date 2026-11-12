import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const npmCli = process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
for (const args of [['run', 'typecheck'], ['test'], ['run', 'build']]) {
  const result = spawnSync(process.execPath, [npmCli, ...args], {
    cwd: fileURLToPath(new URL('../app/', import.meta.url)), stdio: 'inherit'
  });
  if (result.error || result.status !== 0) { console.error(result.error?.message || 'Verificação falhou.'); process.exit(result.status || 1); }
}
const html = readFileSync(new URL('../docs/projeto-web/index.html', import.meta.url), 'utf8');
const saas = spawnSync(process.execPath, ['--test', 'saas/tests/api.test.mjs'], { cwd: root, stdio: 'inherit' });
if (saas.error || saas.status !== 0) { console.error(saas.error?.message || 'Verificação SaaS falhou.'); process.exit(saas.status || 1); }
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
for (const [, source] of scripts) new vm.Script(source);
console.log(`Checks concluídos: desktop, API SaaS local e sintaxe de ${scripts.length} script(s) da apresentação. E2E desktop: npm run test:e2e.`);
