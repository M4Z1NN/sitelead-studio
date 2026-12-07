import { spawn } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const stateDir = fileURLToPath(new URL('../.runtime/', import.meta.url))
const stateFile = fileURLToPath(new URL('../.runtime/codex-chat-session', import.meta.url))
const sessionId = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const preview = process.argv.includes('--dry-run')

function chooseProfile(prompt) {
  const task = prompt.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

  if (/\b(astra|refatoracao dificil|falha interservicos|arquitetura distribuida)\b/.test(task)) {
    return ['gpt-6.2-astra', 'high']
  }
  if (/arquitetur|refator|migrac|seguranca|autentic|autoriza|pagamento|banco de dados|database|\bsql\b|schema|concorrencia|vulnerab|producao|multi.modulo|desempenho|performance|regressao complexa/.test(task)) {
    return ['gpt-6.1-sol', 'high']
  }
  if (/layout|responsiv|visual|captura de tela|screenshot|espacamento|cor do|alinhar|\bcss\b/.test(task)) {
    return ['gpt-6.1-terra', 'medium']
  }
  if (/\b(typo|ortografia|rotulo|label|renomeie|readme|traduza)\b|corrij[ae] o texto|troque o texto/.test(task)) {
    return ['gpt-6-luna', 'low']
  }
  return ['gpt-6.1-sol', 'medium']
}

async function loadSession() {
  try {
    const id = (await readFile(stateFile, 'utf8')).trim()
    if (sessionId.test(id)) return id
    console.error('ID de conversa inválido. O próximo pedido iniciará uma nova conversa.')
  } catch (error) {
    if (error.code === 'ENOENT') return undefined
    throw error
  }
}

async function runTurn(prompt, model, effort, previousId, saveSession) {
  const args = previousId ? ['exec', 'resume'] : ['exec']
  args.push('--json', '--model', model, '-c', `model_reasoning_effort=${effort}`)
  if (previousId) args.push(previousId)
  args.push('-')

  // On Windows the npm shim needs cmd.exe. Shell arguments contain only fixed
  // options, model IDs, effort values and a validated UUID. Send user text on stdin.
  const options = { cwd: root, stdio: ['pipe', 'pipe', 'inherit'] }
  const cli = process.platform === 'win32'
    ? spawn(`codex.cmd ${args.join(' ')}`, { ...options, shell: true })
    : spawn('codex', args, options)
  const finished = new Promise(resolve => {
    cli.once('error', error => resolve(error.message))
    cli.once('close', (code, signal) => resolve(code === 0 ? null : `Codex encerrou (${signal ?? code}).`))
  })
  cli.stdin.on('error', error => {
    if (error.code !== 'EPIPE') console.error(error.message)
  })
  cli.stdin.end(prompt, 'utf8')

  let nextId
  const events = createInterface({ input: cli.stdout, crlfDelay: Infinity })
  for await (const line of events) {
    let event
    try {
      event = JSON.parse(line)
    } catch {
      console.error(line)
      continue
    }
    if (event.type === 'thread.started' && sessionId.test(event.thread_id)) {
      nextId = event.thread_id
    } else if (event.type === 'item.completed' && event.item?.type === 'agent_message') {
      console.log(event.item.text)
    } else if (event.type === 'error' || event.type === 'turn.failed') {
      console.error(event.message ?? event.error?.message ?? line)
    }
  }
  const failure = await finished
  if (nextId) await saveSession(nextId)
  if (failure) console.error(failure)
}

async function main() {
  let id = preview ? undefined : await loadSession()
  const input = createInterface({ input: process.stdin, output: process.stdout })
  input.setPrompt('Você > ')
  console.log(`Codex Sitelead${preview ? ' (simulação)' : ''} | :status  :new  :exit`)
  input.prompt()
  for await (const line of input) {
    const prompt = line.trim()
    if (prompt === ':exit') break
    if (prompt === ':status') {
      console.log(id ?? 'Nenhuma conversa ativa.')
    } else if (prompt === ':new') {
      if (!preview) await rm(stateFile, { force: true })
      id = undefined
      console.log('O próximo pedido inicia uma nova conversa.')
    } else if (prompt === '/compact') {
      console.log(id ? `Abra a conversa com codex.cmd resume ${id} e use /compact ali.` : 'Inicie uma conversa primeiro.')
    } else if (prompt) {
      const [model, effort] = chooseProfile(prompt)
      console.log(`Modelo: ${model} | Esforço: ${effort}`)
      if (!preview) {
        await runTurn(prompt, model, effort, id, async nextId => {
          id = nextId
          await mkdir(stateDir, { recursive: true })
          await writeFile(stateFile, `${id}\n`, 'utf8')
        })
      }
    }
    if (process.stdin.isTTY) input.prompt()
  }
  input.close()
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
