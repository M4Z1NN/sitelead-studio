import { safeStorage } from 'electron';
import { readFile, mkdir, writeFile, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export class GoogleCredential {
 private path:string;
 constructor(directory:string){this.path=join(directory,'google-places-key.enc');}
 async get():Promise<string>{
  let encrypted:Buffer;
  try{encrypted=await readFile(this.path);}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return '';throw new Error('Não foi possível ler a chave salva.');}
  if(!await safeStorage.isAsyncEncryptionAvailable())throw new Error('A proteção de credenciais do Windows não está disponível.');
  try {const decoded=await safeStorage.decryptStringAsync(encrypted);if(!decoded.result)throw new Error();return decoded.result;}
  catch {throw new Error('Não foi possível abrir a chave salva neste perfil do Windows. Ela não foi alterada.');}
 }
 async save(input:unknown):Promise<void>{
  if(typeof input!=='string'||!input.trim()||input.trim().length>300)throw new Error('Informe uma chave válida.');
  if(!await safeStorage.isAsyncEncryptionAvailable())throw new Error('A proteção de credenciais do Windows não está disponível.');
  const encrypted=await safeStorage.encryptStringAsync(input.trim());
  const directory=join(this.path,'..');await mkdir(directory,{recursive:true});
  const temporary=join(directory,`google-places-${randomUUID()}.tmp`);
  try{await writeFile(temporary,encrypted,{flag:'wx'});await rename(temporary,this.path);}
  catch{await unlink(temporary).catch(()=>{});throw new Error('Não foi possível salvar a chave. A configuração anterior foi preservada.');}
 }
}
