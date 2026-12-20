import {merge,applyShelf} from './merge.js';
import {restoreArchive} from './universe/model.js';

const api = 'https://api.github.com/repos/fengxiaolong886/Readplan-private';
const tokenKey = 'shumai.github.session';
const cacheKey = 'shumai.private.state.v1';
const archiveKey = 'shumai-universe-v1';
const shelfKey = 'shumai.public.shelf.v1';
const empty = () => ({version:1,fields:{},questions:[]});
const token = sessionStorage.getItem(tokenKey) || localStorage.getItem(tokenKey);
const guestKey='shumai.guest.changes.v1';
export function guestChange(field,value) {
  const changes=JSON.parse(localStorage.getItem(guestKey)??'{}');
  changes[field]={at:Date.now(),value};
  localStorage.setItem(guestKey,JSON.stringify(changes));
}
const cached = () => JSON.parse(localStorage.getItem(cacheKey) || 'null') ?? empty();
const serialize = JSON.stringify;
const button = document.createElement('button');
button.className = 'sync-control';
button.textContent = token ? '正在同步…' : '连接 GitHub';
const nav = document.querySelector('.atlas-header nav, .topbar');
nav.append(button);
const dialog = document.createElement('dialog');
dialog.className = 'sync-dialog';
dialog.innerHTML = `<form method="dialog"><button aria-label="关闭" class="sync-close">×</button></form>
<h2>私人书库</h2><p>fengxiaolong886 / Readplan-private</p>
<section id="connect-info">
<p>使用 GitHub 细粒度令牌。仅选择 Readplan-private，将 Contents 设为 Read and write。每台设备单独创建，默认只在当前标签页保留令牌。</p>
<a target="_blank" rel="noopener noreferrer" href="https://github.com/settings/personal-access-tokens/new?name=Readplan&target_name=fengxiaolong886&contents=write">前往 GitHub 创建令牌 ↗</a>
<p><input type="password" autocomplete="off" aria-label="GitHub 细粒度令牌" placeholder="github_pat_…"></p>
<p>连接后，将合并本浏览器已有的书架、评分、研究问题和观点，并自动同步后续修改及阅读位置。精读自测草稿仅存本机。</p>
<label><input type="checkbox" id="remember-device" style="width:auto"> 在这台私人设备上记住令牌（浏览器本地保存）</label><p></p><button id="connect-cloud">连接并同步</button></section>
<section id="connected-info"><p>回到页面时及每分钟自动检查更新。未发出的修改会暂存在此设备，下次连接时重试。</p>
<button id="refresh-cloud">立即同步</button> <button id="disconnect-cloud">退出连接</button></section>
<p role="status"></p>`;
document.body.append(dialog);
const status = dialog.querySelector('[role=status]');
dialog.querySelector('#connect-info').hidden = !!token;
dialog.querySelector('#connected-info').hidden = !token;
button.onclick = () => dialog.showModal();
dialog.onclose = () => {dialog.querySelector('input').value='';};
function report(label,message) {
  button.textContent=label;
  status.textContent=message;
}
async function request(path, options={}, credential=token) {
  const response=await fetch(api+path,{
    ...options, cache:'no-store', redirect:'error', referrerPolicy:'no-referrer',
    headers:{Authorization:'Bearer '+credential, Accept:'application/vnd.github+json', ...options.headers},
    signal:AbortSignal.timeout(30000)
  });
  if (!response.ok) {
    const error = new Error([401,403,404].includes(response.status)
      ? '请检查令牌是否过期、仓库选择和 Contents 读写权限。' : 'GitHub 请求失败 '+response.status);
    error.status=response.status;
    throw error;
  }
  return response;
}
async function checkAccess(credential) {
  const repo = await (await request('',{},credential)).json();
  if (!repo.private || repo.full_name!=='fengxiaolong886/Readplan-private') throw Error('无法确认私人仓库，已停止同步。');
}
dialog.querySelector('#connect-cloud').onclick=async event=>{
  const input=dialog.querySelector('input');
  const credential=input.value.trim();
  if(!credential.startsWith('github_pat_')) {status.textContent='请使用 GitHub 细粒度令牌。';return;}
  event.target.disabled=true;
  try {
    await checkAccess(credential);
    await request('/contents/mobile/sync.json',{},credential);
    const storage=dialog.querySelector('#remember-device').checked?localStorage:sessionStorage;
    storage.setItem(tokenKey,credential);
    location.reload();
  } catch(error) {status.textContent=error.message;event.target.disabled=false;}
};
dialog.querySelector('#disconnect-cloud').onclick=()=>{
  sessionStorage.removeItem(tokenKey);
  localStorage.removeItem(tokenKey);
  location.replace('./index.html');
};
window.addEventListener('pageshow',event=>{
  if(event.persisted && (sessionStorage.getItem(tokenKey)||localStorage.getItem(tokenKey))!==token) location.reload();
});
export let connected=false;
let verified=false;
export async function asset(name) {
  if(!verified || !/^(reader|covers|images-[0-9]{2})$/.test(name)) return null;
  try {
    const response=await request('/contents/mobile/'+name+'.json',{headers:{Accept:'application/vnd.github.raw+json'}});
    return await response.json();
  } catch(error) {
    if(error.status!==404 || !name.startsWith('images-')) report('资料加载失败',error.message);
    return null;
  }
}
function migrate() {
  const local=empty();
  const saved=JSON.parse(localStorage.getItem(shelfKey) || 'null');
  if(saved) {
    for (const status of ['read','wishlist']) for(const book of saved[status]) {
      if(['map','river'].includes(book.id)) continue;
      if(!/^\d{2}$/.test(book.id)) {
        const {id,title,topic,author}=book;
        local.fields['book:'+id]={at:2,value:{id,title,topic,author}};
      }
      if(book.rating) local.fields['rating:'+book.id]={at:2,value:book.rating};
      const original=Number(book.id)<=83?'read':'wishlist';
      if(status!==original) local.fields['status:'+book.id]={at:2,value:status};
    }
  }
  const archive=localStorage.getItem(archiveKey);
  if(archive) local.questions=restoreArchive(JSON.parse(archive));
  return local;
}
export function privateShelf(seed) {
  const state=cached();
  const shelf=applyShelf(seed,state);
  shelf.lastBook=state.fields.lastBook?.value;
  return shelf;
}
export function archive() {return cached().questions;}
export function progress(id) {return cached().fields['position:'+id]?.value;}
let timer, running;
function save(patch) {
  const state=merge(cached(),patch);
  localStorage.setItem(cacheKey,serialize(state));
  report('待同步','修改已保存在此设备。');
  clearTimeout(timer);
  timer=setTimeout(sync,450);
}
export function change(field,value) {
  const previous=cached().fields[field];
  if(serialize(previous?.value)===serialize(value)) return;
  save({...empty(),fields:{[field]:{at:Math.max(Date.now(),(previous?.at??0)+1),value}}});
}
export function saveQuestions(questions) {save({...empty(),questions});}
function encode(text) {
  const bytes=new TextEncoder().encode(text);
  let binary='';
  for(let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
}
async function reconcile() {
  await checkAccess(token);
  const path='/contents/mobile/sync.json';
  for(let attempt=0;attempt<4;attempt++) {
    const file=await (await request(path)).json();
    verified=true;
    if(!file.content || !file.sha) throw Error('同步文件过大或无法读取，已保留本地修改。');
    const remote=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))));
    remote.questions=restoreArchive(remote);
    const local=cached();
    const combined=merge(remote,local);
    if(serialize(remote.fields)!==serialize(combined.fields) || serialize(remote.questions)!==serialize(combined.questions)) {
      try {
        await request(path,{method:'PUT',headers:{'Content-Type':'application/json'},
          body:serialize({message:'Sync reading changes',sha:file.sha,content:encode(serialize(combined))})});
      } catch(error) {
        if([409,422].includes(error.status)) continue;
        throw error;
      }
    }
    if(serialize(local)!==serialize(cached())) continue;
    if(serialize(local)!==serialize(combined)) {
      localStorage.setItem(cacheKey,serialize(combined));
      window.dispatchEvent(new Event('shumai-pulled'));
    }
    report('已同步','上次同步 '+new Date().toLocaleTimeString('zh-CN'));
    return;
  }
  throw Error('多台设备正在修改，稍后将重试。');
}
function sync() {
  if(!token || token!==(sessionStorage.getItem(tokenKey)||localStorage.getItem(tokenKey))) return;
  if(!running) running=reconcile().catch(error=>report('同步待重试',error.message)).finally(()=>{running=null;});
  return running;
}
dialog.querySelector('#refresh-cloud').onclick=sync;
if(token) {
  let migrationFailed=false;
  {
    try {
      const existing=localStorage.getItem(cacheKey)?cached():migrate();
      const archive=localStorage.getItem(archiveKey);
      const questions=archive?restoreArchive(JSON.parse(archive)):[];
      const changes=JSON.parse(localStorage.getItem(guestKey)??'{}');
      localStorage.setItem(cacheKey,serialize(merge(existing,{version:1,fields:changes,questions})));
      localStorage.removeItem(guestKey);
    }
    catch {migrationFailed=true;report('迁移失败','请先检查原书架与档案数据。');}
  }
  if(!migrationFailed) await sync();
  connected=verified;
  if (!connected) {
    dialog.querySelector('#refresh-cloud').onclick=()=>location.reload();
    report('重新连接',status.textContent+' 请检查网络或退出后重新授权。');
  }
  if (connected) {
    setInterval(()=>{if(!document.hidden) sync();},60000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden) sync();});
    window.addEventListener('online',sync);
    window.addEventListener('storage',event=>{if(event.key===tokenKey) location.reload();if(event.key===cacheKey) window.dispatchEvent(new Event('shumai-pulled'));});
  }
}
