import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';

const run = promisify(execFile);
const version = '1.18.2';
const filename = `google_maps_scraper-${version}-windows-amd64.exe`;
const checksum = '6609e9638ee303b6d419a329f629efcd9ed5d083f86ad6b93f92a21d59c2aca5';
const address = '127.0.0.1:3211';
const endpoint = `http://${address}/api/v1/jobs`;

async function verified(path: string) {
  const hash = createHash('sha256');
  try {
    for await (const chunk of createReadStream(path)) hash.update(chunk);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
  return hash.digest('hex') === checksum;
}

export function createScraperRuntime(directory: string) {
  const executable = join(directory, filename);
  const stdout = join(directory, 'stdout.log');
  const stderr = join(directory, 'stderr.log');
  const browserMarker = join(directory, `playwright-${version}.ready`);
  const env: NodeJS.ProcessEnv = { ...process.env, PLAYWRIGHT_BROWSERS_PATH: join(directory, 'browsers') };
  delete env.PLAYWRIGHT_INSTALL_ONLY;
  let starting: Promise<void> | undefined;

  async function bootstrap() {
    if (await verified(executable)) return;
    const temporary = `${executable}.${process.pid}.download`;
    try {
      const url = `https://github.com/gosom/google-maps-scraper/releases/download/v${version}/${filename}`;
      try {
        await run('curl.exe', ['-fLsS', '--retry', '2', '--connect-timeout', '15', '--max-time', '180', '-o', temporary, url], { windowsHide: true });
      } catch {
        throw new Error('Falha ao baixar o Google Maps Scraper. Verifique a internet e tente novamente.');
      }
      if (!await verified(temporary)) throw new Error('SHA-256 do scraper inválido.');
      await rename(temporary, executable);
    } finally {
      await rm(temporary, { force: true });
    }
  }

  async function withLogs<T>(action: (out: number, err: number) => Promise<T>) {
    const out = await open(stdout, 'a');
    try {
      const err = await open(stderr, 'a');
      try { return await action(out.fd, err.fd); }
      finally { await err.close(); }
    } finally { await out.close(); }
  }

  async function prepareBrowser() {
    if (await readFile(browserMarker, 'utf8').catch(() => '') === checksum) return;
    await withLogs((out, err) => new Promise<void>((resolve, reject) => {
      const child = spawn(executable, [], {
        cwd: directory, windowsHide: true, stdio: ['ignore', out, err],
        env: { ...env, PLAYWRIGHT_INSTALL_ONLY: '1' },
      });
      child.once('error', reject);
      child.once('exit', code => {
        if (code === 0) resolve();
        else reject(new Error('Falha ao preparar o navegador do scraper. Verifique a internet e tente novamente.'));
      });
    }));
    await writeFile(browserMarker, checksum);
  }

  async function probe() {
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(1000), redirect: 'error' });
      if (!response.ok) { await response.body?.cancel(); return 'occupied'; }
      const jobs: unknown = await response.json().catch(() => undefined);
      return jobs === null || Array.isArray(jobs) ? 'ready' : 'occupied';
    } catch { return 'offline'; }
  }

  async function start() {
    if (process.platform !== 'win32' || process.arch !== 'x64') throw new Error('O scraper deste projeto requer Windows x64.');
    const status = await probe();
    if (status === 'ready') return;
    if (status === 'occupied') throw new Error('A porta 3211 está ocupada por outro serviço.');
    await mkdir(directory, { recursive: true });
    await bootstrap();
    await prepareBrowser();

    await withLogs(async (out, err) => {
      const args = ['-web', '-addr', address, '-data-folder', 'data', '-c', '2', '-disable-page-reuse', '-browser-pool-size', '1'];
      const child = spawn(executable, args, {
        cwd: directory, detached: true, windowsHide: true, stdio: ['ignore', out, err], env,
      });
      await new Promise<void>((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
      child.unref();
      for (let attempts = 0; attempts < 30; attempts++) {
        const status = await probe();
        if (status === 'ready') return;
        if (status === 'occupied' || child.exitCode !== null) break;
        await delay(500);
      }
      throw new Error(`O Google Maps Scraper não iniciou. Consulte os logs em ${directory}.`);
    });
  }

  async function stop() {
    const command = 'Get-Process | Where-Object { $_.Path -eq $env:SITELEAD_SCRAPER_EXE } | Select-Object -ExpandProperty Id';
    const encoded = Buffer.from(command, 'utf16le').toString('base64');
    const { stdout } = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
      windowsHide: true, env: { ...process.env, SITELEAD_SCRAPER_EXE: executable },
    });
    for (const pid of stdout.trim().split(/\s+/).filter(id => /^\d+$/.test(id))) {
      await run('taskkill.exe', ['/PID', pid, '/T', '/F'], { windowsHide: true });
    }
  }

  async function logs() {
    for (const path of [stdout, stderr]) {
      const text = await readFile(path, 'utf8').catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return '';
      });
      if (text) console.log(text.trimEnd().split(/\r?\n/).slice(-60).join('\n'));
    }
  }

  return {
    start: () => starting ??= start().finally(() => { starting = undefined; }),
    stop,
    logs,
  };
}
