import {merge} from './merge.js';
import {restoreArchive} from './universe/model.js';

export const local=true;
export let connected=false;
const queueKey='shumai.local.pending.v1';
const endpoint=new URL('./api/shelf/sync',import.meta.url);
const empty=()=>({version:1,fields:{},questions:[]});
const pending=()=>JSON.parse(localStorage.getItem(queueKey)??'null')??empty();
let state=empty();
let running=false;
const indicator=document.createElement('small');
indicator.style.cssText='color:var(--accent);white-space:nowrap;font-size:12px';
indicator.setAttribute('role','status');

export function progress(id){return state.fields['position:'+id]?.value;}
export function archive(){return state.questions;}

function enqueue(patch) {
  localStorage.setItem(queueKey,JSON.stringify(merge(pending(),patch)));
  state=merge(state,patch);
  void refresh();
}
export function change(field,value){
  const previous=state.fields[field];
  if(previous?.value===value) return;
  enqueue({...empty(),fields:{[field]:{at:Math.max(Date.now(),(previous?.at??0)+1),value}}});
}
export function saveQuestions(questions){enqueue({...empty(),questions});}

async function refresh(){
  if(running) return;
  running=true;
  try {
    const queued=localStorage.getItem(queueKey);
    const response=await fetch(endpoint,queued?{
      method:'POST',headers:{'Content-Type':'application/json'},body:queued
    }:{cache:'no-store'});
    if(!response.ok) throw Error();
    const data=await response.json();
    if(!data.enabled) return;
    if(queued && localStorage.getItem(queueKey)===queued) localStorage.removeItem(queueKey);
    const previous=JSON.stringify(state);
    state=merge(data.state,pending());
    if(connected && JSON.stringify(state)!==previous) window.dispatchEvent(new Event('shumai-pulled'));
    connected=true;
    indicator.textContent=data.pending?'本机已保存 · 待同步':'GitHub 已同步';
    indicator.title=data.lastSuccess?'上次同步 '+new Date(data.lastSuccess).toLocaleString():'等待连接 GitHub';
  } catch {indicator.textContent='本机待重试';}
  finally {running=false;}
}
await refresh();
if(connected){
  const nav=document.querySelector('.atlas-header nav');
  if(nav){
    nav.style.flexWrap='wrap';
    nav.style.rowGap='4px';
    nav.style.paddingBlock='8px';
    nav.append(indicator);
  }
  const legacy=localStorage.getItem('shumai-universe-v1');
  if(legacy && !localStorage.getItem('shumai.local.migrated')){
    try {
      saveQuestions(restoreArchive(JSON.parse(legacy)));
      localStorage.setItem('shumai.local.migrated','1');
    } catch {indicator.textContent='旧档案读取失败';}
  }
  setInterval(()=>{if(!document.hidden) void refresh();},5000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) void refresh();});
  window.addEventListener('shumai-written',()=>void refresh());
}
