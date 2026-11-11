import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
if (Number(process.versions.node.split('.')[0]) !== 26) {
  console.error('Use Node.js 26.13.x. Consulte .nvmrc e docs/COMECE-AQUI.md.');
  process.exit(1);
}
const npmCli = process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
const result = spawnSync(process.execPath, [npmCli, 'ci', '--prefix', 'app'], {
  cwd: root, stdio: 'inherit'
});
if (result.error) { console.error(result.error.message); process.exit(1); }
if (result.status !== 0) process.exit(result.status || 1);
console.log('Dependências instaladas. Rode npm run check. Ferramentas externas: npm run tools:sync (opcional).');