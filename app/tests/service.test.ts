import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/server/store';
import { Service } from '../src/server/service';
const vault = {get:async()=>'',set:async()=>{},has:()=>false};

test('lead, demonstração e proposta persistem; duplicatas são recusadas', () => {
 const dir=mkdtempSync(join(tmpdir(),'sitelead-unit-'));
 let store:Store|undefined;
 try {
  const file=join(dir,'data.sqlite'); store=new Store(file); let service=new Service(store,vault);
  const input={name:'Barbearia Teste',city:'Campinas',state:'SP',niche:'niche-0',source:'Pesquisa independente',storageAllowed:true};
  const lead=service.createLead(input);
  assert.throws(()=>service.createLead(input),/já cadastrada/);
  assert.throws(()=>service.createLead({...input,name:'Outro',storageAllowed:false}));
  const preview=service.preview(lead.id); assert.equal(preview.published,false);
  assert.equal(service.preview(lead.id).id,preview.id);
  const proposal=service.proposal(lead.id,'Essencial'); assert.equal(proposal.price,497); assert.equal(proposal.approved,false);
  assert.equal(service.summary().leads,1);
  store.close(); store=new Store(file); service=new Service(store,vault);
  assert.equal(store.list('leads').length,1); assert.equal(store.list('previews').length,1); assert.equal(store.list('proposals').length,1);
  assert.equal(service.summary().proposals,1);
 } finally {store?.close();rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
});

test('campanha usa scraper sem chave nem reserva Places e preserva cancelamento',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sitelead-campaign-'));const store=new Store(join(dir,'test.sqlite'));
 const service=new Service(store,vault);const originalFetch=globalThis.fetch;let calls=0;
 try{
  globalThis.fetch=async(url,init)=>{calls++;assert.ok(String(url).startsWith('http://127.0.0.1:3211/'));if(init?.method==='POST')return Response.json({id:'campaign-job'});if(String(url).endsWith('/download'))return new Response('place_id,title,website\na,Empresa,\nb,Outra com site,https://example.org\n');return Response.json({Status:'ok'});};
  const campaign={id:'campaign-test',name:'Teste',city:'Campinas',state:'SP',niche:'niche-0',quantity:10,regions:[],approved:false,createdAt:new Date().toISOString(),coverage:'',found:0};
  store.put('campaigns',campaign);
  await service.providers.places(campaign);
  assert.equal(service.providers.results(campaign.id).length,1);
  assert.equal(store.list('costs').length,0);
  assert.match(store.get<any>('campaigns',campaign.id)?.coverage,/Scraper/);
  const before=calls;assert.match(await service.providers.places(campaign,()=>true),/cancelada/);assert.equal(calls,before);
 }finally{globalThis.fetch=originalFetch;service.queue.stop();store.close();rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});}
});
