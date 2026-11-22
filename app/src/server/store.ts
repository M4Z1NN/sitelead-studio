import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { defaultNiches, defaults, now, type Settings } from '../domain';
export const tables=['leads','campaigns','niches','previews','proposals','messages','jobs','tasks','costs','audit','source_refs','ai_cache','search_history'] as const;
export type Table=typeof tables[number];
export class Store {
 db:DatabaseSync;
 constructor(public path:string){if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});this.db=new DatabaseSync(path);this.db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 this.db.exec('CREATE TABLE IF NOT EXISTS settings (id TEXT PRIMARY KEY, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS secrets (id TEXT PRIMARY KEY, value TEXT NOT NULL);');
 for(const table of tables){const fk=['previews','proposals','messages','tasks'].includes(table)?', lead_id TEXT GENERATED ALWAYS AS (json_extract(data, \'$.leadId\')) STORED REFERENCES leads(id) ON DELETE CASCADE':'';this.db.exec(`CREATE TABLE IF NOT EXISTS ${table} (id TEXT PRIMARY KEY, data TEXT NOT NULL CHECK(json_valid(data))${fk});`);}
 this.db.exec("CREATE UNIQUE INDEX IF NOT EXISTS lead_phone ON leads(json_extract(data,'$.phone')) WHERE json_extract(data,'$.phone') != ''; CREATE INDEX IF NOT EXISTS lead_city ON leads(json_extract(data,'$.city')); PRAGMA user_version=1;");
 if(!this.db.prepare('SELECT id FROM settings WHERE id=?').get('main'))this.saveSettings(defaults);
 if(!this.list('niches').length)defaultNiches.forEach(n=>this.put('niches',n));
 }
 list<T=Record<string,unknown>>(table:Table):T[]{return (this.db.prepare(`SELECT data FROM ${table} ORDER BY rowid DESC`).all() as {data:string}[]).map(r=>JSON.parse(r.data));}
 get<T>(table:Table,id:string):T|undefined{const r=this.db.prepare(`SELECT data FROM ${table} WHERE id=?`).get(id) as {data:string}|undefined;return r?JSON.parse(r.data):undefined;}
 put<T extends {id:string}>(table:Table,item:T){this.db.prepare(`INSERT INTO ${table}(id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data`).run(item.id,JSON.stringify(item));return item;}
 delete(table:Table,id:string){this.db.prepare(`DELETE FROM ${table} WHERE id=?`).run(id);}
 settings():Settings{return JSON.parse((this.db.prepare('SELECT data FROM settings WHERE id=?').get('main') as {data:string}).data);}
 saveSettings(s:Settings){this.db.prepare('INSERT INTO settings VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run('main',JSON.stringify(s));}
 transaction<T>(fn:()=>T){this.db.exec('BEGIN IMMEDIATE');try{const result=fn();this.db.exec('COMMIT');return result;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 audit(action:string,id:string,detail=''){this.put('audit',{id:randomUUID(),action,entityId:id,detail,createdAt:now()});}
 close(){this.db.close();}
}
