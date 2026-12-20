import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {merge} from '../dist/merge.js';
import {restoreArchive} from '../dist/universe/model.js';

const repository='fengxiaolong886/Readplan-private';
const url='https://api.github.com/repos/'+repository;
async function credential() {
  const read=promisify(execFile);
  const operation=read('git',['credential','fill'],{
    env:{...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'}, timeout:15000,windowsHide:true
  });
  operation.child.stdin.end('protocol=https\nhost=github.com\nusername=fengxiaolong886\n\n');
  const {stdout}=await operation;
  const value=stdout.match(/^password=(.+)$/m)?.[1];
  if(!value) throw Error('GitHub authentication unavailable');
  return value;
}

export async function githubExchange(local) {
  const token=await credential();
  async function request(path,body) {
    const response=await fetch(url+path,{
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
      redirect:'error',signal:AbortSignal.timeout(25000),
      method:body?'PUT':'GET',body:body && JSON.stringify(body)
    });
    if(!response.ok) throw Object.assign(Error('GitHub '+response.status),{status:response.status});
    return response.json();
  }
  const repo=await request('');
  if(!repo.private || repo.full_name!==repository) throw Error('Private repository required');
  const path='/contents/mobile/sync.json';
  for(let retry=0;retry<3;retry++){
    const file=await request(path);
    if(!file.content || !file.sha) throw Error('Missing cloud state');
    const remote=JSON.parse(Buffer.from(file.content,'base64').toString('utf8'));
    remote.questions=restoreArchive(remote);
    const result=merge(remote,local);
    if(JSON.stringify(result.fields)===JSON.stringify(remote.fields) &&
       JSON.stringify(result.questions)===JSON.stringify(remote.questions)) return result;
    try {
      await request(path,{sha:file.sha,message:'Sync local reading changes',
        content:Buffer.from(JSON.stringify(result)).toString('base64')});
      return result;
    } catch(error) {
      if(![409,422].includes(error.status)) throw error;
    }
  }
  throw Error('Concurrent update');
}

export function startSync(store,exchange=githubExchange) {
  let running=false, requested=false, timer;
  const status={lastSuccess:null,pending:true};
  async function run() {
    if(running){ requested=true; return; }
    running=true;
    try {
      const remote=await exchange(await store.snapshot());
      await store.integrate(remote);
      status.lastSuccess=Date.now();
      status.pending=requested;
    } catch {
      status.pending=true;
    } finally {
      running=false;
      if(requested){requested=false; schedule();}
    }
  }
  function schedule() {
    status.pending=true;
    clearTimeout(timer);
    timer=setTimeout(run,650);
  }
  const interval=setInterval(run,60000);
  run();
  return {schedule,status,stop(){clearInterval(interval);clearTimeout(timer);}};
}
