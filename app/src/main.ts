import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Store } from './server/store';
import { Service } from './server/service';
import { discover, fetchPlacePhoto, fetchPlaceDetails } from './server/discovery';
import { GoogleCredential } from './server/google-credential';
import type { Vault } from './server/integrations';

let store: Store;
let service: Service;
const noCredentials: Vault = { get: async () => '', set: async () => { throw new Error('Credenciais ainda não disponíveis nesta versão.'); }, has: () => false };
function createWindow() {
  const window = new BrowserWindow({ width: 1400, height: 900, minWidth: 960, minHeight: 650, backgroundColor: '#f5f7f6', webPreferences: { preload: join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  void window.loadFile(join(__dirname, 'ui', 'index.html'));
}
app.whenReady().then(() => {
  store = new Store(join(app.getPath('userData'), 'sitelead.sqlite'));
  service = new Service(store, noCredentials);
  store.transaction(()=>{for(const ref of store.list<{id:string;placeId?:string}>('source_refs'))if(ref.id.startsWith('google-lead:') && ref.placeId)service.registerGoogleLead(ref.placeId);});
  const credentialRoot = app.commandLine.hasSwitch('user-data-dir') ? app.getPath('userData') : join(app.getPath('appData'), 'Sitelead');
  const credential = new GoogleCredential(join(credentialRoot,'credentials'));
  const discovered = new Set<string>();
  const photoNames = new Map<string,string>();
  ipcMain.handle('sitelead:googleStatus', async event => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    return {configured:!!(await credential.get())};
  });
  ipcMain.handle('sitelead:googleSave', async (event, input:unknown) => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    await credential.save(input);
    return {configured:true};
  });
  ipcMain.handle('sitelead:discover', async (event, input: unknown) => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    const key = await credential.get();
    if (!key) throw new Error('Configure a chave do Google Places no menu Configurações.');
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Pesquisa inválida.');
    const result = await discover({...input, key});
    for (const place of result.results) {discovered.add(place.id);const name=place.photos[0]?.name;if(name)photoNames.set(place.id,name);}
    return result;
  });
  ipcMain.handle('sitelead:openGoogleAttribution', async (event,input:unknown) => {
    if(event.senderFrame!==event.sender.mainFrame||typeof input!=='string')throw new Error('Origem inválida.');
    let url:URL;try{url=new URL(input);}catch{throw new Error('Endereço inválido.');}
    if(url.protocol!=='https:'||url.username||url.password||!(url.hostname==='google.com'||url.hostname.endsWith('.google.com')||url.hostname==='maps.app.goo.gl'))throw new Error('Endereço não autorizado.');
    await shell.openExternal(url.href);
  });
  ipcMain.handle('sitelead:googleLeadDetails', async (event,id:unknown) => {
    if(event.senderFrame!==event.sender.mainFrame||typeof id!=='string')throw new Error('Origem inválida.');
    if(!store.get('source_refs','google-lead:'+id))throw new Error('Lead não cadastrado.');
    const key=await credential.get();if(!key)throw new Error('Configure a chave do Google Places.');
    const place = await fetchPlaceDetails(id,key);
    const name=place.photos[0]?.name;if(name)photoNames.set(id,name);
    return place;
  });
  ipcMain.handle('sitelead:googlePhoto', async (event,id:unknown) => {
    if (event.senderFrame !== event.sender.mainFrame || typeof id!=='string') throw new Error('Origem inválida.');
    const name=photoNames.get(id);if(!name)throw new Error('Foto não disponível para este estabelecimento.');
    const key=await credential.get();if(!key)throw new Error('Configure a chave do Google Places.');
    return fetchPlacePhoto(name,key);
  });
  ipcMain.handle('sitelead:registerGoogleLeads', (event, input:unknown) => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    if (!Array.isArray(input) || input.length<1 || input.length>60 || input.some(id=>typeof id!=='string' || !discovered.has(id))) throw new Error('Selecione resultados da pesquisa atual.');
    const ids=[...new Set(input as string[])];if(ids.some(id=>!/^[A-Za-z0-9_-]{1,200}$/.test(id)))throw new Error('Identificador Google inválido.');
    return store.transaction(()=>{let added=0;for(const id of ids){const refId='google-lead:'+id;if(!store.get('source_refs',refId)){store.put('source_refs',{id:refId,placeId:id,source:'Google Places',registeredAt:new Date().toISOString()});service.registerGoogleLead(id);added++;}}return {added,total:ids.length};});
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
    return { leads: store.list('leads'), niches: store.list('niches'), previews: store.list('previews'), proposals: store.list('proposals'), summary: service.summary(), googleLeadIds: store.list<{id:string;placeId?:string}>('source_refs').filter(ref=>ref.id.startsWith('google-lead:') && ref.placeId).map(ref=>ref.placeId!) };
  });
  ipcMain.handle('sitelead:createLead', (event, input: unknown) => {
    if (event.senderFrame !== event.sender.mainFrame) throw new Error('Origem inválida.');
    return service.createLead(input);
  });
  ipcMain.handle('sitelead:updateLead', (event, id: string, input: unknown) => {
    if (event.senderFrame !== event.sender.mainFrame || typeof id !== 'string') throw new Error('Origem inválida.');
    return service.updateLead(id, input);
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
