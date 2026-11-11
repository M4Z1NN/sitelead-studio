import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const toolsRoot = path.join(root, 'tools');
const manifest = JSON.parse(readFileSync(path.join(toolsRoot, 'manifest.json'), 'utf8'));
const verify = process.argv.includes('--verify');
const onlyAt = process.argv.indexOf('--only');
const only = onlyAt >= 0 ? process.argv[onlyAt + 1] : undefined;
if (onlyAt >= 0 && !manifest.some(t => t.name === only)) throw new Error('Nome de ferramenta inválido. Consulte tools/manifest.json.');
function git(args, cwd = root) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
  if (r.error || r.status !== 0) throw new Error(r.error?.message || r.stderr || 'Git falhou.');
  return r.stdout.trim();
}
let failed = false;
for (const tool of manifest.filter(t => !only || t.name === only)) {
  try {
    if (!/^[a-zA-Z0-9-]+$/.test(tool.name) || !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\.git$/.test(tool.url) || !/^[a-f0-9]{40}$/.test(tool.commit)) throw new Error('Entrada de manifesto inválida.');
    const target = path.join(toolsRoot, tool.name);
    if (!existsSync(target)) {
      if (verify) throw new Error('Checkout ausente. Execute npm run tools:sync.');
      mkdirSync(toolsRoot, { recursive: true });
      git(['clone', '--filter=blob:none', '--no-checkout', '--depth', '1', tool.url, target]);
      git(['fetch', '--depth', '1', 'origin', tool.commit], target);
      git(['checkout', '--detach', tool.commit], target);
    }
    if (!existsSync(path.join(target, '.git'))) throw new Error('Pasta existente sem checkout Git próprio; preservada.');
    const origin = git(['remote', 'get-url', 'origin'], target).replace(/\.git$/, '').toLowerCase();
    if (origin !== tool.url.replace(/\.git$/, '').toLowerCase()) throw new Error('Origem diferente; checkout preservado.');
    if (git(['rev-parse', 'HEAD'], target) !== tool.commit) throw new Error('Commit diferente do manifesto; checkout preservado. Atualize conscientemente em tarefa separada.');
    if (git(['status', '--porcelain'], target)) throw new Error('Alterações locais encontradas; preservadas.');
    console.log(`OK ${tool.name} @ ${tool.commit.slice(0, 12)}`);
  } catch (error) { failed = true; console.error(`PENDENTE ${tool.name}: ${error.message}`); }
}
if (failed) process.exitCode = 1;
else console.log('Ferramentas verificadas. Serviços e provedores externos não foram iniciados.');