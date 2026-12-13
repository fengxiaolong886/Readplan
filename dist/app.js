import * as cloud from './cloud.js';
import * as legacy from './book.js';
import {makeBookModel} from './library-model.js';
let {book,chapters,groups,sources,argumentsData,graphSpecs,tour}=legacy;
import {chapter1,chapter1Spec,chapter1OrderSpec,activateChapter} from './chapter1.js';
import {chapterDetail,openOriginal,openRelation,bindChapterReader} from './chapter1-ui.js';
import {initWorkspaceLayout} from './workspace-layout.js';
import {chapter1Guides} from './chapter1-guides.js';
import {chapterContent,activeBookId} from './chapter-content.js';
import {libraryBooks,libraryPackages,librarySources} from './chapter-registry.js';
let chapterPackages=libraryPackages['china-spirit'];
book={...book,id:'china-spirit'};
import {learningExtras,bindLearning} from './learning-ui.js';
import {initTourResize} from './tour-resize.js';
import {createStudyReading} from './study-reading.js';
graphSpecs.firstchapter=chapter1Spec;
for(const c of chapters){
 const p=chapterPackages.find(p=>p.chapter.number===c.number);
 if(p)Object.assign(c,{question:p.learning.core.question,role:p.learning.core.explanation,check:p.learning.core.scope,status:'原文精读 AI 初稿 · 待人工复核'});
}

const $=s=>document.querySelector(s);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={mode:'firstchapter',selected:'c1-root',tourIndex:-1,tourScope:'chapter1',graph:null,studyEnabled:false,studySceneId:null};
const activeTour=()=>state.tourScope==='chapter1'?chapter1.tour:tour;
const layout=initWorkspaceLayout({onGuide:()=>$('#tour-start').click()});
const isPilotChapter=()=>Boolean(chapterContent.learning.studyRoute)&&new URL(location.href).searchParams.get('view')!=='classic';
let studyMaterials=false;
const studyView=createStudyReading({onSceneChange:id=>showStudyScene(id),onRelationSelect:index=>focusStudyRelation(index),onOpenOriginal:openOriginal,onGraphToggle:()=>toggleStudyGraph(),onFullscreen:()=>$('#fullscreen-button').click(),onContents:()=>{
 const root=$('.reading-layout');
 if(layout.isFullscreen()){const open=!root.classList.contains('study-contents-open');root.classList.toggle('study-contents-open',open);if(open)layout.showContents();}
 else if(matchMedia('(max-width:1000px)').matches){const open=$('#sidebar').classList.toggle('open');$('#menu-button').setAttribute('aria-expanded',String(open));}
 else if(document.body.classList.contains('sidebar-collapsed'))$('#sidebar-toggle').click();
}});
function hideStudy(){
 studyMaterials=false;$('#study-map-heading').hidden=true;$('#study-map-route').hidden=true;
 state.studyEnabled=false;state.studySceneId=null;studyView.hide();state.graph?.clearReadingFocus();document.body.classList.remove('study-active','study-graph-open');$('.reading-layout').classList.remove('study-contents-open');
}
function showStudyScene(id){
 const route=chapterContent.learning.studyRoute;if(!route)return;
 const scene=route.scenes.find(s=>s.id===id)||route.scenes[0];
 endTour();state.studyEnabled=true;state.studySceneId=scene.id;state.selected=scene.guideId;
 document.body.classList.add('study-active','study-graph-open');state.graph?.clearReadingFocus();
 $('#study-map-heading').hidden=false;$('#study-map-route').hidden=false;
 graphSpecs.firstchapter=studyMaterials?chapter1OrderSpec:chapter1Spec;state.graph?.setSpec(graphSpecs.firstchapter,scene.guideId);
 studyView.render({pack:chapterContent,sceneId:scene.id,sourceBlocks:chapter1.blocks,images:chapter1.images});renderChapterList($('#search').value);
 studyView.setGraphOpen(studyMaterials);
 if(matchMedia('(max-width:720px)').matches)(state.graph?$('#study-workspace'):$('#study-map-heading')).scrollIntoView({block:'start',behavior:'instant'});
}
function toggleStudyGraph(force){
 studyMaterials=typeof force==='boolean'?force:!studyMaterials;studyView.setGraphOpen(studyMaterials);
 graphSpecs.firstchapter=studyMaterials?chapter1OrderSpec:chapter1Spec;
 state.graph?.setSpec(graphSpecs.firstchapter,state.selected);state.graph?.reset(true);
}
function focusStudyRelation(index){
 const edge=chapter1.edges[index];if(!edge)return;
 toggleStudyGraph(true);state.graph?.select(edge.to,false);state.graph?.setReadingFocus({nodeIds:[edge.from,edge.to],edgeIndices:[index]});state.graph?.focus(edge.to);
 const scene=chapterContent.learning.studyRoute.scenes.find(s=>s.id===state.studySceneId);
 const evidence=scene.evidence.find(e=>edge.evidence.includes(e.block))||{block:edge.evidence[0],quote:chapter1.blocks.find(b=>b.id===edge.evidence[0]).text,explanation:edge.explanation,origin:edge.origin};
 studyView.setRelation(edge,evidence);
}

let toastTimeout;
function notify(text){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>{$('#toast').hidden=true;},2600);}
function sourceBox(sourceId,location,quote){
  const s=sources[sourceId];if(!s)return '';
  return `<div class="detail-source"><small>${escape(s.kind)}</small>${quote?`<blockquote>“${escape(quote)}”</blockquote>`:''}<p>${escape(location||s.location)}</p><a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">查看来源网页 ↗</a></div>`;
}
function relations(id){
  const edges=graphSpecs[state.mode].edges.filter(e=>e.from===id||e.to===id);
  if(!edges.length)return '';
  return `<div class="detail-block"><h3>相连的思路</h3><div class="relation-list">${edges.map(e=>{const other=e.from===id?e.to:e.from;const n=graphSpecs[state.mode].nodes.find(n=>n.id===other);return `<button data-select="${other}"><span>${escape(n.title)}</span><small>${escape(e.type)} ${e.from===id?'↗':'↙'}</small></button>`;}).join('')}</div></div>`;
}
function openBook(bookId){
 const info=libraryBooks[bookId];if(!info)throw new Error('Unknown book '+bookId);
 if(!libraryPackages[bookId]?.length){notify('这本书正在制作，请稍后刷新');$('#book-select').value=activeBookId;return;}
 endTour();for(const d of document.querySelectorAll('dialog[open]'))d.close();
 chapterPackages=libraryPackages[bookId];
 if(bookId==='china-spirit')({book,chapters,groups,sources,argumentsData,graphSpecs,tour}=legacy);
 else ({book,chapters,groups,sources,argumentsData,graphSpecs,tour}=makeBookModel(info,chapterPackages));
 book={...book,id:bookId};
 for(const c of chapters){const p=chapterPackages.find(p=>p.chapter.number===c.number);if(p)Object.assign(c,{question:p.learning.core.question,role:p.learning.core.explanation,check:p.learning.core.scope});}
 activateChapter(info.entry,bookId);
 $('#book-select').value=bookId;$('#sidebar').dataset.book=bookId;
 const reflectionEntry=$('#reflection-entry');
 const reflectionId={ 'china-spirit':'72', tianxia:'73' }[bookId];
 if(reflectionEntry){
  reflectionEntry.hidden=!reflectionId;
  if(reflectionId)reflectionEntry.href='./library.html?book='+reflectionId+'#reflection';
 }
 $('.book-identity h2').textContent=info.shortTitle;$('.book-identity p').textContent=info.author;$('.book-identity>div:last-child>small').textContent=info.publisher+' · '+info.year;
 $('.book-mark>span').textContent=info.shortTitle;$('.book-mark small').textContent=info.author;
 $('.breadcrumb').innerHTML='我的书架 <span>/</span> '+escape(info.shortTitle);$('.book-header h1').textContent=info.shortTitle;
 $('.book-header>div>p').textContent=bookId==='tianxia'?'文明转换关口的世界 · 序、八讲与附录分别阅读':'沿着问题、观念与材料，穿行于一本书的深处。';
 document.title='书脉 · '+info.shortTitle;
 $('#chapter1-entry').innerHTML=(bookId==='tianxia'?'第一讲':'第一章')+' · 原文精读 <span>↗</span>';
 $('#book-extras').hidden=bookId!=='tianxia';$('.sidebar-bottom strong').textContent=bookId==='tianxia'?'16篇已接入原文':'十章已接入原文';
 $('.reading-meta>span:first-child').innerHTML='<b id="meta-chapters">'+chapters.length+'</b> '+(bookId==='tianxia'?'个原书篇目':'个原书章节');
 document.querySelector('button[data-mode="arguments"]').hidden=bookId!=='china-spirit';
 document.querySelector('button[data-mode="logic"]').textContent=bookId==='tianxia'?'全书结构':'写作脉络';
 document.querySelector('button[data-mode="chapters"]').textContent=bookId==='tianxia'?'篇目地图':'章节地图';
 $('#path-items').hidden=bookId!=='china-spirit';$('#search').value='';
 const url=new URL(location.href);url.searchParams.set('book',bookId);history.replaceState({},'',url);
 const position=cloud.progress(bookId);
 openChapter(info.units.some(unit=>unit.number===position)?position:info.entry);
}
function openChapter(number){
 endTour();hideStudy();activateChapter(number);
 if(cloud.connected && activeBookId!=='public-demo') cloud.change('position:'+activeBookId,number);
 graphSpecs.firstchapter=chapter1Spec;
 $('#structure-hierarchy').setAttribute('aria-pressed','true');$('#structure-order').setAttribute('aria-pressed','false');
 setMode('firstchapter',chapter1.nodes.find(n=>n.kind==='root').id);
 if(isPilotChapter())showStudyScene(chapterContent.learning.studyRoute.scenes[0].id);
}
function renderDetail(id){
  layout.showDetails();
  const chapter=chapters.find(c=>c.id===id),group=groups.find(g=>g.id===id),argument=argumentsData.find(a=>a.id===id);
  const chapterNode=chapter1.nodes.find(n=>n.id===id);
  let content='';
  if(chapterNode){
    content=chapterDetail(chapterNode,graphSpecs.firstchapter.edges);
  }else if(chapter){
    content=`<div class="detail-kind">${escape(chapter.label||('原书第 '+chapter.number+' 章'))}</div><h2 class="detail-title">${escape(chapter.title)}</h2><p class="detail-intro">${escape(chapter.question)}</p><button class="chapter-open primary" data-open-chapter="${chapter.number}">进入本章精读 ↗</button><div class="detail-block"><h3>这章在阅读路径中的位置</h3><p>${escape(chapter.role)}</p></div><div class="detail-block"><h3>原文依据</h3>${activeBookId==='tianxia'?'<p>来源：本机《天下格局》EPUB · '+escape(chapter.label)+'。进入精读可逐段回查。</p>':sourceBox('catalog','作品目录 · 第 '+chapter.number+' 章')}</div><div class="detail-block"><h3>回到正文要核对什么</h3><p>${escape(chapter.check)}</p></div><div class="status-note"><strong>本章已有原文精读入口</strong>${activeBookId==='tianxia'?'本篇已接入原文与导读；本书正文没有插图。篇目地图保留原书阅读顺序，进入精读查看内容及依据。':'已接入用户 EPUB 的本章原文、导读与插图。这里的全书分组仍是早期导航重建，请进入精读查看本章分析。'}</div>${relations(id)}`;
  }else if(group){
    content=`<div class="detail-kind">阅读分组 · 原型重建</div><h2 class="detail-title">${escape(group.title)}</h2><p class="detail-intro">${escape(group.question)}</p><div class="detail-block"><h3>为什么把这些章节放在一起</h3><p>${escape(group.body)}</p></div><div class="detail-block"><h3>沿着章节探索</h3><div class="relation-list">${group.chapters.map(num=>{const c=chapters[num-1];return `<button data-select="${c.id}"><span>${String(num).padStart(2,'0')}　${escape(c.title)}</span><small>展开 ↗</small></button>`;}).join('')}</div></div><div class="status-note"><strong>分组不是作者的原始分部</strong>章节标题与顺序有目录依据；此处将十章组织为三条路径，目的是演示阅读体验，关系待全文核验。</div><button class="detail-link" data-action="chapter-mode">切换原书章节地图 ↗</button>`;
  }else if(argument){
    content=`<div class="detail-kind">${escape(argument.type)} · ${escape(argument.nature)}</div><h2 class="detail-title">${escape(argument.title)}</h2><p class="detail-intro">${escape(argument.body)}</p><div class="detail-block"><h3>这句话的依据</h3><p>${escape(argument.evidence)}</p></div>${argument.source?`<div class="detail-block"><h3>${argument.quote?'原文片段':'来源位置'}</h3>${sourceBox(argument.source,argument.location,argument.quote)}</div>`:`<div class="detail-block"><h3>关系来源</h3><p>原型组织者提出的分析路径，未冒充作者的直接陈述。</p></div>`}<div class="status-note"><strong>${escape(argument.nature)} · 公开资料样例</strong>${escape(argument.check)}</div>${relations(id)}`;
  }else if(activeBookId==='tianxia'){
    const intro=chapterPackages.find(p=>p.chapter.number===2);
    content=`<div class="detail-kind">全书阅读入口 · 分析概括</div><h2 class="detail-title">从历史联系理解当下与未来</h2><p class="detail-intro">${escape(intro.learning.core.explanation)}</p><div class="status-note"><strong>先读导言，再按八讲探索</strong>这些导航线按原书篇目和分析组织，不是作者原话或已经证明的因果。序、访谈、人物文章与后记保留署名。</div><button data-open-chapter="2" class="detail-link">阅读导言 ↗</button><button data-open-chapter="3" class="detail-link">进入第一讲 ↗</button>`;
  }else{
    content=`<div class="detail-kind">全书的观察入口</div><h2 class="detail-title">普通人的<br>精神生活</h2><p class="detail-intro">这本书选择从常民的生活与观念进入，观察文化如何被继承、解释和实践。</p><div class="detail-block"><h3>先抓住这个问题</h3><p>当文化进入日常生活，人如何理解自己、他人与世界？</p></div><div class="detail-block"><h3>作者的观察立场</h3>${sourceBox('publisher','官方页 · 作者自述','我从普通民众的角度来看这些问题')}</div><div class="status-note"><strong>当前阅读边界</strong>这是依据公开自述建立的入口。图中三组脉络是原型重建，尚不是全书论证的最终结论。</div><button class="detail-link" data-action="argument-mode">看这句话怎样展开 ↗</button>`;
  }
  $('#detail-panel').innerHTML=`<div class="detail-top"><span>内容说明</span><button id="detail-home" aria-label="返回全书入口">↗</button></div>${content}`;
  $('#detail-panel').scrollTop=0;
  $('#detail-home').addEventListener('click',()=>{setMode('logic','root');});
  $('#detail-panel').querySelectorAll('[data-read]').forEach(b=>b.addEventListener('click',()=>{
    const quote=chapterNode?.evidence.find(e=>e.block===b.dataset.read)?.quote||'';openOriginal(b.dataset.read,quote);
  }));
  $('#detail-panel').querySelectorAll('[data-edge]').forEach(b=>b.addEventListener('click',()=>openRelation(Number(b.dataset.edge),graphSpecs.firstchapter.edges)));
  $('#detail-panel').querySelectorAll('[data-open-chapter]').forEach(b=>b.addEventListener('click',()=>openChapter(Number(b.dataset.openChapter))));
  $('#detail-panel').querySelectorAll('[data-select]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.select)));
  $('[data-action="chapter-mode"]')?.addEventListener('click',()=>setMode('chapters','ch1'));
  $('[data-action="argument-mode"]')?.addEventListener('click',()=>setMode('arguments','a1'));
}
function renderChapterList(query=''){
  const q=query.trim().toLowerCase();const filtered=chapters.filter(c=>(c.title+c.question+c.tag).toLowerCase().includes(q));
  $('#chapter-list').innerHTML=filtered.length?filtered.map(c=>`<button class="chapter-item${(state.selected===c.id||(state.mode==='firstchapter'&&chapter1.number===c.number))?' selected':''}" data-chapter="${c.id}" aria-current="${(state.selected===c.id||(state.mode==='firstchapter'&&chapter1.number===c.number))?'true':'false'}"><span>${escape(activeBookId==='tianxia'?c.label:String(c.number).padStart(2,'0'))}</span>${escape(c.title)}</button>`).join(''):'<p class="sidebar-empty">没有找到这个章节，试试“宗教”或“生活”。</p>';
  $('#chapter-count').textContent=q?filtered.length+' / '+chapters.length+(activeBookId==='tianxia'?' 篇':' 章'):chapters.length+(activeBookId==='tianxia'?' 篇':' 章');
  $('#chapter-list').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
    closeMenu();openChapter(Number(b.dataset.chapter.slice(2)));
  }));
}
function select(id,{fromTour=false}={}){
  if(state.studyEnabled&&chapter1.nodes.some(n=>n.id===id)){const scene=chapterContent.learning.studyRoute.scenes.find(s=>chapter1.guides[s.guideId].coveredNodes.includes(id));if(scene)showStudyScene(scene.id);return;}

  if(chapter1.nodes.some(n=>n.id===id)&&!graphSpecs.firstchapter.nodes.some(n=>n.id===id)){
    graphSpecs.firstchapter=chapter1OrderSpec;$('#structure-hierarchy').setAttribute('aria-pressed','false');$('#structure-order').setAttribute('aria-pressed','true');setMode('firstchapter',id);return;
  }
  if(!graphSpecs[state.mode].nodes.some(n=>n.id===id)){setMode(chapter1.nodes.some(n=>n.id===id)?'firstchapter':id.startsWith('a')?'arguments':'logic',id);return;}
  state.selected=id;state.graph?.select(id);renderDetail(id);renderChapterList($('#search').value);
  $('#overview-button').classList.toggle('active',id==='root');
  if(state.tourIndex>=0&&!fromTour)endTour();
}
function setMode(mode,id){
  if(mode!=='firstchapter')hideStudy();
  state.mode=mode;const spec=graphSpecs[mode];state.selected=id||spec.nodes[0].id;
  document.querySelectorAll('button[data-mode]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.mode===mode)));
  $('#map-title').textContent=spec.title;$('#map-caption').textContent=spec.caption;
  state.graph?.setSpec(spec,state.selected);if(state.tourIndex>=0)state.graph?.focus(state.selected);else state.graph?.reset();
  renderDetail(state.selected);renderChapterList($('#search').value);
  $('#overview-button').classList.toggle('active',state.selected==='root');
  document.body.dataset.mode=mode;
  $('#structure-controls').hidden=mode!=='firstchapter';
  $('#tour-start').innerHTML=mode==='firstchapter'?'沿'+chapter1.label+'穿行 <span>↗</span>':'沿思路穿行 <span>↗</span>';
  $('.context-label').textContent=mode==='firstchapter'?'书脉 / 原文精读 / '+chapter1.label:'书脉 / 思路空间';
  $('.legend').innerHTML=mode==='firstchapter'?'<span><i class="dot solid"></i>原文明确展开</span><span><i class="dot hollow"></i>分析整理</span>':'<span><i class="dot solid"></i>原书章节／自述</span><span><i class="dot hollow"></i>分析重建</span>';
  $('#chapter1-entry').classList.toggle('active',mode==='firstchapter'&&chapter1.number===libraryBooks[activeBookId].entry);
  document.querySelector('button[data-mode="firstchapter"]').textContent=chapter1.label+'精读';
  $('#meta-arguments').textContent=mode==='firstchapter'?graphSpecs.firstchapter.nodes.length:activeBookId==='tianxia'?graphSpecs[mode].nodes.length:argumentsData.length;
  $('#meta-analysis-label').textContent=mode==='firstchapter'?(graphSpecs.firstchapter===chapter1Spec?' 处主要内容':' 个材料节点'):activeBookId==='tianxia'?' 个导航节点':' 个公开资料样例';
  $('.meta-state').textContent=mode==='firstchapter'?chapter1.label+' · 原文精读初稿':(activeBookId==='tianxia'?'全书导航 · 16篇精读初稿':'全书导航 · 十章已有原文精读');
}
function closeMenu(){$('#sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false');}
async function showInfo(kind='sources'){
 if(activeBookId==='tianxia'){
  const bookId=activeBookId;
  const blocks=Object.values(librarySources[bookId]).reduce((sum,s)=>sum+s.blocks.length,0);
  let extra='';
  if(kind==='extras'){
   const rows=await fetch('./tianxia-extras.json').then(r=>{if(!r.ok)throw new Error('Original extras unavailable');return r.json();});
   if(activeBookId!==bookId)return;
   extra=rows.map(row=>`<section class="extra-original"><h3>${escape(row.title)}</h3>${row.blocks.map(b=>`<p><small>${escape(b.id)}</small><br>${escape(b.text)}</p>`).join('')}</section>`).join('');
  }
  $('#dialog-content').innerHTML=`<h2>天下格局 · 原文与分析范围</h2><p>本机 EPUB：许倬云著述、冯俊文整理，岳麓书社·博集天卷，2024年8月，ISBN 9787553819471。八讲与序、导言、结语、四篇附录、后记，共16篇、${blocks}个原文文本块已接入。正文没有插图；封面保留在原EPUB。</p><h3>署名和时间语境</h3><p>序、访谈问题、汤向阳人物文章及冯俊文后记分别标明角色，不能当作许倬云直接陈述。书中当时的“现在”和未来判断保留原语境，未更新成2026年的事实。</p><h3>质量与来源</h3><p>AI辅助分析初稿；人工复核、真实试读、独立历史事实核查待完成。每段可回查本篇原文；没有纸书页码与图像OCR。全书导航连线为阅读整理。</p><p>原文件：天下格局.epub<br>SHA-256：${escape(chapter1.source.sha256)}</p>${extra}`;
  $('#info-dialog').showModal();return;
 }
  if(kind==='import'){
    $('#dialog-content').innerHTML='<h2>原书已在本地读取</h2><p>用户 EPUB 已提取 618 个文本块；十章正文已接入 519 个文本块和 36 张原书插图。在目录选择章节即可查看图谱、导读与原文。</p><p>十章均为 AI 辅助分析初稿，人工复核与真实试读待完成。当前不提供任意文件自动上传或自动分析服务。</p>';$('#info-dialog').showModal();return;
  }
  $('#dialog-content').innerHTML=kind==='import'?`<h2>让每条理解，回到原书</h2><p>当前是交互体验原型，尚未接入自动拆书服务。导入按钮不会把文件上传到任何地方。</p><h3>正式版本的导入流程</h3><p>上传你有权使用的 PDF 或 EPUB → 提取目录与原文位置 → 分章分析论点和论据 → 核对引文 → 生成可回查的书籍图谱。</p><h3>本书下一步需要的材料</h3><p>提供原书文件后，才能把当前阅读分组与章节问题逐项回到正文核验。原书页码和 EPUB 位置会随版本保存。</p>`:`<h2>先看见结构，也看清边界</h2><p>${escape(book.limitation)}</p><h3>这版核对了什么</h3><p>2018 年版书目信息、十个章节的标题和顺序，以及公开作者自述中的一条短引文。十章均已接入原文精读初稿。跨章论证尚未逐条核验，纸书页码未核对。</p><h3>资料来源</h3>${Object.values(sources).map(s=>`<div class="source-row"><a href="${s.url}" target="_blank" rel="noopener noreferrer">${escape(s.name)} ↗</a><small>${escape(s.kind)} · ${escape(s.location)}</small></div>`).join('')}<p style="margin-top:16px">核对日期：${book.checked}。正文与分析分开保存；三维位置只服务阅读，不构成论证依据。</p>`;
  $('#dialog-content').insertAdjacentHTML('afterbegin',`<h3>十章正文已接入原书</h3><p>519 个原文文本块、36 张原书插图。导读已按内容合并，细节可展开查看。节点为AI 辅助分析初稿，待人工复核；实线表示原文明确展开，虚线表示分析整理，均可回查依据。导读署名许纪霖，不归入许倬云的第一章论述。没有纸书页码，图片内文字未 OCR。</p>`);
  $('#info-dialog').showModal();
}
function renderTour(){
  const route=activeTour(),id=route[state.tourIndex];if(state.tourScope==='chapter1')setMode('firstchapter',id);else if(id==='root')setMode('logic','root');else setMode('arguments',id);
  $('#tour-progress').textContent=(state.tourScope==='chapter1'?chapter1.label+' ':'导读 ')+(state.tourIndex+1)+' / '+route.length;
  $('#tour-title').textContent=state.tourScope==='chapter1'?chapter1Guides[id].title:id==='root'?'先找到作者的观察入口':argumentsData.find(a=>a.id===id).title;
  const reading=state.tourScope==='chapter1'?chapter1Guides[id]:null;
  if(reading){
    $('#tour-reading').innerHTML=reading.paragraphs.map(p=>`<p>${escape(p.text)}</p>`).join('')+learningExtras(id,{tour:true})+`<div class="tour-materials">文中材料：${escape(reading.materials)}<span>依据原文整理 · 分析概括，非逐字引文</span></div>`;
    $('#tour-original').hidden=false;$('#tour-original').onclick=()=>openOriginal(chapter1.source.document_id+'-b'+String(reading.original).padStart(5,'0'));
  }else{
    const item=argumentsData.find(a=>a.id===id);
    $('#tour-reading').innerHTML=id==='root'?`<p>当前导读基于出版方公开资料，介绍作者从普通民众的经验理解文化的观察立场。第一章已另有原文精读入口；这一组仍是全书的公开资料样例。</p>`:`<p>${escape(item.body)}</p><p>${escape(item.evidence)}${escape(item.check)}</p>`;
    $('#tour-original').hidden=true;
  }
  $('#tour-reading').scrollTop=0;
  $('#tour-prev').disabled=state.tourIndex===0;
  $('#tour-next').textContent=state.tourIndex===route.length-1?'完成导读':'下一步';
  $('#tour-bar').hidden=false;document.body.classList.add('tour-active');
  if(!layout.isFullscreen()&&matchMedia('(max-width:720px)').matches)$('#graph').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});
}
function stepTour(direction){
 if(state.studyEnabled){const scenes=chapterContent.learning.studyRoute.scenes,index=scenes.findIndex(s=>s.id===state.studySceneId);showStudyScene(scenes[Math.max(0,Math.min(scenes.length-1,index+direction))].id);return;}
 if(activeBookId==='tianxia'&&state.mode!=='firstchapter')openChapter(Number(state.selected.replace('ch',''))||libraryBooks[activeBookId].entry);
  if(state.tourIndex<0){
    state.tourScope=state.mode==='firstchapter'?'chapter1':'public';
    let index=activeTour().indexOf(state.selected);
    if(index<0&&state.tourScope==='chapter1')index=activeTour().findIndex(id=>chapter1Guides[id].coveredNodes.includes(state.selected));
    state.tourIndex=index<0||(state.tourScope==='chapter1'&&state.selected===chapter1.nodes.find(n=>n.kind==='root').id)?0:Math.max(0,Math.min(activeTour().length-1,index+direction));
  }else state.tourIndex=Math.max(0,Math.min(activeTour().length-1,state.tourIndex+direction));
  renderTour();
}
function endTour(){state.tourIndex=-1;$('#tour-bar').hidden=true;document.body.classList.remove('tour-active');}
const tourObserver=new ResizeObserver(()=>document.body.style.setProperty('--tour-panel-height',$('#tour-bar').getBoundingClientRect().height+'px'));tourObserver.observe($('#tour-bar'));
initTourResize();
$('#tour-collapse').addEventListener('click',()=>{
  const hidden=!$('#tour-reading').hidden;$('#tour-reading').hidden=hidden;$('#tour-bar').classList.toggle('text-collapsed',hidden);$('#tour-collapse').textContent=hidden?'展开文字':'收起文字';$('#tour-collapse').setAttribute('aria-expanded',String(!hidden));
});
function downloadGraph(){
  const payload={schemaVersion:3,book,scope:(activeBookId==='tianxia'?'天下格局16篇':'十章')+'原文精读AI辅助初稿；人审与真实试读待完成；全书导航分组仍为分析重建',sources,chapters,arguments:argumentsData,views:graphSpecs,chapter1,chapterPackage:chapterContent,chapterPackages};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
  const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download=(libraryBooks[activeBookId].shortTitle)+'-阅读图谱原型.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('已导出含来源与核验状态的图谱 JSON');
}
$('#path-items').innerHTML=groups.map((g,i)=>`<button class="path-item" data-group="${g.id}"><span class="path-number">${String(i+1).padStart(2,'0')}</span><div><strong>${escape(g.question)}</strong><p>${escape(g.subtitle)}</p><small>第 ${g.chapters[0]}—${g.chapters.at(-1)} 章</small></div><span>↗</span></button>`).join('');
$('#meta-chapters').textContent=chapters.length;$('#meta-arguments').textContent=argumentsData.length;
document.querySelectorAll('[data-group]').forEach(b=>b.addEventListener('click',()=>setMode('logic',b.dataset.group)));
document.querySelectorAll('button[data-mode]').forEach(b=>b.addEventListener('click',()=>{endTour();setMode(b.dataset.mode);if(b.dataset.mode==='firstchapter'&&isPilotChapter())showStudyScene(chapterContent.learning.studyRoute.scenes[0].id);}));
for(const tab of document.querySelectorAll('.map-tabs [role="tab"]'))tab.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...document.querySelectorAll('.map-tabs [role="tab"]')].filter(t=>!t.hidden);const index=tabs.indexOf(tab);const next=e.key==='Home'?0:e.key==='End'?tabs.length-1:(index+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[next].focus();tabs[next].click();});
$('#search').addEventListener('input',e=>renderChapterList(e.target.value));
$('#overview-button').addEventListener('click',()=>{endTour();closeMenu();setMode('logic','root');});
$('#menu-button').addEventListener('click',()=>{const open=$('#sidebar').classList.toggle('open');$('#menu-button').setAttribute('aria-expanded',String(open));});
$('#sources-button').addEventListener('click',()=>showInfo());$('#boundary-button').addEventListener('click',()=>showInfo());
$('#import-button').addEventListener('click',()=>showInfo('import'));
$('#dialog-close').addEventListener('click',()=>$('#info-dialog').close());$('#dialog-done').addEventListener('click',()=>$('#info-dialog').close());
$('#info-dialog').addEventListener('click',e=>{if(e.target===$('#info-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
$('#export-button').addEventListener('click',downloadGraph);
$('#chapter1-entry').addEventListener('click',()=>{closeMenu();openChapter(libraryBooks[activeBookId].entry);});
$('#book-select').addEventListener('change',e=>openBook(e.target.value));
$('#book-extras').addEventListener('click',()=>showInfo('extras'));
$('#tour-start').addEventListener('click',()=>{if(isPilotChapter()&&state.mode==='firstchapter'){showStudyScene(chapterContent.learning.studyRoute.scenes[0].id);return;}if(activeBookId==='tianxia'&&state.mode!=='firstchapter')openChapter(Number(state.selected.replace('ch',''))||libraryBooks[activeBookId].entry);state.tourScope=state.mode==='firstchapter'?'chapter1':'public';state.tourIndex=0;renderTour();});
$('#tour-close').addEventListener('click',endTour);$('#tour-prev').addEventListener('click',()=>{if(state.tourIndex>0){state.tourIndex--;renderTour();}});
$('#tour-next').addEventListener('click',()=>{if(state.tourIndex===activeTour().length-1){endTour();notify('已走完当前导读，可点击节点核对原文与关系');}else{state.tourIndex++;renderTour();}});
$('#flat-toggle').addEventListener('change',e=>state.graph?.setFlat(e.target.checked));
$('#cruise-button').addEventListener('click',()=>state.graph?.setCruise(!state.graph.controls.autoRotate));
$('#zoom-in').addEventListener('click',()=>state.graph?.zoom(.83));$('#zoom-out').addEventListener('click',()=>state.graph?.zoom(1.2));$('#reset-camera').addEventListener('click',()=>state.graph?.reset());
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
  const editing=e.target.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
  if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key)&&!editing){e.preventDefault();stepTour(['ArrowRight','ArrowDown'].includes(e.key)?1:-1);return;}
  if(e.key==='/'&&!editing){
    if(state.studyEnabled&&layout.isFullscreen())$('.reading-layout').classList.add('study-contents-open');
    e.preventDefault();if(layout.isFullscreen())layout.showContents();else if(matchMedia('(max-width:1000px)').matches){$('#sidebar').classList.add('open');$('#menu-button').setAttribute('aria-expanded','true');}else if(document.body.classList.contains('sidebar-collapsed'))$('#sidebar-toggle').click();
    $('#search').focus();
  }
  if(e.key==='Escape'){if(layout.isFullscreen()){e.preventDefault();void layout.exit();}else{closeMenu();endTour();}}
});
for(const [selector,expanded] of [['#structure-hierarchy',false],['#structure-order',true]])$(selector).addEventListener('click',()=>{
 const spec=expanded?chapter1OrderSpec:chapter1Spec;
 graphSpecs.firstchapter=spec;$('#structure-hierarchy').setAttribute('aria-pressed',String(!expanded));$('#structure-order').setAttribute('aria-pressed',String(expanded));
 const root=chapter1.nodes.find(n=>n.kind==='root').id;
 const current=state.mode==='firstchapter'?state.selected:root;
 const target=spec.nodes.some(n=>n.id===current)?current:chapter1.tour.find(id=>chapter1Guides[id].coveredNodes.includes(current))||root;
 setMode('firstchapter',spec.nodes.some(n=>n.id===target)?target:root);
});
bindLearning({openOriginal,onJump:id=>select(id)});bindChapterReader();
const initialBook=new URL(location.href).searchParams.get('book');
openBook(libraryBooks[initialBook]?initialBook:'china-spirit');
try{
  const {BookGraph}=await import('./cosmos-graph.js');
  state.graph=new BookGraph($('#graph'),$('#graph-labels'),id=>select(id));
  state.graph.setSpec(graphSpecs[state.mode],state.selected);
  window.bookAtlas={getState:()=>({mode:state.mode,selected:state.selected,tourIndex:state.tourIndex,studyEnabled:state.studyEnabled,studySceneId:state.studySceneId}),getGraph:()=>state.graph,getData:()=>({book,chapters,argumentsData,graphSpecs,chapter1,chapterPackages}),openChapter,openBook};
}catch(error){
  console.error('Graph initialization failed:',error);
  $('#graph-loading').textContent='当前环境未能开启三维图谱。你仍可使用章节目录；也可刷新页面重试。';
  $('#graph').dataset.error='true';
  // Every graph node remains accessible even without WebGL.
  const fallback=document.createElement('div');fallback.className='fallback-nodes';
  for(const spec of Object.values(graphSpecs))for(const n of spec.nodes){if(fallback.querySelector(`[data-id="${n.id}"]`))continue;const b=document.createElement('button');b.dataset.id=n.id;b.textContent=n.title;b.addEventListener('click',()=>select(n.id));fallback.append(b);}
  $('#graph-labels').append(fallback);
}


