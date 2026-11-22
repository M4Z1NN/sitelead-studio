import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Store } from './server/store';
import { Service } from './server/service';
import { discover, fetchPlacePhoto, fetchPlaceDetails, scraperStatus, type ScrapedPlace } from './server/discovery';
import { createScraperRuntime } from './server/scraper-runtime.mjs';
import type { Vault } from './server/integrations';

let store: Store;
let service: Service;
const noCredentials: Vault = { get: async () => '', set: async () => { throw new Error('Credenciais ainda não disponíveis nesta versão.'); }, has: () => false };
function createWindow() {
  const window = new BrowserWindow({ width: 1400, height: 900, minWidth: 960, minHeight: 650, backgroundColor: '#101b22', webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  void window.loadFile(join(__dirname, 'ui', 'index.html'));
}
app.whenReady().then(() => {
  store = new Store(join(app.getPath('userData'), 'sitelead.sqlite'));
  service = new Service(store, noCredentials);
  store.transaction(()=>{for(const ref of store.list<{id:string;placeId?:string}>('source_refs'))if(ref.id.startsWith('google-lead:') && ref.placeId)service.registerGoogleLead(ref.placeId);});
  const lastSearchId='latest';
  type SavedSearch=Awaited<ReturnType<typeof discover>> & {id:string;completedAt:string};
  let lastSearch=store.get<SavedSearch>('search_history',lastSearchId);
  const discovered = new Map(lastSearch?.results.map(place=>[place.id,place]));
  let searching = false;
  const scrapeAbort = new AbortController();
  app.once('before-quit',()=>scrapeAbort.abort());
  const scraperDirectory=app.isPackaged
    ? join(app.getPath('userData'),'maps-scraper')
    : join(app.getAppPath(),'..','.runtime','maps-scraper-windows');
  const scraper=createScraperRuntime(scraperDirectory);
  const ensureScraper=()=>process.env.SITELEAD_TEST_MANUAL_SCRAPER==='1' ? Promise.resolve() : scraper.start();
  void ensureScraper().catch(error=>console.error('Falha ao iniciar o Google Maps Scraper:',error));
  ipcMain.handle('sitelead:scraperStatus', async event => {
    if(event.senderFrame!==event.sender.mainFrame)throw new Error('Origem inválida.');
    await ensureScraper();
    return scraperStatus();
  });
  ipcMain.handle('sitelead:discover', async (event, input: unknown) => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    if(searching)throw new Error('Uma pesquisa já está em andamento. Aguarde a conclusão.');
    searching=true;
    try {
      await ensureScraper();
      const result=await discover(input,fetch,{depth:2,pollMs:750,signal:scrapeAbort.signal});
      lastSearch=store.put('search_history',{...result,id:lastSearchId,completedAt:new Date().toISOString()});
      discovered.clear();
      for(const place of result.results)discovered.set(place.id,place);
      return lastSearch;
    } finally {searching=false;}
  });
  ipcMain.handle('sitelead:lastSearch', event => {
    if(event.senderFrame!==event.sender.mainFrame)throw new Error('Origem inválida.');
    return lastSearch??null;
  });
  ipcMain.handle('sitelead:openGoogleAttribution', async (event,input:unknown) => {
    if(event.senderFrame!==event.sender.mainFrame||typeof input!=='string')throw new Error('Origem inválida.');
    let url:URL;try{url=new URL(input);}catch{throw new Error('Endereço inválido.');}
    if(url.protocol!=='https:'||url.username||url.password||!(url.hostname==='google.com'||url.hostname.endsWith('.google.com')||url.hostname==='maps.app.goo.gl'))throw new Error('Endereço não autorizado.');
    await shell.openExternal(url.href);
  });
  ipcMain.handle('sitelead:googleLeadDetails', async (event,id:unknown) => {
    if(event.senderFrame!==event.sender.mainFrame||typeof id!=='string')throw new Error('Origem inválida.');
    const ref=store.get<{id:string;snapshot?:ScrapedPlace}>('source_refs','google-lead:'+id);
    if(!ref)throw new Error('Lead não cadastrado.');
    if(ref.snapshot)return ref.snapshot;
    await ensureScraper();
    const place=await fetchPlaceDetails(id,fetch,{signal:scrapeAbort.signal});
    const current=store.get<typeof ref>('source_refs',ref.id);
    if(!current)throw new Error('Lead não cadastrado.');
    if(current.snapshot)return current.snapshot;
    store.put('source_refs',{...current,snapshot:place,source:'Google Maps Scraper',queriedAt:new Date().toISOString()});
    return place;
  });
  ipcMain.handle('sitelead:googlePhoto', async (event,id:unknown) => {
    if(event.senderFrame!==event.sender.mainFrame||typeof id!=='string')throw new Error('Origem inválida.');
    const place=discovered.get(id)??store.get<{snapshot?:ScrapedPlace}>('source_refs','google-lead:'+id)?.snapshot;
    const photo=place?.photos[0]?.name;if(!photo)throw new Error('Foto não disponível para este estabelecimento.');
    return fetchPlacePhoto(photo);
  });
  ipcMain.handle('sitelead:registerGoogleLeads', (event, input:unknown) => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    if (!Array.isArray(input) || input.length<1 || input.length>10000 || input.some(id=>typeof id!=='string' || !discovered.has(id))) throw new Error('Selecione resultados da pesquisa atual.');
    const ids=[...new Set(input as string[])];if(ids.some(id=>!/^[A-Za-z0-9_-]{1,200}$/.test(id)))throw new Error('Identificador Google inválido.');
    return store.transaction(()=>{let added=0;for(const id of ids){const refId='google-lead:'+id;const ref=store.get<Record<string,unknown>>('source_refs',refId);const place=discovered.get(id)!;store.put('source_refs',{...ref,id:refId,placeId:id,source:'Google Maps Scraper',snapshot:place,registeredAt:ref?.registeredAt??new Date().toISOString()});service.registerGoogleLead(id,place);if(!ref)added++;}return {added,total:ids.length};});
  });
  ipcMain.handle('sitelead:exportMockup', async event => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) throw new Error('Janela indisponível.');
    const choice = await dialog.showSaveDialog(window, { title:'Salvar demonstração em PDF', defaultPath:'demonstracao-site.pdf', filters:[{name:'PDF',extensions:['pdf']}] });
    if (choice.canceled || !choice.filePath) return false;
    const pdf = await event.sender.printToPDF({printBackground:true, preferCSSPageSize:true});
    await writeFile(choice.filePath,pdf);
    return true;
  });
  ipcMain.handle('sitelead:read', event => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    return { leads: store.list('leads'), niches: store.list('niches'), previews: store.list('previews'), proposals: store.list('proposals'), summary: service.summary(), googleResults: Object.fromEntries(store.list<{placeId:string;snapshot?:ScrapedPlace}>('source_refs').filter(r=>r.snapshot).map(r=>[r.placeId,r.snapshot])), googleLeadIds: store.list<{id:string;placeId?:string}>('source_refs').filter(ref=>ref.id.startsWith('google-lead:') && ref.placeId).map(ref=>ref.placeId!) };
  });
  ipcMain.handle('sitelead:createLead', (event, input: unknown) => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    return service.createLead(input);
  });
  ipcMain.handle('sitelead:updateLead', (event, id: string, input: unknown) => {
    if (event.senderFrame !== event.sender.mainFrame || typeof id !== 'string') throw new Error('Origem inválida.');
    return service.updateLead(id, input);
  });
  ipcMain.handle('sitelead:deleteItem', (event, table: unknown, id: unknown) => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    if ((table!=='leads'&&table!=='previews'&&table!=='proposals')||typeof id!=='string') throw new Error('Registro inválido.');
    service.deleteItem(table,id);
  });
  ipcMain.handle('sitelead:preview', (event, id: string) => {
    if (event.senderFrame !== event.sender.mainFrame || typeof id !== 'string') throw new Error('Origem inválida.');
    return service.preview(id);
  });
  ipcMain.handle('sitelead:proposal', (event, id: string, plan: string) => {
    if (event.senderFrame !== event.sender.mainFrame || typeof id !== 'string' || typeof plan !== 'string') throw new Error('Origem inválida.');
    return service.proposal(id, plan);
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
}).catch(error => { console.error('Falha ao iniciar o Sitelead:', error); app.quit(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('before-quit', () => { service?.queue.stop(); store?.close(); });
