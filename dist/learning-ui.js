const profilePrefix=new URL('.',import.meta.url).pathname.match(/\/(reader2|reader3)\/$/)?.[0]||'';
import {chapterContent} from './chapter-content.js';
import {readAnswerNote} from './study-reading.js';
const learning=new Proxy({}, {get:(_,key)=>chapterContent.learning[key]});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const refsButton=(refs,label='对照原文')=>`<button class="learning-source" data-learning-source="${esc(refs[0])}">${label} ↗</button>`;
export function learningExtras(nodeId,{tour=false}={}){
 const covered=new Set(chapterContent.analysis.guides[nodeId]?.coveredNodes||[nodeId]);
 const examples=learning.deepReads.filter(e=>covered.has(e.nodeId)),checks=learning.checkpoints.filter(c=>covered.has(c.atNode)),bridges=learning.bridges.filter(b=>covered.has(b.atNode));
 const actions=[...examples.map(e=>`<button data-learning-example="${e.id}">深入读例子：${esc(e.title)} ↗</button>`),...checks.map(c=>`<button data-learning-check="${c.id}">想一想：${esc(c.question)} ↗</button>`)];
 if(tour){
  const bridge=bridges.map(b=>`<details class="learning-bridge"><summary>${esc(b.title)}</summary><p>${esc(b.explanation)}</p>${refsButton(b.refs)}</details>`).join('');
  return bridge+(actions.length?`<div class="learning-actions">${actions.join('')}</div>`:'');
 }
 const core=nodeId===chapterContent.analysis.nodes.find(n=>n.kind==='root')?.id?`<section class="learning-core"><h3>这一章主要讲什么</h3><p>${esc(learning.core.explanation)}</p><div class="learning-branch-list">${learning.branches.map(b=>`<button data-learning-jump="${b.nodeIds[0]}"><strong>${esc(b.title)}</strong><span>${esc(b.explanation)}</span></button>`).join('')}</div><details><summary>这句话的适用范围</summary><p>${esc(learning.core.scope)}</p>${refsButton(learning.core.refs)}</details></section>`:'';
 const concepts=learning.concepts.filter(c=>c.nodeIds.some(id=>covered.has(id)));
 return core+bridges.map(b=>`<section class="learning-bridge"><h3>${esc(b.title)}</h3><p>${esc(b.explanation)}</p><small>${b.origin==='explicit'?'原文明确转场':'依据原文的分析整理'}</small>${refsButton(b.refs)}</section>`).join('')+
 (actions.length?`<div class="learning-actions">${actions.join('')}</div>`:'')+
 (concepts.length?`<div class="learning-concepts">${concepts.map(c=>`<details><summary>${esc(c.title)}，这里是什么意思？</summary><p>${esc(c.explanation)}</p><small>${esc(c.misreading)}</small>${refsButton(c.refs)}</details>`).join('')}</div>`:'');
}
export function bindLearning({openOriginal,onJump}){
 const dialog=document.querySelector('#learning-dialog'),content=document.querySelector('#learning-content');
 let example=null,stage=0;
 function show(){if(!dialog.open)dialog.showModal();}
 function updateStage(){
  const item=example.stages[stage];if(!item)return;
  document.querySelector('#learning-stage-title').textContent=item.title;
  document.querySelector('#learning-stage-text').textContent=item.text;
  document.querySelector('#learning-stage-count').textContent=`${stage+1} / ${example.stages.length}`;
  document.querySelector('#learning-stage-prev').disabled=stage===0;
  document.querySelector('#learning-stage-next').disabled=stage===example.stages.length-1;
  content.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.stage)===stage)));
  content.querySelectorAll('[data-poem-token]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.poemToken===item.token)));
  document.querySelector('#learning-original').onclick=()=>openOriginal(item.refs[0]);
 }
 function openExample(id){
  example=learning.deepReads.find(e=>e.id===id);if(!example)return;stage=0;
  document.querySelector('#learning-title').textContent=example.title;
  document.querySelector('#learning-subtitle').textContent='先看书里写了什么，再看作者想说明什么';
  const media=example.type==='painting'?`<div><div class="learning-painting"><img src="${esc(example.image)}" alt="${esc(example.imageAlt)}"><div class="painting-markers">${example.stages.map((s,i)=>s.marker?`<button class="painting-marker" data-stage="${i}" style="left:${s.marker.x*100}%;top:${s.marker.y*100}%" aria-label="观看提示 ${i+1}：${esc(s.title)}">${i+1}</button>`:'').join('')}</div></div><button id="painting-overlay-toggle" aria-pressed="true">隐藏观看提示</button><p class="annotation-note">${esc(example.annotationNote)}</p></div>`:'';
  const tokens=example.type==='poem'?example.stages.map(s=>s.token).filter(Boolean):[];
  const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const verseParts=tokens.length?example.verse.split(new RegExp('('+tokens.map(escapeRegex).join('|')+')','g')):[];
  const poem=example.type==='poem'?`<div class="poem-reading"><small>本书所引诗句 · 以下按${esc(chapterContent.chapter.sourceAuthor)}的读法展开</small><p>${verseParts.map(word=>tokens.includes(word)?`<button data-poem-token="${esc(word)}">${esc(word)}</button>`:esc(word)).join('')}</p></div>`:'';
  content.innerHTML=`${poem}<div class="example-reading${media?' with-painting':''}">${media}<div class="example-explanation"><div class="learning-stage-tabs">${example.stages.map((s,i)=>`<button data-stage="${i}">${esc(s.title)}</button>`).join('')}</div><div class="learning-stage-copy"><small id="learning-stage-count"></small><h3 id="learning-stage-title"></h3><p id="learning-stage-text"></p></div><div class="learning-stage-controls"><button id="learning-stage-prev">上一步</button><button id="learning-stage-next">下一步</button></div><section class="example-takeaway"><h3>读到这里，抓住什么？</h3><p>${esc(example.takeaway)}</p></section><details class="example-limits"><summary>解释的归属与边界</summary><p>${esc(example.limit)}</p></details><button id="learning-original" class="learning-source">对照这一层的原文 ↗</button></div></div>`;
  content.querySelectorAll('[data-stage]').forEach(b=>b.addEventListener('click',()=>{stage=Number(b.dataset.stage);updateStage();}));
  content.querySelectorAll('[data-poem-token]').forEach(b=>b.addEventListener('click',()=>{const index=example.stages.findIndex(s=>s.token===b.dataset.poemToken);if(index>=0){stage=index;updateStage();}}));
  document.querySelector('#learning-stage-prev').onclick=()=>{if(stage>0){stage--;updateStage();}};
  document.querySelector('#learning-stage-next').onclick=()=>{if(stage<example.stages.length-1){stage++;updateStage();}};
  document.querySelector('#painting-overlay-toggle')?.addEventListener('click',e=>{
   const markers=content.querySelector('.painting-markers');markers.hidden=!markers.hidden;e.currentTarget.textContent=markers.hidden?'显示观看提示':'隐藏观看提示';e.currentTarget.setAttribute('aria-pressed',String(!markers.hidden));
  });
  updateStage();show();content.scrollTop=0;
 }
 function openCheckpoint(id){
  const check=learning.checkpoints.find(c=>c.id===id);if(!check)return;
  document.querySelector('#learning-title').textContent='试着讲给自己听';document.querySelector('#learning-subtitle').textContent='可以跳过，不自动评分；参考理解帮助你比较思路，不代表唯一答案。';
  const storageKey=`${profilePrefix}shumai.answer.${chapterContent.id}.r${chapterContent.revision}.${id}`;
  content.innerHTML=`<div class="checkpoint-reading"><h3>${esc(check.question)}</h3><label for="learning-answer">用自己的话记两句</label><textarea id="learning-answer" rows="4" placeholder="也可以先想一想，再展开参考理解。"></textarea><small id="learning-note-status">仅保存在当前浏览器，不上传。</small><details id="learning-reference"><summary>展开参考理解与关键点</summary><p>${esc(check.reference)}</p><ul>${check.keyPoints.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>${refsButton(check.refs)}</details><p class="checkpoint-note">能否复述、解释例子并找到原文，比记住措辞更重要。程序不会把你的回答记为“已经读懂”。</p></div>`;
  const answer=document.querySelector('#learning-answer');try{answer.value=readAnswerNote(chapterContent,id);}catch{}
  answer.addEventListener('input',()=>{try{localStorage.setItem(storageKey,answer.value);}catch{document.querySelector('#learning-note-status').textContent='当前浏览器无法保存笔记，请自行保留。';}});
  show();content.scrollTop=0;
 }
 document.querySelector('#learning-close').addEventListener('click',()=>dialog.close());
 document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.dataset.learningExample)openExample(button.dataset.learningExample);
  if(button.dataset.learningCheck)openCheckpoint(button.dataset.learningCheck);
  if(button.dataset.learningSource)openOriginal(button.dataset.learningSource);
  if(button.dataset.learningJump)onJump(button.dataset.learningJump);
 });
}
