import {normalizeBookText} from './catalog.js';
const endpoint=new URL('../api/',import.meta.url);
export const subject=id=>'https://book.douban.com/subject/'+id+'/';
export const parse=value=>String(value||'').trim().match(/^(?:https:\/\/book\.douban\.com\/subject\/)?(\d{5,12})\/?(?:[?#].*)?$/)?.[1];
export async function post(path,data={}){
  const r=await fetch(new URL(path,endpoint),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const value=await r.json();
  if(!r.ok)throw Error(value.error||'请求未完成');
  return value;
}
export function choose(items,title,author){
  const matches=items.filter(i=>normalizeBookText(i.title)===normalizeBookText(title)&&
    (!author||normalizeBookText(i.author).includes(normalizeBookText(author))));
  return matches.length===1?matches[0].id:null;
}
export async function associate(book,id,replace=true){
  await post('books/'+book+'/douban',{id});
  if(!replace)return false;
  const {image}=await post('douban',{id}).catch(()=>({}));
  if(!image)return false;
  const r=await fetch(new URL('books/'+book+'/cover',endpoint),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({image})});
  return r.ok;
}
export function picker(parent,book,source){
  const box=document.createElement('details');
  box.className='db-box';
  box.innerHTML='<summary>关联豆瓣 · 查找封面</summary><div><input aria-label="豆瓣图书链接" placeholder="粘贴豆瓣读书链接或条目编号"><button type="button" class="shelf-button">按书名查找</button></div><section></section><small role="status"></small>';
  const input=box.querySelector('input'),results=box.querySelector('section'),status=box.querySelector('small');
  const linked=book?.douban||parse(source?.source)||({'24':'37885619','79':'4104794'})[book?.id];
  if(linked){
    input.value=subject(linked);
    const a=document.createElement('a');a.href=input.value;a.target='_blank';a.rel='noreferrer';a.textContent='豆瓣读书 ↗';
    parent.append(a);
  }
  box.querySelector('button').onclick=async()=>{
    const title=book?.title||document.querySelector('#book-title').value.trim();
    if(!title){status.textContent='请先填写书名';return}
    results.replaceChildren();status.textContent='正在查询…';
    try{
      const items=await post('douban',{title});
      status.textContent=items.length?'选择对应的作者和版本':'未查到候选，可粘贴豆瓣图书链接。';
      for(const item of items){
        const button=document.createElement('button');
        button.type='button';button.textContent=[item.title,item.author,item.year].filter(Boolean).join(' · ');
        button.onclick=()=>{input.value=subject(item.id);results.replaceChildren();status.textContent=book?'请点击保存关联':'加入待读时自动保存'};
        results.append(button);
      }
    }catch(e){status.textContent=e.message}
  };
  if(book){
    for(const replace of [false,true]){
      const save=document.createElement('button');save.className='shelf-button';save.textContent=replace?'关联并换封面':'保存关联';
      save.onclick=async()=>{
        const id=parse(input.value);
        if(!id){status.textContent='请填写有效的豆瓣图书链接';return}
        save.disabled=true;status.textContent='保存中…';
        try{
          const ok=await associate(book.id,id,replace);
          let a=parent.querySelector('a');
          if(!a){a=document.createElement('a');a.target='_blank';a.rel='noreferrer';a.textContent='豆瓣读书 ↗';parent.prepend(a)}
          a.href=subject(id);
          if(ok){
            const img=parent.closest('.notebook').querySelector('.nb-cover img');
            img.src=new URL('books/'+book.id+'/cover?v='+Date.now(),endpoint).href;img.hidden=false;
          }
          status.textContent=replace&&!ok?'链接已保存，暂未取得可用封面。':'已保存';
        }catch(e){status.textContent=e.message}
        finally{save.disabled=false}
      };
      box.append(save);
    }
  }
  parent.append(box);
  return input;
}
