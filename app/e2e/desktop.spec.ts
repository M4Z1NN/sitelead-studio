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
  await page.getByLabel('UF',{exact:true}).fill('SP');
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
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog',{name:'Demonstração do site'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Ver mockup do site'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog',{name:'Demonstração do site'})).toBeVisible();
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
  await page.getByLabel('UF',{exact:true}).fill('SP');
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

test('scraper sem chave: busca, foto, cadastro, PDF e persistência após reinício',async()=>{
 const userData=mkdtempSync(join(tmpdir(),'sitelead-scraper-'));
 const credentialDir=join(userData,'credentials');
 const fs=await import('node:fs/promises');await fs.mkdir(credentialDir);
 const keyFile=join(credentialDir,'google-places-key.enc');await fs.writeFile(keyFile,'credencial-antiga-nao-alterar');
 const start=()=>electron.launch({args:['.',`--user-data-dir=${userData}`],executablePath:electronRequire('electron') as string});
 let app:Awaited<ReturnType<typeof electron.launch>>|undefined;
 try{
  app=await start();let page=await app.firstWindow();
  const fillSearch=async()=>{
  await page.getByRole('combobox',{name:'Estado (UF)'}).fill('sao pau');
  await page.getByRole('option',{name:'São Paulo (SP)',exact:true}).click();
  await page.getByRole('combobox',{name:'Município'}).fill('campin');
  await page.getByRole('option',{name:'Campinas',exact:true}).click();
  await page.getByRole('combobox',{name:'Tipo de negócio'}).fill('barbear');
  await page.getByRole('option',{name:'Barbearias',exact:true}).click();
  };
  await app.evaluate(()=>{globalThis.fetch=async(url,init)=>{
   const u=String(url);if(u.includes('places.googleapis.com'))throw new Error('Places não deve ser chamado');
   if(new Headers(init?.headers).has('X-Goog-Api-Key'))throw new Error('Chave não deve ser enviada');
   if(init?.method==='POST'){
    const query=JSON.parse(String(init.body));
    if(query.depth!==2||query.keywords[0]!=='Barbearias em Campinas, SP, Brasil')return new Response(null,{status:400});
    return Response.json({id:'test-job'},{status:201});
   }
   if(u.endsWith('/download'))return new Response('place_id,title,website,phone,address,thumbnail,link\na,Empresa resultado,,+5519999991234,Rua Teste,https://lh3.googleusercontent.com/teste,https://www.google.com/maps/place/a\nb,Empresa dois,,,,,\nc,Empresa com site,https://example.org,,,,\n');
   if(u.endsWith('/test-job'))return Response.json({Status:Reflect.get(globalThis,'finishSearch')?'ok':'working'});
   return Response.json([]);
  };});
  await page.getByRole('button',{name:'Configurações',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Google Maps Scraper'})).toBeVisible();
  await expect(page.getByLabel('Chave da API')).toHaveCount(0);
  await page.getByRole('button',{name:'Verificar conexão'}).click();await expect(page.getByRole('status')).toContainText('conectado');
  await page.getByRole('button',{name:'Buscar leads',exact:true}).click();
  const historyButton=()=>page.getByRole('button',{name:'Histórico da última busca'});
  await historyButton().click();
  await expect(page.getByRole('status')).toContainText('Nenhuma busca concluída');
  await fillSearch();
  await page.getByRole('button',{name:'Buscar empresas'}).click();
  await expect(page.getByRole('status')).toContainText('Coleta em andamento');
  await page.getByRole('button',{name:'Visão geral',exact:true}).click();
  await app.evaluate(()=>{Reflect.set(globalThis,'finishSearch',true);});
  await page.getByRole('button',{name:'Buscar leads',exact:true}).click();
  await expect(page.getByRole('combobox',{name:'Município'})).toHaveValue('Campinas');
  await expect(page.getByText('Empresa resultado')).toBeVisible();await expect(page.getByText('Empresa com site')).toHaveCount(0);
  await app.close();app=undefined;app=await start();page=await app.firstWindow();
  await app.evaluate(()=>{globalThis.fetch=async url=>{
   if(String(url)==='https://lh3.googleusercontent.com/teste')return new Response(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'),{headers:{'content-type':'image/png'}});
   throw new Error('O histórico não deve chamar o scraper.');
  };});
  await expect(page.getByText('Empresa resultado')).toHaveCount(0);
  await historyButton().click();
  await expect(page.getByRole('combobox',{name:'Estado (UF)'})).toHaveValue('São Paulo (SP)');
  await expect(page.getByRole('combobox',{name:'Município'})).toHaveValue('Campinas');
  await expect(page.getByRole('combobox',{name:'Tipo de negócio'})).toHaveValue('Barbearias');
  await expect(page.getByText('Empresa resultado')).toBeVisible();
  await page.getByRole('button',{name:'Ver mockup com foto'}).click();
  await expect(page.getByRole('dialog',{name:'Demonstração do site'})).toBeVisible();
  const pdf=join(userData,'scraper.pdf');await app.evaluate(({dialog},path)=>{(dialog as any).showSaveDialog=async()=>({canceled:false,filePath:path});},pdf);
  await page.getByRole('button',{name:'Gerar PDF'}).click();await expect.poll(()=>existsSync(pdf)).toBe(true);expect(readFileSync(pdf).subarray(0,5).toString()).toBe('%PDF-');
  await page.getByRole('button',{name:'Fechar demonstração'}).click();
  await page.getByRole('row').filter({hasText:'Empresa resultado'}).getByRole('button',{name:'Cadastrar lead'}).click();await expect(page.getByRole('status')).toContainText('1 estabelecimento(s) cadastrado(s)');
  await page.getByRole('button',{name:'Cadastrar todos'}).click();await expect(page.getByRole('status')).toContainText('1 estabelecimento(s) cadastrado(s)');await expect(page.getByRole('button',{name:'Cadastrar todos'})).toBeDisabled();
  await page.screenshot({path:'test-results/scraper-search.png'});
  await app.close();app=undefined;app=await start();page=await app.firstWindow();
  // After restart all details are local; any unexpected external request fails.
  await app.evaluate(()=>{globalThis.fetch=async()=>{throw new Error('offline');};});
  await page.getByRole('button',{name:'Leads',exact:true}).click();await expect(page.getByText('2 oportunidade(s) cadastrada(s)')).toBeVisible();await expect(page.getByText('Empresa resultado')).toBeVisible();
  await page.getByRole('row').filter({hasText:'Empresa resultado'}).getByRole('button',{name:'Abrir'}).click();
  await page.getByRole('button',{name:'Criar demonstração'}).click();await expect(page.getByRole('status')).toContainText('Demonstração criada');
  await page.getByRole('button',{name:'Criar proposta'}).click();await expect(page.getByRole('status')).toContainText('Proposta essencial criada');
  await page.getByRole('button',{name:'Demonstrações',exact:true}).click();await page.getByRole('button',{name:'Ver mockup do site'}).click();await expect(page.getByRole('dialog')).toContainText('Empresa resultado');await page.getByRole('button',{name:'Fechar demonstração'}).click();
  await page.getByRole('button',{name:'Propostas',exact:true}).click();await expect(page.getByRole('heading',{name:'Empresa resultado'})).toBeVisible();
  expect(readFileSync(keyFile,'utf8')).toBe('credencial-antiga-nao-alterar');
  await page.getByRole('button',{name:'Buscar leads',exact:true}).click();await fillSearch();await page.getByRole('button',{name:'Buscar empresas'}).click();await expect(page.getByRole('alert')).toContainText('Inicie o serviço local');
  await historyButton().click();
  await expect(page.getByRole('row').filter({hasText:'Empresa resultado'}).getByRole('button',{name:'Cadastrado'})).toBeDisabled();
  await page.getByRole('button',{name:'Propostas',exact:true}).click();
  const deleteProposal=page.getByRole('button',{name:'Excluir proposta: Empresa resultado'});
  await deleteProposal.click();
  const confirmation=page.getByRole('dialog');
  await expect(confirmation.getByRole('button',{name:'Cancelar'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(confirmation).toHaveCount(0);
  await expect(deleteProposal).toBeEnabled();
  await expect(deleteProposal).toBeFocused();
  await deleteProposal.click();
  await confirmation.getByRole('button',{name:'Excluir',exact:true}).click();
  await expect(deleteProposal).toHaveCount(0);
  await page.getByRole('button',{name:'Demonstrações',exact:true}).click();
  const deletePreview=page.getByRole('button',{name:'Excluir demonstração: Empresa resultado'});
  await deletePreview.click();
  await confirmation.getByRole('button',{name:'Excluir',exact:true}).click();
  await expect(deletePreview).toHaveCount(0);
  await page.getByRole('button',{name:'Leads',exact:true}).click();
  await page.getByRole('row').filter({hasText:'Empresa resultado'}).getByRole('button',{name:'Abrir'}).click();
  await page.getByRole('button',{name:'Criar proposta'}).click();
  await expect(page.getByRole('status')).toContainText('Proposta essencial criada');
  await page.getByRole('button',{name:'Excluir lead: Empresa resultado'}).click();
  await expect(confirmation).toContainText('propostas, mensagens e tarefas vinculadas');
  await confirmation.getByRole('button',{name:'Excluir',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Lead excluído');
  await expect(page.getByText('1 oportunidade(s) cadastrada(s)')).toBeVisible();
  await app.close();app=await start();page=await app.firstWindow();
  await page.getByRole('button',{name:'Leads',exact:true}).click();
  await expect(page.getByText('1 oportunidade(s) cadastrada(s)')).toBeVisible();
  await expect(page.getByRole('button',{name:'Excluir lead: Empresa resultado'})).toHaveCount(0);
  await page.getByRole('button',{name:'Propostas',exact:true}).click();
  await expect(page.getByRole('button',{name:/Excluir proposta/})).toHaveCount(0);
  await page.getByRole('button',{name:'Demonstrações',exact:true}).click();
  await expect(page.getByRole('button',{name:/Excluir demonstração/})).toHaveCount(0);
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
