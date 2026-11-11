import { randomUUID } from 'node:crypto';
import { Store } from './store';
import { now,type Job } from '../domain';
export class Queue {
 timer?:ReturnType<typeof setInterval>;busy=false;
 constructor(public store:Store,public run:(job:Job)=>Promise<string>){for(const j of store.list<Job>('jobs'))if(j.status==='running')store.put('jobs',{...j,status:'queued',error:'Retomado após encerramento inesperado.'});}
 add(kind:string,input:Record<string,unknown>){const job:Job={id:randomUUID(),kind,input,status:'queued',attempts:0,nextRun:now(),createdAt:now(),startedAt:'',finishedAt:'',error:'',output:'',progress:0};return this.store.put('jobs',job);}
 cancel(id:string){const j=this.store.get<Job>('jobs',id);if(j&&['queued','running','failed'].includes(j.status)){this.store.put('jobs',{...j,status:'cancelled',finishedAt:now()});}}
 async tick(){if(this.busy)return;const job=this.store.list<Job>('jobs').reverse().find(j=>j.status==='queued'&&j.nextRun<=now());if(!job)return;this.busy=true;this.store.put('jobs',{...job,status:'running',attempts:job.attempts+1,startedAt:now()});try{const output=await this.run(job);if(this.store.get<Job>('jobs',job.id)?.status!=='cancelled')this.store.put('jobs',{...job,attempts:job.attempts+1,status:'completed',progress:100,output,finishedAt:now(),startedAt:now(),error:''});}catch(e){if(this.store.get<Job>('jobs',job.id)?.status!=='cancelled'){const attempts=job.attempts+1;this.store.put('jobs',{...job,attempts,status:attempts<3?'queued':'failed',nextRun:new Date(Date.now()+2**attempts*1000).toISOString(),error:e instanceof Error?e.message.slice(0,300):'Falha na automação.',finishedAt:now()});}}finally{this.busy=false;}}
 start(){this.timer=setInterval(()=>void this.tick(),1000);}
 stop(){if(this.timer)clearInterval(this.timer);}
}
