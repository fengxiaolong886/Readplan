const profilePrefix=new URL('.',import.meta.url).pathname.match(/\/(reader2|reader3)\/$/)?.[0]||'';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const originLabel=origin=>origin==='explicit'?'原文明确说明':'据原文整理的解释';
export function readAnswerNote(pack,id){
 const key=`${profilePrefix}shumai.answer.${pack.id}.r${pack.revision}.${id}`;
 try{
  const value=localStorage.getItem(key);if(value!==null)return value;
  if(pack.id==='china-spirit-01'&&pack.revision===4)return localStorage.getItem(`${profilePrefix}shumai.answer.${pack.id}.r3.${id}`)||'';
 }catch{}
 return '';
}
export function createStudyReading(actions){
 const root=document.querySelector('#study-workspace'),mobile=matchMedia('(max-width:720px)');
 let pack=null,scene=null,blocks=[],currentEvidence=null;
 const $=selector=>root.querySelector(selector);
 const noteKey=id=>`${profilePrefix}shumai.study.${pack.id}.r${pack.revision}.${id}.doubt`;
 const getDoubt=id=>{try{return localStorage.getItem(noteKey(id))||'';}catch{return '';}};
 function syncSource(){
  const panel=$('#study-source-panel');if(!panel)return;
  $('#study-source-slot-mobile').append(panel);panel.open=!mobile.matches;
 }
 mobile.addEventListener('change',syncSource);
 function setSource(evidence,{reveal=false}={}){
  if(!pack)return;currentEvidence=evidence;
  const index=blocks.findIndex(b=>b.id===evidence.block),block=blocks[index];if(!block)return;
  const quote=esc(evidence.quote),text=esc(block.text);
  $('#study-source-label').textContent=`对照原文 · 第 ${Number(block.id.slice(-5))} 文本块`;
  $('#study-source-explanation').textContent=evidence.explanation;
  $('#study-source-origin').textContent=originLabel(evidence.origin)+' · 以下为许倬云原文';
  $('#study-source-text').dataset.block=block.id;
  $('#study-source-text').innerHTML=quote&&text.includes(quote)?text.replace(quote,'<mark>'+quote+'</mark>'):text;
  $('#study-context-copy').innerHTML=[blocks[index-1],blocks[index+1]].filter(Boolean).map((b,i)=>`<section><small>${i===0&&index>0?'前文':'后文'} · 文本块 ${Number(b.id.slice(-5))}</small><p>${esc(b.text)}</p><button data-study-original="${esc(b.id)}">在全章中阅读 ↗</button></section>`).join('');
  $('#study-context').open=false;
  $('#study-source-location').textContent=pack.source.href+' · EPUB位置，无纸书页码';
  root.querySelectorAll('[data-study-evidence]').forEach(b=>b.setAttribute('aria-pressed',String(scene.evidence[Number(b.dataset.studyEvidence)].block===block.id)));
  if(reveal&&mobile.matches){$('#study-source-panel').open=true;$('#study-source-panel').scrollIntoView({block:'nearest',behavior:'instant'});}
 }
 function setRelation(edge,evidence){
  $('#study-relation-explanation').hidden=false;
  $('#study-relation-explanation').innerHTML=`<strong>${esc(edge.type)} · ${originLabel(edge.origin)}</strong><p>${esc(edge.explanation)}</p>`;
  setSource(evidence,{reveal:true});
  if(!mobile.matches)$('#study-relation-explanation').scrollIntoView({block:'nearest',behavior:'instant'});
 }
 function render({pack:nextPack,sceneId,sourceBlocks,images=[]}){
  pack=nextPack;blocks=sourceBlocks;scene=pack.learning.studyRoute.scenes.find(s=>s.id===sceneId)||pack.learning.studyRoute.scenes[0];
  const route=pack.learning.studyRoute,g=pack.analysis.guides[scene.guideId],index=route.scenes.indexOf(scene);
  // These illustrations represent reading groups; the source-backed relationships remain in the 3D material view.
  const pictures={life:'<path d="M8 36h40M28 36V16M28 25C15 25 12 16 12 12c10 0 16 4 16 13Zm0-5c0-10 7-14 15-14 0 8-5 14-15 14Z"/><circle cx="45" cy="31" r="5"/>',poetry:'<path d="M10 10h29v32H10zM17 18h15M17 25h10M17 32h15M42 34l7-24 4 2-7 24-5 6Z"/>',painting:'<path d="M6 39l14-25 9 15 8-12 15 22ZM7 44h44M17 39l7-10M34 39l6-8"/><circle cx="39" cy="8" r="4"/>',recap:'<circle cx="28" cy="25" r="19"/><path d="M9 25h38M28 6c-13 12-13 26 0 38M28 6c13 12 13 26 0 38"/><circle cx="28" cy="25" r="4"/>'};
  const routeNames={life:['看天过日子','农事 · 节日 · 消寒帖'],poetry:['借景写感受','诗句里的时间与情景'],painting:['走进画里看','山水 · 长卷 · 移动观看'],recap:['回看人与自然','生活和诗画的共同点']};
  const mapRoute=document.querySelector('#study-map-route');
  mapRoute.innerHTML=`<div class="study-route-title">本章怎么往下讲 <small>分析整理的阅读分组，箭头表示阅读顺序</small></div><div class="study-route-stops">${route.scenes.map((s,i)=>`<button data-map-scene="${esc(s.id)}" aria-current="${s.id===scene.id?'step':'false'}"><svg viewBox="0 0 56 50" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4">${pictures[s.id]||''}</svg><span><small>0${i+1}</small><strong>${esc(routeNames[s.id]?.[0]||s.navLabel)}</strong></span><em>${esc(routeNames[s.id]?.[1]||s.question)}</em></button>`).join('')}</div>`;
  mapRoute.querySelectorAll('[data-map-scene]').forEach(b=>b.onclick=()=>actions.onSceneChange(b.dataset.mapScene));
  const checkpoint=pack.learning.checkpoints.find(c=>c.id===scene.checkpointId);
  const examples=pack.learning.deepReads.filter(e=>g.coveredNodes.includes(e.nodeId));
  const painting=examples.find(e=>e.type==='painting');
  const navigation=route.scenes.map((s,i)=>`<button data-study-scene="${esc(s.id)}" aria-current="${s.id===scene.id?'step':'false'}"><small>${i+1}</small>${esc(s.navLabel)}<span class="study-doubt-mark" ${getDoubt(s.id)?'':'hidden'}>有疑问</span></button>`).join('');
  const paragraphs=g.paragraphs.map((p,i)=>`<p class="study-paragraph">${esc(p.text)}</p>${i===0?'<div id="study-source-slot-mobile"></div>':''}`).join('');
  const helpGroups=[['词语或背景没懂',['term','background']],['联系没懂',['connection']],['我对解释有疑问',['objection']]].map(([label,kinds])=>{
   const items=scene.supports.filter(s=>kinds.includes(s.kind));
   return items.length?`<div class="study-help-group"><span>${label}</span>${items.map(s=>`<details data-study-support="${esc(s.id)}"><summary>${esc(s.prompt)}</summary>${s.paragraphs.map(p=>`<p>${esc(p.text)}</p><small>${originLabel(p.origin)}</small><button data-study-reference="${esc(p.refs[0])}">对照依据 ↗</button>`).join('')}</details>`).join('')}</div>`:'';
  }).join('');
  const check=checkpoint?`<section class="study-checkpoint"><h3>${scene.id==='recap'?'先用自己的话回述':'停一下，试着讲给自己听'}</h3><p>${esc(checkpoint.question)}</p><label for="study-answer">你的解释（可跳过，只保存在本浏览器）</label><textarea id="study-answer" rows="3" placeholder="不用照抄这页，可以用自己的话或举例。"></textarea><details id="study-reference"><summary>展开参考理解，与自己的解释比较</summary><p>${esc(checkpoint.reference)}</p><ul>${checkpoint.keyPoints.map(p=>`<li>${esc(p)}</li>`).join('')}</ul><button data-study-reference="${esc(checkpoint.refs[0])}">对照参考理解的原文 ↗</button></details><small>不会自动评分，也不会把写完或点完记为“已经读懂”。</small></section>`:'';
  root.innerHTML=`<div class="study-topbar"><span>中国文化的精神 / 第一章 · 阅读试点</span><div><button id="study-contents">目录</button><button id="study-map-home">回到图谱 ↑</button><button id="study-graph-toggle" aria-expanded="false">展开全部材料</button><button id="study-fullscreen">${document.querySelector('.is-fullscreen')?'退出全屏':'全屏阅读'}</button><a href="?book=china-spirit&view=classic">原版对照 ↗</a></div></div>
   <header class="study-entry"><span>这一章要弄明白的问题</span><h1 id="study-entry-question">${esc(route.entryQuestion)}</h1></header>
   <nav class="study-scene-nav" aria-label="第一章阅读内容">${navigation}</nav>
   <div class="study-grid"><article id="study-body" tabindex="-1"><span class="study-section-label">${esc(g.title)}</span><h2 id="study-scene-question">${esc(scene.question)}</h2>${paragraphs}
    ${painting?`<figure class="study-painting"><img id="study-painting" src="${esc(painting.image)}" alt="${esc(painting.imageAlt)}"><figcaption>《早春图》· 原书插图，观看提示可按需展开</figcaption></figure>`:''}
    <section class="study-reasoning"><h3>这些材料怎样联系起来</h3>${scene.reasoning.map(p=>`<p>${esc(p.text)}</p><small>${originLabel(p.origin)}</small>`).join('')}</section>
    <div class="study-evidence-actions"><span>核对这些解释</span>${scene.evidence.map((e,i)=>`<button data-study-evidence="${i}" aria-pressed="${i===0}">原文 ${Number(e.block.slice(-5))}</button>`).join('')}</div>
    <div class="study-relations"><span>在图谱中看联系</span>${scene.edgeIndices.map(i=>`<button data-study-relation="${i}">${esc(pack.analysis.edges[i].type)} ↗</button>`).join('')}</div><aside id="study-relation-explanation" hidden></aside>
    ${helpGroups?`<section class="study-help"><h3>如果这里还没弄明白</h3>${helpGroups}</section>`:''}
    ${examples.length?`<div class="study-deep-links">${examples.map(e=>`<button data-learning-example="${esc(e.id)}">${e.type==='painting'?'看原图与观看提示':'再细看这个例子'}：${esc(e.title)} ↗</button>`).join('')}</div>`:''}
    ${check}<section class="study-doubt"><label for="study-doubt">这里还有什么没弄明白？</label><textarea id="study-doubt" rows="2" placeholder="可选。写下疑问，之后从上方带标记的内容回来。"></textarea><small id="study-save-state">疑问按本段保存在当前浏览器，不上传、不计为掌握。</small></section>
   </article><div id="study-source-slot"><details id="study-source-panel" class="study-source-panel"><summary id="study-source-label"></summary><div class="study-source-inner"><p id="study-source-explanation"></p><small id="study-source-origin"></small><blockquote id="study-source-text"></blockquote><details id="study-context"><summary>继续读前后文</summary><div id="study-context-copy"></div></details><button id="study-open-original">在完整原文中阅读 ↗</button><small id="study-source-location"></small></div></details></div></div>
   <footer class="study-footer"><span>原文、作者解释与分析整理分开阅读</span><button id="study-prev" ${index===0?'disabled':''}>上一段</button><button id="study-next" ${index===route.scenes.length-1?'disabled':''}>下一段</button></footer>`;
  root.dataset.scene=scene.id;root.hidden=false;
  root.querySelectorAll('[data-study-scene]').forEach(b=>b.onclick=()=>actions.onSceneChange(b.dataset.studyScene));
  $('#study-prev').onclick=()=>actions.onSceneChange(route.scenes[index-1].id);$('#study-next').onclick=()=>actions.onSceneChange(route.scenes[index+1].id);
  $('#study-graph-toggle').onclick=actions.onGraphToggle;$('#study-fullscreen').onclick=actions.onFullscreen;$('#study-contents').onclick=actions.onContents;
  $('#study-map-home').onclick=()=>document.querySelector('#study-map-heading').scrollIntoView({block:'start',behavior:'instant'});
  $('#study-doubt').value=getDoubt(scene.id);$('#study-doubt').oninput=e=>{
   try{localStorage.setItem(noteKey(scene.id),e.target.value);$(`[data-study-scene="${scene.id}"] .study-doubt-mark`).hidden=!e.target.value.trim();$('#study-save-state').textContent=e.target.value.trim()?'已在本机记下，可从上方“有疑问”的内容回来。':'疑问按本段保存在当前浏览器，不上传、不计为掌握。';}catch{$('#study-save-state').textContent='本浏览器无法保存，请自行保留。';}
  };
  if(checkpoint){$('#study-answer').value=readAnswerNote(pack,checkpoint.id);$('#study-answer').oninput=e=>{try{localStorage.setItem(`${profilePrefix}shumai.answer.${pack.id}.r${pack.revision}.${checkpoint.id}`,e.target.value);}catch{$('#study-save-state').textContent='本浏览器无法保存，请自行保留回答。';}};}
  root.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.studyEvidence!==undefined)setSource(scene.evidence[Number(b.dataset.studyEvidence)],{reveal:true});
   if(b.dataset.studyRelation!==undefined)actions.onRelationSelect(Number(b.dataset.studyRelation));
   const block=b.dataset.studyOriginal||b.dataset.studyReference;if(block)actions.onOpenOriginal(block);
  };
  $('#study-open-original').onclick=()=>actions.onOpenOriginal(currentEvidence.block,currentEvidence.quote);
  syncSource();setSource(scene.evidence[0]);$('#study-body').scrollTop=0;
 }
 new MutationObserver(()=>{const b=$('#study-fullscreen');if(b)b.textContent=document.querySelector('.is-fullscreen')?'退出全屏':'全屏阅读';}).observe(document.querySelector('.reading-layout'),{attributes:true,attributeFilter:['class']});
 return {render,hide(){root.hidden=true;pack=null;scene=null;},setSource,setRelation,setGraphOpen(value){const b=$('#study-graph-toggle');if(b){b.textContent=value?'回到主要内容':'展开全部材料';b.setAttribute('aria-expanded',String(value));}}};
}
