import { test, expect, chromium, _electron as electron, type Browser, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Store } from '../src/server/store';

const electronRequire = createRequire(__filename);
async function launch(userData:string):Promise<{browser:Browser;page:Page;child:ChildProcess}> {
 const executable=process.env.SITELEAD_E2E_EXE || electronRequire('electron') as string;
 const args=[...(process.env.SITELEAD_E2E_EXE ? [] : ['.']),'--remote-debugging-port=0',`--user-data-dir=${userData}`];
 const child=spawn(executable,args,{stdio:['ignore','ignore','pipe']});
 const ws=await new Promise<string>((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('Electron não expôs a porta de teste.')),15000);
  child.stderr!.on('data',chunk=>{const m=String(chunk).match(/DevTools listening on (ws:\/\/[^\s]+)/);if(m){clearTimeout(timer);resolve(m[1]);}});
  child.on('exit',code=>{clearTimeout(timer);reject(new Error(`Electron terminou: ${code}`));});
 });
 const browser=await chromium.connectOverCDP(ws);
 const context=browser.contexts()[0];
 const page=context.pages()[0] ?? await context.waitForEvent('page');
 return {browser,page,child};
}
async function close(run:{browser:Browser;page:Page;child:ChildProcess}) { await run.page.close(); await run.browser.close(); if(run.child.exitCode===null) { await new Promise<void>(resolve=>{run.child.once('exit',()=>resolve()); run.child.kill(); setTimeout(resolve,2000);}); } }

test('checklist de início mostra etapas e mantém progresso local em tela estreita', async()=>{
 const userData=mkdtempSync(join(tmpdir(),'sitelead-checklist-'));
 const start=()=>electron.launch({args:['.',`--user-data-dir=${userData}`],executablePath:electronRequire('electron') as string});
 let app:Awaited<ReturnType<typeof electron.launch>>|undefined;
 try{
  app=await start();let page=await app.firstWindow();page.setDefaultTimeout(5000);
  await page.getByRole('button',{name:'Checklist de início'}).click();
  await expect(page.getByRole('heading',{name:'Checklist de início'})).toBeVisible();
  await expect(page.getByText('0 de 45 tarefas concluídas')).toBeVisible();
  await expect(page.getByText('Seu checklist está pronto para começar.')).toBeVisible();
  await page.getByLabel('Escolher o público prioritário para a primeira oferta').check();
  await expect(page.getByText('1 de 45 tarefas concluídas')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/checklist-mobile.png',fullPage:true});
  await page.reload();
  await page.getByRole('button',{name:'Checklist de início'}).click();
  await expect(page.getByLabel('Escolher o público prioritário para a primeira oferta')).toBeChecked();
  await expect(page.getByText('1 de 45 tarefas concluídas')).toBeVisible();
 }finally{if(app)await app.close();try{rmSync(userData,{recursive:true,force:true,maxRetries:8,retryDelay:500});}catch{}}
});

test('cadastro persiste e gera demonstração e proposta', async () => {
 const userData = mkdtempSync(join(tmpdir(), 'sitelead-e2e-'));
 let app: Awaited<ReturnType<typeof launch>> | undefined;
 try {
  app = await launch(userData);
  let page = app.page; page.setDefaultTimeout(4000);
  await expect(page.getByRole('heading', { name: 'Buscar leads' })).toBeVisible();
  await page.getByRole('button', { name: 'Leads', exact: true }).click();
  await page.getByLabel('Nome da empresa').fill('Barbearia Teste', {timeout:5000});
  await page.getByLabel('Cidade').fill('Campinas');
  await page.getByLabel('UF').fill('SP');
  await page.locator('label').filter({hasText:'Nicho'}).locator('select').selectOption({ label: 'Barbearias' });
  await page.getByLabel('Fonte dos dados').fill('Cadastro independente');
  await page.getByLabel('Tenho permissão para armazenar estes dados.').check();
  await page.getByRole('button', { name: 'Salvar lead' }).click();
  await expect(page.getByRole('status')).toContainText('Lead cadastrado');
  await page.getByLabel('Evidência da presença digital').fill('Pesquisa manual em fontes independentes');
  await page.getByLabel('Negócio independente verificado').check();
  await page.getByRole('button', {name:'Salvar alterações'}).click();
  await expect(page.getByRole('status')).toContainText('Lead atualizado');
  await page.getByRole('button', { name: 'Criar demonstração' }).click();
  await expect(page.getByRole('status')).toContainText('Demonstração criada');
  await page.getByRole('button', { name: 'Criar proposta' }).click();
  await expect(page.getByRole('status')).toContainText('Proposta essencial criada');
  await close(app); app = undefined;
  app = await launch(userData);
  page = app.page;
  await page.getByRole('button', { name: 'Leads', exact: true }).click();
  await expect(page.getByText('Barbearia Teste')).toBeVisible();
  await page.getByRole('button', { name: 'Demonstrações', exact: true }).click();
  await expect(page.getByText('CONCEITO ILUSTRATIVO')).toBeVisible();
  await page.getByText('Ver mockup do site').click();
  await expect(page.getByRole('dialog', {name:'Demonstração do site'})).toBeVisible();
  await expect(page.getByText('Nossos serviços')).toBeVisible();
  await expect(page.getByRole('button', {name:'Gerar PDF'})).toBeVisible();
  await page.screenshot({path:'test-results/mockup.png'});
  await page.getByRole('button',{name:'Fechar demonstração'}).click();
  await expect(page.getByRole('dialog',{name:'Demonstração do site'})).toHaveCount(0);
  await page.getByRole('button', { name: 'Propostas', exact: true }).click();
  await expect(page.getByText('Aguardando revisão')).toBeVisible();
 } finally {
  if (app) await close(app);
  try { rmSync(userData, {recursive:true, force:true, maxRetries:8, retryDelay:500}); } catch { /* Windows may hold files briefly after the process exits. */ }
 }
});


test('gera PDF do mockup pela ação do aplicativo', async () => {
 const userData=mkdtempSync(join(tmpdir(),'sitelead-pdf-'));
 const pdfPath=join(userData,'demonstracao.pdf');
 const app=await electron.launch({args:['.',`--user-data-dir=${userData}`],executablePath:electronRequire('electron') as string});
 try {
  await app.evaluate(({dialog},target)=>{(dialog as any).showSaveDialog=async()=>({canceled:false,filePath:target});},pdfPath);
  const page=await app.firstWindow();
  await page.getByRole('button',{name:'Leads',exact:true}).click();
  await page.getByLabel('Nome da empresa').fill('Empresa Teste');
  await page.getByLabel('Cidade').fill('Campinas');
  await page.getByLabel('UF').fill('SP');
  await page.getByLabel('Nicho').selectOption({label:'Barbearias'});
  await page.getByLabel('Fonte dos dados').fill('Dados próprios');
  await page.getByLabel('Tenho permissão para armazenar estes dados.').check();
  await page.getByRole('button',{name:'Salvar lead'}).click();
  await page.getByRole('button',{name:'Criar demonstração'}).click();
  await expect(page.getByRole('status')).toContainText('Demonstração criada');
  await page.getByRole('button',{name:'Demonstrações',exact:true}).click();
  await page.getByRole('button',{name:'Ver mockup do site'}).click();
  await page.getByRole('button',{name:'Gerar PDF'}).click();
  await expect.poll(()=>existsSync(pdfPath)).toBe(true);
  await expect.poll(()=>readFileSync(pdfPath).subarray(0,5).toString()).toBe('%PDF-');
  const fs=await import('node:fs/promises'); await fs.copyFile(pdfPath,'test-results/mockup.pdf');
 } finally {await app.close();try{rmSync(userData,{recursive:true,force:true,maxRetries:8,retryDelay:500});}catch{}}
});

test('chave é protegida, persiste após reinício e é usada na busca', async()=>{
 const userData=mkdtempSync(join(tmpdir(),'sitelead-key-'));const sampleKey='test-key-49517';
 const start=()=>electron.launch({args:['.',`--user-data-dir=${userData}`],executablePath:electronRequire('electron') as string});
 let app:Awaited<ReturnType<typeof electron.launch>>|undefined;
 try{
  app=await start(); let page=await app.firstWindow();
  await page.getByRole('button',{name:'Configurações',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Nenhuma chave configurada');
  await page.getByLabel('Chave da API').fill(sampleKey);await page.getByRole('button',{name:'Salvar chave'}).click();
  await expect(page.getByText('Chave salva com proteção do Windows.')).toBeVisible();
  const keyFile=join(userData,'credentials','google-places-key.enc');
  expect(existsSync(keyFile)).toBe(true);expect(readFileSync(keyFile).includes(Buffer.from(sampleKey))).toBe(false);
  await app.close();app=undefined;
  app=await start();page=await app.firstWindow();
  await page.getByRole('button',{name:'Configurações',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Chave configurada');
  await expect(page.getByLabel('Chave da API')).toHaveValue('');
  await page.getByLabel('Chave da API').fill('   ');await page.getByRole('button',{name:'Substituir chave'}).click();
  await expect(page.getByRole('alert')).toContainText('Informe uma chave válida');
  await app.evaluate((_electron,key)=>{globalThis.fetch=async (url,init)=>{const address=String(url);if(address.startsWith('https://lh3.googleusercontent.com/')){if(new Headers(init?.headers).has('X-Goog-Api-Key'))throw new Error('Chave enviada à imagem');return new Response(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'),{status:200,headers:{'content-type':'image/png'}});}if(new Headers(init?.headers).get('X-Goog-Api-Key')!==key)throw new Error('Chave incorreta');if(address.includes('/media?'))return new Response(JSON.stringify({photoUri:'https://lh3.googleusercontent.com/teste'}),{status:200});return new Response(JSON.stringify({places:[{id:'a',displayName:{text:'Empresa resultado'},photos:[{name:'places/a/photos/photo1',authorAttributions:[{displayName:'Autor Teste'}]}]},{id:'b',displayName:{text:'Empresa dois'}},{id:'c',displayName:{text:'Empresa três'}}]}),{status:200});};},sampleKey);
  await page.getByRole('button',{name:'Buscar leads',exact:true}).click();
  await page.getByLabel('Cidade').fill('Campinas');await page.getByLabel('Estado (UF)').fill('SP');await page.getByLabel('Tipo de negócio').fill('barbearia');
  await page.getByRole('button',{name:'Buscar empresas'}).click();
  await expect(page.getByText('Empresa resultado')).toBeVisible();
  await page.getByRole('button',{name:'Ver mockup com foto'}).click();
  await expect(page.getByRole('dialog',{name:'Demonstração do site'})).toBeVisible();
  await expect(page.getByText('Autor Teste')).toBeVisible();
  await expect(page.getByRole('button',{name:'Gerar PDF'})).toBeEnabled();
  const googlePdf=join(userData,'google-mockup.pdf');
  await app.evaluate(({dialog},target)=>{(dialog as any).showSaveDialog=async()=>({canceled:false,filePath:target});},googlePdf);
  await page.getByRole('button',{name:'Gerar PDF'}).click();
  await expect.poll(()=>existsSync(googlePdf)).toBe(true);
  expect(readFileSync(googlePdf).subarray(0,5).toString()).toBe('%PDF-');
  await page.getByRole('button',{name:'Fechar demonstração'}).click();
  await page.getByRole('row').filter({hasText:'Empresa resultado'}).getByRole('button',{name:'Cadastrar lead'}).click();
  await expect(page.getByRole('status')).toContainText('1 estabelecimento(s) cadastrado(s)');
  await page.getByRole('button',{name:'Cadastrar todos'}).click();
  await expect(page.getByRole('status')).toContainText('2 estabelecimento(s) cadastrado(s)');
  await expect(page.getByRole('button',{name:'Cadastrar todos'})).toBeDisabled();
  await page.getByRole('button',{name:'Leads',exact:true}).click();
  await expect(page.getByText('3 oportunidade(s) cadastrada(s)')).toBeVisible();
  await expect(page.getByText('Empresa resultado')).toBeVisible();
  await page.getByRole('row').filter({hasText:'Empresa resultado'}).getByRole('button',{name:'Abrir'}).click();
  await page.getByRole('button',{name:'Criar demonstração'}).click();
  await expect(page.getByRole('status')).toContainText('Demonstração criada');
  await page.getByRole('button',{name:'Criar proposta'}).click();
  await expect(page.getByRole('status')).toContainText('Proposta essencial criada');
  await page.getByRole('button',{name:'Propostas',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Empresa resultado'})).toBeVisible();
  await page.getByRole('button',{name:'Demonstrações',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Empresa resultado'})).toBeVisible();
  await app.close();app=undefined;app=await start();page=await app.firstWindow();
  await page.getByRole('button',{name:'Leads',exact:true}).click();
  await expect(page.getByText('3 oportunidade(s) cadastrada(s)')).toBeVisible();
  await expect(page.getByText('Lead Google · a')).toBeVisible();
  await app.evaluate(()=>{globalThis.fetch=async url=>new Response(JSON.stringify({displayName:{text:'Atualizado '+String(url).match(/places\/([^?]+)/)?.[1]}}),{status:200});});
  await page.getByRole('button',{name:'Atualizar dados dos leads'}).click();
  await expect(page.getByText('Atualizado a')).toBeVisible();
  await page.getByRole('row').filter({hasText:'Atualizado a'}).getByRole('button',{name:'Abrir'}).click();
  await expect(page.getByLabel('Etapa comercial')).toHaveValue('Demonstração gerada');
  await page.getByRole('button',{name:'Demonstrações',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Atualizado a'})).toBeVisible();
  await page.getByRole('button',{name:'Ver mockup do site'}).click();
  await expect(page.getByRole('dialog',{name:'Demonstração do site'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Gerar PDF'})).toBeEnabled();
  await page.getByRole('button',{name:'Fechar demonstração'}).click();
  await page.getByRole('button',{name:'Propostas',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Atualizado a'})).toBeVisible();
 }finally{if(app)await app.close();try{rmSync(userData,{recursive:true,force:true,maxRetries:8,retryDelay:500});}catch{}}
});

test('migra os cadastros Google anteriores sem duplicar ou perder dados',async()=>{
 const userData=mkdtempSync(join(tmpdir(),'sitelead-migrate-'));const dbPath=join(userData,'sitelead.sqlite');
 const seed=new Store(dbPath);seed.put('source_refs',{id:'google-lead:legacy',placeId:'legacy',source:'Google Places',registeredAt:'2026-01-01'});seed.close();
 let app:Awaited<ReturnType<typeof electron.launch>>|undefined;
 const start=()=>electron.launch({args:['.',`--user-data-dir=${userData}`],executablePath:electronRequire('electron') as string});
 try{
  app=await start();let page=await app.firstWindow();await page.getByRole('button',{name:'Leads',exact:true}).click();
  await expect(page.getByText('1 oportunidade(s) cadastrada(s)')).toBeVisible();
  await page.getByRole('row').filter({hasText:'Lead Google · legacy'}).getByRole('button',{name:'Abrir'}).click();
  await page.getByRole('button',{name:'Criar demonstração'}).click();await expect(page.getByRole('status')).toContainText('Demonstração criada');
  await page.getByRole('button',{name:'Criar proposta'}).click();await expect(page.getByRole('status')).toContainText('Proposta essencial criada');
  await app.close();app=undefined;app=await start();page=await app.firstWindow();
  await page.getByRole('button',{name:'Leads',exact:true}).click();await expect(page.getByText('1 oportunidade(s) cadastrada(s)')).toBeVisible();
  await page.getByRole('row').filter({hasText:'Lead Google · legacy'}).getByRole('button',{name:'Abrir'}).click();
  await expect(page.getByLabel('Etapa comercial')).toHaveValue('Demonstração gerada');
  await page.getByRole('button',{name:'Propostas',exact:true}).click();await expect(page.getByText('Aguardando revisão')).toBeVisible();
 }finally{if(app)await app.close();try{rmSync(userData,{recursive:true,force:true,maxRetries:8,retryDelay:500});}catch{}}
});
