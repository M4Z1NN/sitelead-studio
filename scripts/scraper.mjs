import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const action=process.argv[2];
const commands={start:['up','-d'],stop:['stop'],logs:['logs','--tail','60']};
if(!commands[action])throw new Error('Use start, stop ou logs.');
const result=spawnSync('docker',['compose','-f','docker-compose.scraper.yml',...commands[action]],{cwd:fileURLToPath(new URL('../',import.meta.url)),stdio:'inherit'});
if(result.error||result.status!==0){console.error(result.error?.message||'Não foi possível operar o scraper. Inicie o Docker Desktop e tente novamente.');process.exit(result.status||1);}
