import { z } from 'zod';

const inputSchema = z.object({city:z.string().trim().min(2).max(100),state:z.string().trim().regex(/^[a-zA-Z]{2}$/),business:z.string().trim().min(2).max(120),key:z.string().trim().min(1).max(300)});
type Photo = {name?:string;authorAttributions?:{displayName?:string;uri?:string}[]};
type Place = {photos?:Photo[];id?:string;displayName?:{text?:string};formattedAddress?:string;websiteUri?:string;googleMapsUri?:string;nationalPhoneNumber?:string;attributions?:{provider?:string}[]};
export async function discover(input:unknown, fetcher:typeof fetch = fetch) {
 const q=inputSchema.parse(input); const places=new Map<string,Place>(); let token=''; let pages=0;
 do {
  const response=await fetcher('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':q.key,'X-Goog-FieldMask':'places.id,places.displayName,places.formattedAddress,places.websiteUri,places.googleMapsUri,places.nationalPhoneNumber,places.attributions,places.photos,nextPageToken'},body:JSON.stringify({textQuery:`${q.business} em ${q.city}, ${q.state.toUpperCase()}, Brasil`,languageCode:'pt-BR',regionCode:'BR',pageSize:20,...(token?{pageToken:token}:{})}),signal:AbortSignal.timeout(25000)});
  if(!response.ok) throw new Error(`Google Places retornou HTTP ${response.status}. Verifique chave, faturamento e API habilitada.`);
  const data=await response.json() as {places?:Place[];nextPageToken?:string}; pages++;
  for(const place of data.places??[]) if(place.id) places.set(place.id,place);
  token=data.nextPageToken??'';
 } while(token && pages<3);
 return {results:[...places.values()].filter(place=>!place.websiteUri).map(place=>({id:place.id!,name:place.displayName?.text??'Nome não informado',address:place.formattedAddress??'',phone:place.nationalPhoneNumber??'',photos:(place.photos??[]).filter(photo=>typeof photo.name==='string').slice(0,1),attributions:(place.attributions??[]).map(a=>a.provider).filter(Boolean)})), examined:places.size,pages,hasMore:!!token};
}

export async function fetchPlacePhoto(photoName:string,key:string,fetcher:typeof fetch=fetch){
 if(!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(photoName))throw new Error('Referência de fotografia inválida.');
 const meta=await fetcher(`https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=1024&skipHttpRedirect=true`,{headers:{'X-Goog-Api-Key':key},signal:AbortSignal.timeout(25000)});
 if(!meta.ok)throw new Error(`Não foi possível carregar a foto do Google (HTTP ${meta.status}).`);
 const data=await meta.json() as {photoUri?:string};
 let uri:URL;try{uri=new URL(data.photoUri??'');}catch{throw new Error('Endereço de foto inválido.');}
 if(uri.protocol!=='https:'||!(uri.hostname==='googleusercontent.com'||uri.hostname.endsWith('.googleusercontent.com'))||uri.username||uri.password)throw new Error('Endereço de foto não autorizado.');
 const image=await fetcher(uri.href,{redirect:'error',signal:AbortSignal.timeout(25000)});
 const type=(image.headers.get('content-type')??'').split(';')[0];
 if(!image.ok||!['image/jpeg','image/png','image/webp'].includes(type))throw new Error('A foto não pôde ser carregada.');
 const bytes=Buffer.from(await image.arrayBuffer());if(bytes.length>8*1024*1024)throw new Error('A foto excede o tamanho permitido.');
 return `data:${type};base64,${bytes.toString('base64')}`;
}

export async function fetchPlaceDetails(id:string,key:string,fetcher:typeof fetch=fetch){
 if(!/^[A-Za-z0-9_-]+$/.test(id))throw new Error('Identificador inválido.');
 const response=await fetcher(`https://places.googleapis.com/v1/places/${id}?languageCode=pt-BR`,{headers:{'X-Goog-Api-Key':key,'X-Goog-FieldMask':'id,displayName,formattedAddress,nationalPhoneNumber,attributions,photos'},signal:AbortSignal.timeout(25000)});
 if(!response.ok)throw new Error(`Não foi possível atualizar este lead (HTTP ${response.status}).`);
 const place=await response.json() as Place;
 return {id,name:place.displayName?.text??'Nome não informado',address:place.formattedAddress??'',phone:place.nationalPhoneNumber??'',photos:(place.photos??[]).filter(photo=>typeof photo.name==='string').slice(0,1),attributions:(place.attributions??[]).map(a=>a.provider).filter(Boolean)};
}
