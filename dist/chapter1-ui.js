import {chapter1} from './chapter1.js';
import {learningExtras} from './learning-ui.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function chapterDetail(node,edges=chapter1.edges){
 const related=edges.map((e,i)=>({...e,index:i})).filter(e=>e.from===node.id||e.to===node.id);
 return `<div class="detail-kind">${chapter1.label}精读 · ${esc(node.nature)}</div>${chapter1.bookId==='tianxia'?`<p class="book-unit-source">本篇署名与角色：${esc(chapter1.sourceAuthor)} · 原文年代的陈述，待复核</p>`:''}<h2 class="detail-title">${esc(node.title)}</h2><p class="detail-intro">${esc(node.body)}</p>
 ${learningExtras(node.id)}<div class="detail-block"><h3>作者为什么写这些</h3><p>${esc(node.reason)}</p></div>
 <div class="detail-block"><h3>原文依据</h3>${node.evidence.map(e=>`<div class="chapter-evidence"><blockquote>${esc(e.quote)}</blockquote><button data-read="${e.block}">第 ${Number(e.block.slice(-5))} 文本块 · 原文与上下文 ↗</button></div>`).join('')}</div>
 <div class="detail-block"><h3>关系依据</h3><div class="relation-list">${related.map(e=>{const other=chapter1.nodes.find(n=>n.id===(e.from===node.id?e.to:e.from));return `<div class="chapter-relation"><button data-select="${other.id}"><span>${esc(other.title)}</span><small>${esc(e.type)} ${e.from===node.id?'↗':'↙'}</small></button><button class="edge-evidence" data-edge="${e.index}">${e.origin==='explicit'?'实线 · 原文明确展开':'虚线 · 分析整理'} · 查看依据</button></div>`;}).join('')}</div></div>
 <div class="status-note"><strong>理解边界</strong>${esc(node.limit)}</div><button class="detail-link" data-read="${node.evidence[0]?.block||node.blocks[0]}">阅读本段所在原文 ↗</button>`;
}
let activeIds=[],activeQuote='';
function sourceRole(block){
 if(chapter1.number!==1||(chapter1.bookId||'china-spirit')!=='china-spirit'){
  if(chapter1.sourceRoles?.[block.id])return chapter1.sourceRoles[block.id];
  if(block.kind.startsWith('h'))return '原书标题';
  if(chapter1.images.some(i=>i.before===block.id&&i.caption===block.text))return '原书图注';
  return chapter1.bookId==='tianxia'?'本篇原文 · '+chapter1.sourceAuthor+'（引语及提问归属见上下文）':'本章原文 · 含作者叙述与书内引文（请结合上下文辨别）';
 }
 const n=Number(block.id.slice(-5));
 if([18,19,48].includes(n))return '原书图注';
 if(block.kind.startsWith('h'))return '原书标题';
 if([5,6].includes(n))return '书内引文 · 《礼记·月令》';
 if([8,9,10].includes(n))return '书内引文 · 《诗经·七月》';
 if([28,29,31,32,34,35,37,38].includes(n))return '书内引文 · 《二十四诗品》';
 return '作者正文 · 含解释与内嵌引文';
}
function reader(){return document.querySelector('#reader-dialog');}
function renderReader(){
 document.querySelector('#reader-title').textContent=chapter1.label+' · '+chapter1.title;
 const highlighted=new Set(activeIds);
 document.querySelector('#reader-content').innerHTML=chapter1.blocks.map(b=>{
  const images=chapter1.images.filter(i=>i.before===b.id);
  let text=esc(b.text);
  if(activeQuote&&highlighted.has(b.id)&&b.text.includes(activeQuote))text=text.replace(esc(activeQuote),'<mark>'+esc(activeQuote)+'</mark>');
  const heading=b.kind.startsWith('h');
  return `${images.map(image=>`<figure><img src="${esc(image.url)}" alt="${esc(image.caption)}" loading="lazy"><figcaption>${esc(image.caption)} · 原书插图</figcaption></figure>`).join('')}<article class="source-paragraph${highlighted.has(b.id)?' is-target':''}${heading?' is-heading':''}" id="read-${b.id}" data-block="${b.id}" ${highlighted.has(b.id)?'aria-current="true"':''}><small>文本块 ${Number(b.id.slice(-5))} · ${sourceRole(b)}</small><p>${text}</p></article>`;
 }).join('');
 const block=chapter1.blocks.find(b=>b.id===activeIds[0]);
 document.querySelector('#reader-location').textContent=block?`${chapter1.label} · 文本块 ${Number(block.id.slice(-5))} / ${chapter1.blocks.length} · 本 EPUB 定位，无纸书页码`:chapter1.label+' · '+chapter1.blocks.length+' 个原文文本块';
 document.querySelector('#reader-source').textContent=`${chapter1.source.file} · ${chapter1.source.href} · SHA-256 ${chapter1.source.sha256.slice(0,16)}…`;
 const index=chapter1.blocks.indexOf(block);
 document.querySelector('#reader-prev').disabled=index<=0;
 document.querySelector('#reader-next').disabled=index<0||index>=chapter1.blocks.length-1;
 requestAnimationFrame(()=>document.getElementById('read-'+activeIds[0])?.scrollIntoView({block:'center',behavior:'instant'}));
}
export function openOriginal(id,quote=''){
 activeIds=[id];activeQuote=quote;
 document.querySelector('#reader-relation').hidden=true;
 if(!reader().open)reader().showModal();renderReader();
}
export function openRelation(index,edges=chapter1.edges){
 const edge=edges[index];if(!edge)return;
 activeIds=edge.evidence;activeQuote='';
 const note=document.querySelector('#reader-relation');note.hidden=false;
 const from=chapter1.nodes.find(n=>n.id===edge.from),to=chapter1.nodes.find(n=>n.id===edge.to);
 note.innerHTML=`<strong>${esc(from.title)} → ${esc(to.title)}</strong><small>${edge.origin==='explicit'?'原文明确展开':'分析整理'} · ${esc(edge.type)}</small><p>${esc(edge.explanation)}</p><span>下方高亮的是建立这条联系所依据的段落，可继续阅读前后文。</span>`;
 if(!reader().open)reader().showModal();renderReader();
}
export function bindChapterReader(){
 document.querySelector('#reader-close').addEventListener('click',()=>reader().close());
 for(const [selector,step] of [['#reader-prev',-1],['#reader-next',1]])document.querySelector(selector).addEventListener('click',()=>{
  const index=chapter1.blocks.findIndex(b=>b.id===activeIds[0]);const block=chapter1.blocks[index+step];if(block)openOriginal(block.id);
 });
}
