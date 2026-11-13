import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discover, fetchPlacePhoto, parseCsv, scrapeKeywords, scraperStatus } from '../src/server/discovery';
const query={city:'Campinas',state:'SP',business:'barbearia'};
const csv='place_id,title,website,phone,address,thumbnail,link\r\na,"Sem site, teste",,(19) 99999-1234,"Rua A\nCentro",https://lh3.googleusercontent.com/photo,https://www.google.com/maps/place/a\r\nb,Com site,https://example.org,,,,\r\na,"Sem site, teste",,(19) 99999-1234,"Rua A\nCentro",,https://www.google.com/maps/place/a\r\nc,Outra empresa,,,,,\r\n';
test('jobs assíncronos: aguarda conclusão, lê CSV, filtra websites e elimina duplicatas sem chave',async()=>{
 let polls=0;
 const fake:typeof fetch=async(url,init)=>{
  assert.ok(String(url).startsWith('http://127.0.0.1:3211/'));
  assert.equal(new Headers(init?.headers).has('X-Goog-Api-Key'),false);
  if(init?.method==='POST'){const body=JSON.parse(String(init.body));assert.deepEqual(body.keywords,['barbearia em Campinas, SP, Brasil']);assert.equal(body.max_time,180);return Response.json({id:'test-job'},{status:201});}
  if(String(url).endsWith('/download')){assert.equal(polls,3);return new Response(csv);}
  return Response.json({Status:['pending','working','ok'][polls++]});
 };
 const result=await discover(query,fake,{pollMs:1});assert.equal(result.examined,3);assert.deepEqual(result.results.map(p=>p.id),['a','c']);assert.equal(result.results[0].name,'Sem site, teste');assert.equal(result.results[0].address,'Rua A\nCentro');assert.equal(result.results[0].city,'Campinas');
});
test('indisponibilidade, falha e timeout não viram lista vazia',async()=>{
 await assert.rejects(()=>discover(query,async()=>new Response('',{status:503})),/HTTP 503/);
 await assert.rejects(()=>discover(query,async()=>{throw new Error('offline');}),/Inicie o serviço local/);
 const failed:typeof fetch=async(_u,i)=>Response.json(i?.method==='POST'?{id:'job'}:{Status:'failed'});
 await assert.rejects(()=>discover(query,failed),/coleta falhou/);
 const pending:typeof fetch=async(_u,i)=>Response.json(i?.method==='POST'?{id:'job'}:{Status:'pending'});
 await assert.rejects(()=>discover(query,pending,{pollMs:1,timeoutMs:20}),/tempo limite/);
 const incompatible:typeof fetch=async(_u,i)=>Response.json(i?.method==='POST'?{id:'job'}:{status:'completed'});
 await assert.rejects(()=>discover(query,incompatible),/incompatível/);
});
test('CSV preserva aspas e rejeita respostas incompletas/incompatíveis',()=>{
 assert.equal(parseCsv('place_id,title,website\na,"Empresa ""A""",\n')[0].title,'Empresa "A"');
 assert.throws(()=>parseCsv('<html>erro</html>'),/incompatível/);
 assert.throws(()=>parseCsv('place_id,title,website\na,"truncado'),/incompleto/);
 assert.throws(()=>parseCsv('place_id,title,website\na,Nome'),/incompleta/);
 assert.deepEqual(parseCsv('place_id,title,website\n'),[]);
});
test('foto aceita apenas host Google autorizado, sem credencial ou redirecionamento',async()=>{
 await assert.rejects(()=>fetchPlacePhoto('http://127.0.0.1/private'),/não autorizado/);
 const fake:typeof fetch=async(_url,init)=>{assert.equal(init?.redirect,'error');assert.equal(init?.headers,undefined);return new Response('x',{headers:{'content-type':'image/png'}});};
 assert.match(await fetchPlacePhoto('https://lh3.googleusercontent.com/foto',fake),/^data:image\/png;base64,/);
});
test('status distingue servidor incorreto e job não aceita caminho arbitrário',async()=>{
 await assert.rejects(()=>scraperStatus(async()=>Response.json({not:'scraper'})),/incompatível/);
 await assert.rejects(()=>scrapeKeywords(['teste'],async()=>Response.json({id:'../../segredo'})),/inválido/);
});
