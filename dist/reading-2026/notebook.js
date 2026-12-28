import {picker} from './douban.js';
const api=(id,path)=>new URL('../api/books/'+encodeURIComponent(id)+'/'+path,import.meta.url);
export const coverURL=book=>api(book.id,'cover?v='+book.cover).href;
async function request(url,method='GET',data){
  const response=await fetch(url,{method,cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'保存失败');
  return result;
}
function encode(blob){
  return new Promise((resolve,reject)=>{
    const file=new FileReader();
    file.onload=()=>resolve(file.result.split(',')[1]);
    file.onerror=()=>reject(Error('无法读取文件'));
    file.readAsDataURL(blob);
  });
}
export async function photo(file){
  if(!file)return;
  if(!file.type.startsWith('image/')||file.size>25000000)throw Error('请选择 25 MB 内的图片');
  const img=new Image();
  const url=URL.createObjectURL(file);
  try{
    img.src=url;await img.decode();
    const scale=Math.min(1,1080/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.87).split(',')[1];
  }catch{throw Error('无法读取这张图片，请换用 JPG 或 PNG')}
  finally{URL.revokeObjectURL(url)}
}
export const upload=(id,image)=>request(api(id,'cover'),'PUT',{image});
export function notebook(book,cover){
  const root=document.createElement('section');
  root.className='notebook';
  root.innerHTML=`
  <div class="nb-banner">
    <label class="nb-cover"><img hidden alt=""><span>选择封面</span><input type="file" accept="image/*" aria-label="选择封面"></label>
    <div><small>我的阅读笔记</small><h1></h1><span class="nb-author"></span></div>
  </div>
  <div class="nb-compose">
    <textarea aria-label="笔记内容" rows="5" maxlength="50000" placeholder="记下读到这里的想法，或录一段声音…"></textarea>
    <audio controls hidden></audio>
    <div class="nb-actions"><button class="shelf-button record">开始录音</button>
    <button class="shelf-button discard" hidden>清除录音</button>
    <button class="shelf-button cancel" hidden>取消编辑</button>
    <button class="shelf-button primary save">保存笔记</button></div>
    <div role="status" aria-live="polite"></div>
  </div>
  <h2>笔记记录</h2><div class="nb-log"></div>`;
  const $=s=>root.querySelector(s);
  const area=$('textarea'),record=$('.record'),preview=$('audio'),save=$('.save'),cancel=$('.cancel'),discard=$('.discard');
  const tell=text=>$('[role=status]').textContent=text;
  $('h1').textContent=book.title;
  $('.nb-author').textContent=book.author||'';
  function paint(src){
    if(!src)return;
    $('img').hidden=false;$('img').src=src;
    $('.nb-cover span').textContent='更换封面';
  }
  $('.nb-cover').dataset.title=book.title;
  paint(book.cover?coverURL(book):cover&&new URL(cover.file,import.meta.url).href);
  $('input').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      tell('正在上传封面…');
      const image=await photo(file);
      await upload(book.id,image);paint('data:image/jpeg;base64,'+image);tell('封面已保存');
    }catch(err){tell(err.message)}
    e.target.value='';
  };
  const panel=document.createElement('div');panel.className='db-panel';
  $('.nb-banner').after(panel);picker(panel,book,cover);
  const guide=document.querySelector('#guide');
  guide.before(root);
  if(book.hasGuide){
    const details=document.createElement('details');
    details.className='nb-guide';
    details.innerHTML='<summary>查看原有导读</summary>';
    guide.before(details);details.append(guide);
    if(location.hash||location.search.includes('guide=1'))details.open=true;
  }
  let recorder,stream,timer,audio,editing,busy=false;
  function clearAudio(){
    if(preview.src.startsWith('blob:'))URL.revokeObjectURL(preview.src);
    preview.removeAttribute('src');preview.hidden=true;discard.hidden=true;audio=null;
  }
  discard.onclick=()=>{clearAudio();record.hidden=false;tell('已清除录音')};
  function reset(){
    clearAudio();area.value='';editing=null;cancel.hidden=true;record.hidden=false;save.textContent='保存笔记';
  }
  cancel.onclick=reset;
  function release(){clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());stream=null}
  window.addEventListener('pagehide',release);
  window.addEventListener('beforeunload',e=>{
    if(area.value||audio||stream){e.preventDefault();e.returnValue=''}
  });
  record.onclick=async()=>{
    if(recorder?.state==='recording'){recorder.stop();return}
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return tell('此浏览器不支持录音，请使用新版 Safari 或 Chrome。');
    record.disabled=save.disabled=true;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const type=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
      recorder=new MediaRecorder(stream,{audioBitsPerSecond:64000,...(type?{mimeType:type}:{})});
      const chunks=[];
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onstop=()=>{
        release();save.disabled=false;record.textContent='开始录音';
        const blob=new Blob(chunks,{type:recorder.mimeType.split(';')[0]});
        if(!blob.size||blob.size>12000000)return tell('录音为空或过大，请缩短后再试。');
        clearAudio();audio=blob;preview.src=URL.createObjectURL(audio);
        preview.hidden=discard.hidden=false;record.hidden=true;
        tell('可先试听，再保存到书房。');
      };
      recorder.onerror=()=>{release();save.disabled=false;tell('录音中断，请检查麦克风')};
      recorder.start();record.disabled=false;
      const start=Date.now();
      function tick(){
        const sec=Math.floor((Date.now()-start)/1000);
        record.textContent='● 停止录音  '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
        if(sec>=600&&recorder.state==='recording')recorder.stop();
      }
      tick();timer=setInterval(tick,500);tell('录音中，最长 10 分钟');
    }catch{release();record.disabled=save.disabled=false;tell('无法录音，请允许浏览器访问麦克风。')}
  };
  const url=api(book.id,'notes');
  async function list(){
    const notes=await request(url);
    $('h2').textContent='笔记记录 · '+notes.length;
    $('.nb-log').replaceChildren(...notes.map(n=>{
      const entry=document.createElement('article');
      entry.innerHTML='<header><time></time><button>编辑</button><button>删除</button></header><p></p>';
      entry.querySelector('time').textContent=new Date(n.created).toLocaleString('zh-CN');
      entry.querySelector('p').textContent=n.body;
      if(n.mime){
        const player=document.createElement('audio');player.controls=true;player.preload='none';
        player.src=url+'/'+n.id;entry.append(player);
      }
      const [edit,del]=entry.querySelectorAll('button');
      edit.onclick=()=>{
        if(busy||save.disabled||audio||area.value.trim())return tell('请先保存当前笔记或清空输入框');
        editing=n;area.value=n.body;cancel.hidden=false;record.hidden=true;save.textContent='保存修改';area.focus();
      };
      del.onclick=async()=>{
        if(busy||!confirm('确定删除这条笔记及其录音？'))return;
        try{await request(url+'/'+n.id,'DELETE',{updated:n.updated});if(editing?.id===n.id)reset();await list();tell('已删除')}
        catch(e){tell(e.message)}
      };
      return entry;
    }));
  }
  save.onclick=async()=>{
    if(!area.value.trim()&&!audio&&!editing?.mime)return tell('请先写点文字或录一段声音。');
    busy=true;
    for(const el of [area,record,discard,cancel,save])el.disabled=true;
    tell('正在保存…');
    try{
      const data={body:area.value};
      if(audio){data.audio=await encode(audio);data.mime=audio.type}
      if(editing)await request(url+'/'+editing.id,'PATCH',{...data,updated:editing.updated});
      else await request(url,'POST',data);
      reset();tell('已保存到私人书房');await list();
    }catch(e){tell(e.message)}
    finally{busy=false;for(const el of [area,record,discard,cancel,save])el.disabled=false}
  };
  const reload=()=>list().catch(()=>tell('笔记读取失败，请刷新重试。'));
  window.addEventListener('focus',reload);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reload()});
  reload();
}
