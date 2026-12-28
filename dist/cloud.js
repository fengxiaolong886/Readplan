import {merge} from './merge.js';
import {restoreArchive} from './universe/model.js';

export const local=true;
export let connected=false;
export let personal=false;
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
    personal=!!data.personal;
    if(personal && !connected){
      try{
      const cached=JSON.parse(localStorage.getItem('shumai.private.state.v1')||'null')??empty();
      const guest=JSON.parse(localStorage.getItem('shumai.guest.changes.v1')||'{}');
      const legacy=merge(cached,{...empty(),fields:guest});
      if(!localStorage.getItem('shumai.imported.v2') && (Object.keys(legacy.fields).length||legacy.questions.length)){
        const r=await fetch(new URL('./api/import',import.meta.url),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(legacy)});
        if(r.ok){
          localStorage.setItem('shumai.imported.v2','1');
          data.state=merge(data.state,legacy);
        }else indicator.dataset.warning='旧书架未导入';
      }
      }catch{indicator.dataset.warning='旧书架未导入'}
    }
    if(queued && localStorage.getItem(queueKey)===queued) localStorage.removeItem(queueKey);
    const previous=JSON.stringify(state);
    state=merge(data.state,pending());
    if(connected && JSON.stringify(state)!==previous) window.dispatchEvent(new Event('shumai-pulled'));
    connected=true;
    indicator.textContent=personal?(indicator.dataset.warning||'私人书房'):data.pending?'本机已保存 · 待同步':'GitHub 已同步';
    indicator.title=personal?'数据保存在私人服务器':data.lastSuccess?'上次同步 '+new Date(data.lastSuccess).toLocaleString():'等待连接 GitHub';
  } catch {indicator.textContent='待重试 · 请检查登录';}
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
    if(personal){
      const home=document.querySelector('#home-wishlist');
      if(home){
        const control=document.createElement('label');
        control.style.cssText='display:block;color:var(--muted);margin:2rem auto;font-size:14px;width:fit-content;cursor:pointer';
        control.textContent='从旧版书脉导入记录';
        const file=document.createElement('input');
        file.type='file';file.accept='.json';file.hidden=true;
        file.onchange=async()=>{
          try{
            const data=JSON.parse(await file.files[0].text());
            if(!confirm('按记录时间合并旧书架、评分及观点？'))return;
            const r=await fetch(new URL('./api/import',import.meta.url),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
            if(!r.ok)throw Error();
            location.reload();
          }catch{alert('导入失败，请使用旧版书脉导出的记录文件。')}
          finally{file.value=''}
        };
        control.append(file);document.querySelector('main').append(control);
      }
      const logout=document.createElement('button');
      logout.textContent='退出';logout.className='shelf-button';
      logout.style.cssText='font-size:13px;color:var(--accent);background:transparent;border:0;cursor:pointer';
      logout.onclick=async()=>{
        const r=await fetch(new URL('./api/logout',import.meta.url),{method:'POST'});
        if(r.ok)location.reload();
      };
      nav.append(logout);
      indicator.className='personal-status';
      nav.style.columnGap='10px';
      const hint=document.querySelector('#research-title + p');
      if(hint)hint.textContent='每次保存都会新增一版。档案保存在私人服务器，支持导出和导入备份。';
    }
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
