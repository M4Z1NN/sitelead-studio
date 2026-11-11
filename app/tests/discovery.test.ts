import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discover, fetchPlacePhoto } from '../src/server/discovery';
const query={city:'Campinas',state:'SP',business:'barbearia',key:'test'};
test('busca páginas e retorna somente estabelecimentos sem site, sem duplicar', async()=>{
 let count=0;const fake:typeof fetch=async (_url,init)=>{count++;const body=JSON.parse(String(init?.body));if(count===2)assert.equal(body.pageToken,'next');return new Response(JSON.stringify(count===1?{places:[{id:'a',displayName:{text:'Sem site'}},{id:'b',websiteUri:'https://exemplo.org'}],nextPageToken:'next'}:{places:[{id:'a',displayName:{text:'Sem site'}},{id:'c',nationalPhoneNumber:'123'}]}),{status:200});};
 const result=await discover(query,fake);assert.equal(count,2);assert.equal(result.examined,3);assert.deepEqual(result.results.map(r=>r.id),['a','c']);assert.equal(result.results[1].phone,'123');
});
test('erro do Google não é confundido com lista vazia',async()=>{const fake:typeof fetch=async()=>new Response('',{status:403});await assert.rejects(()=>discover(query,fake),/HTTP 403/);});

test('foto rejeita destino externo e não encaminha chave para imagem',async()=>{
 const bad:typeof fetch=async()=>new Response(JSON.stringify({photoUri:'https://evil.example/photo'}),{status:200});
 await assert.rejects(()=>fetchPlacePhoto('places/a/photos/b','test',bad),/não autorizado/);
 let calls=0;const ok:typeof fetch=async (_url,init)=>{calls++;if(calls===1)return new Response(JSON.stringify({photoUri:'https://lh3.googleusercontent.com/foto'}),{status:200});assert.equal(new Headers(init?.headers).has('X-Goog-Api-Key'),false);return new Response('x',{status:200,headers:{'content-type':'image/png'}});};
 assert.match(await fetchPlacePhoto('places/a/photos/b','test',ok),/^data:image\/png;base64,/);
});
