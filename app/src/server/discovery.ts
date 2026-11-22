import { z } from 'zod';
import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

export const SCRAPER_BASE = 'http://127.0.0.1:3211';
const querySchema = z.object({city:z.string().trim().min(2).max(100),state:z.string().trim().regex(/^[a-zA-Z]{2}$/),business:z.string().trim().min(2).max(120)});
export type ScrapedPlace = {id:string;name:string;address:string;phone:string;website:string;sourceUrl:string;city:string;state:string;business:string;photos:{name:string;authorAttributions:{displayName:string}[]}[];attributions:string[]};
type Options = {depth?:number;pollMs?:number;timeoutMs?:number;signal?:AbortSignal};
async function call(path:string, fetcher:typeof fetch, signal:AbortSignal, init:RequestInit={}) {
 try {
  const response=await fetcher(SCRAPER_BASE+path,{...init,redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
  if(!response.ok)throw new Error(`Scraper retornou HTTP ${response.status}.`);
  return response;
 } catch(e) {
  if(signal.aborted)throw new Error('Pesquisa interrompida ou tempo limite atingido. O trabalho no scraper pode continuar até o limite configurado.');
  if(e instanceof Error && e.message.startsWith('Scraper retornou'))throw e;
  throw new Error('Não foi possível conectar ao Google Maps Scraper. Inicie o serviço local com npm run scraper:start.');
 }
}
async function boundedBytes(response:Response,limit:number) {
 const reader=response.body?.getReader();if(!reader)return Buffer.alloc(0);
 const chunks:Uint8Array[]=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit)throw new Error('Resultado do scraper excede o tamanho permitido. Reduza a pesquisa.');chunks.push(value);}}finally{await reader.cancel();}
 return Buffer.concat(chunks);
}
export function parseCsv(text:string):Record<string,string>[] {
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else if(quoted||field==='')quoted=!quoted;else throw new Error('CSV inválido do scraper.');}
  else if(!quoted&&(c===','||c==='\n')){row.push(field.replace(/\r$/,''));field='';if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[];}}
  else field+=c;
 }
 if(quoted)throw new Error('CSV incompleto do scraper.');
 if(field||row.length){row.push(field.replace(/\r$/,''));rows.push(row);}
 const headers=rows.shift()?.map(h=>h.replace(/^\uFEFF/,'').trim())??[];
 if(!headers.includes('title')||!headers.includes('website')||!headers.includes('place_id'))throw new Error('Formato de resultado incompatível com o scraper.');
 return rows.map(values=>{if(values.length!==headers.length)throw new Error('Linha CSV incompleta do scraper.');return Object.fromEntries(headers.map((h,i)=>[h,values[i]]));});
}
function mapsUrl(value:string){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(u.hostname==='google.com'||u.hostname.endsWith('.google.com'))?u.href:'';}catch{return '';}}
export function photoUrl(value:string){try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&(u.hostname==='googleusercontent.com'||u.hostname.endsWith('.googleusercontent.com')))return u.href;}catch{}return '';}
// Standalone web/ API, not the optional SaaS API. Fields follow the pinned upstream.
export async function scrapeKeywords(keywords:string[],fetcher:typeof fetch=fetch,options:Options={}):Promise<Record<string,string>[]> {
 const signal=AbortSignal.any([AbortSignal.timeout(options.timeoutMs??300000),...(options.signal?[options.signal]:[])]);
 const created=await (await call('/api/v1/jobs',fetcher,signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Sitelead',keywords,lang:'pt',zoom:15,depth:options.depth??3,max_time:180,email:false,extra_reviews:false})})).json() as {id?:string};
 if(!created.id||!/^[a-zA-Z0-9-]{1,100}$/.test(created.id))throw new Error('Identificador de trabalho inválido do scraper.');
 const path='/api/v1/jobs/'+encodeURIComponent(created.id);
 for(;;){
  const job=await (await call(path,fetcher,signal)).json() as {Status?:string};
  if(job.Status==='ok')break;
  if(job.Status==='failed')throw new Error('A coleta falhou no Google Maps Scraper. Consulte o serviço local e tente novamente.');
  if(!['pending','working'].includes(job.Status??''))throw new Error('Estado de trabalho incompatível com o scraper.');
  try{await delay(options.pollMs??1500,undefined,{signal});}catch{throw new Error('Pesquisa interrompida ou tempo limite atingido. O trabalho no scraper pode continuar até o limite configurado.');}
 }
 return parseCsv((await boundedBytes(await call(path+'/download',fetcher,signal),20*1024*1024)).toString('utf8'));
}
function normalize(rows:Record<string,string>[],query={city:'Não informada',state:'ZZ',business:'Negócio local'}) {
 const places=new Map<string,ScrapedPlace>();
 for(const r of rows){
  if(!r.title?.trim())continue;
  const sourceUrl=mapsUrl(r.link??'');
  const id=r.place_id?.trim()|| (r.cid?.trim()?'cid-'+r.cid.trim():sourceUrl?'url-'+createHash('sha256').update(sourceUrl).digest('hex'):'');
  if(!/^[A-Za-z0-9_-]{1,200}$/.test(id))continue;
  const photo=photoUrl(r.thumbnail??'');
  places.set(id,{id,name:r.title.trim().slice(0,180),address:(r.address??'').slice(0,2000),phone:(r.phone??'').slice(0,100),website:(r.website??'').trim(),sourceUrl,...query,photos:photo?[{name:photo,authorAttributions:[]}]:[],attributions:['Google Maps · coleta via Google Maps Scraper']});
 }
 return [...places.values()];
}
export async function discover(input:unknown,fetcher:typeof fetch=fetch,options:Options={}) {
 const q=querySchema.parse(input);q.state=q.state.toUpperCase();
 const places=normalize(await scrapeKeywords([`${q.business} em ${q.city}, ${q.state}, Brasil`],fetcher,options),q);
 return {query:q,results:places.filter(p=>!p.website),examined:places.length,pages:1,hasMore:false};
}
export async function fetchPlaceDetails(id:string,fetcher:typeof fetch=fetch,options:Options={}) {
 if(!/^[A-Za-z0-9_-]{1,200}$/.test(id)||id.startsWith('cid-')||id.startsWith('url-'))throw new Error('Refaça a busca por cidade para atualizar este estabelecimento.');
 const url='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(id)+'&query_place_id='+encodeURIComponent(id);
 const place=normalize(await scrapeKeywords([url],fetcher,options)).find(p=>p.id===id);
 if(!place)throw new Error('Estabelecimento não encontrado pelo scraper. Refaça a pesquisa por cidade.');
 return place;
}
export async function fetchPlacePhoto(url:string,fetcher:typeof fetch=fetch){
 const safe=photoUrl(url);if(!safe)throw new Error('Endereço de foto não autorizado.');
 const response=await fetcher(safe,{redirect:'error',signal:AbortSignal.timeout(15000)});
 const type=(response.headers.get('content-type')??'').split(';')[0];
 if(!response.ok||!['image/jpeg','image/png','image/webp'].includes(type))throw new Error('A foto não pôde ser carregada.');
 return `data:${type};base64,${(await boundedBytes(response,8*1024*1024)).toString('base64')}`;
}
export async function scraperStatus(fetcher:typeof fetch=fetch){
 const jobs=await (await call('/api/v1/jobs',fetcher,AbortSignal.timeout(5000))).json();
 if(jobs!==null&&!Array.isArray(jobs))throw new Error('Serviço incompatível: execute o Google Maps Scraper standalone.');
 return {configured:true};
}
