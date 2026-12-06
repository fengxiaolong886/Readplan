export function initWorkspaceLayout({onGuide}){
 const root=document.querySelector('.reading-layout'),dock=document.querySelector('#reading-dock');
 const sidebar=document.querySelector('#sidebar'),detail=document.querySelector('#detail-panel');
 const collapse=document.querySelector('#sidebar-toggle'),fullscreen=document.querySelector('#fullscreen-button');
 let active=false,moved=[];
 function setCollapsed(value){
  document.body.classList.toggle('sidebar-collapsed',value);
  collapse.textContent=value?'展开目录 ›':'‹ 收起目录';
  collapse.setAttribute('aria-expanded',String(!value));
  collapse.setAttribute('aria-label',value?'展开左侧目录':'收起左侧目录');
  try{localStorage.setItem('shumai.sidebar.collapsed',String(value));}catch{}
 }
 let stored=false;try{stored=localStorage.getItem('shumai.sidebar.collapsed')==='true';}catch{}
 setCollapsed(stored);
 collapse.addEventListener('click',()=>setCollapsed(!document.body.classList.contains('sidebar-collapsed')));
 function showDock(view){
  if(!active)return;
  sidebar.hidden=view!=='contents';detail.hidden=view!=='detail';
  dock.dataset.view=view;
  dock.querySelectorAll('[data-dock]').forEach(b=>{
   const selected=b.dataset.dock===view;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;
  });
 }
 const dockTabs=[...dock.querySelectorAll('[data-dock]')];
 dockTabs.forEach(b=>{
  b.addEventListener('click',()=>showDock(b.dataset.dock));
  b.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?dockTabs.length-1:(dockTabs.indexOf(b)+1)%dockTabs.length;
   showDock(dockTabs[next].dataset.dock);dockTabs[next].focus();
  });
 });
 function move(element,parent){
  const marker=document.createComment('fullscreen-return');element.before(marker);parent.append(element);moved.push({element,marker});
 }
 function restore(){
  if(!active)return;
  active=false;root.classList.remove('is-fullscreen','study-contents-open');document.body.classList.remove('workspace-fullscreen');
  delete root.dataset.fullscreen;sidebar.hidden=false;detail.hidden=false;
  for(const {element,marker} of moved){marker.replaceWith(element);}moved=[];
  sidebar.classList.remove('open');document.querySelector('#menu-button').setAttribute('aria-expanded','false');
  fullscreen.textContent='⛶ 全屏';fullscreen.setAttribute('aria-label','全屏显示图谱');fullscreen.setAttribute('aria-pressed','false');
  fullscreen.focus({preventScroll:true});
 }
 async function enter(){
  active=true;root.classList.add('is-fullscreen');document.body.classList.add('workspace-fullscreen');
  move(sidebar,dock);
  for(const selector of ['#tour-bar','#reader-dialog','#info-dialog','#learning-dialog','#toast'])move(document.querySelector(selector),root);
  showDock('detail');root.dataset.fullscreen='viewport';
  fullscreen.textContent='⛶ 退出全屏';fullscreen.setAttribute('aria-label','退出图谱全屏');fullscreen.setAttribute('aria-pressed','true');
  try{
   if(root.requestFullscreen&&document.fullscreenEnabled){await root.requestFullscreen();if(active)root.dataset.fullscreen='native';}
  }catch{/* Embedded browsers may disallow native fullscreen; viewport mode remains functional. */}
 }
 async function exit(){
  if(document.fullscreenElement===root){try{await document.exitFullscreen();}catch{}}
  restore();
 }
 fullscreen.addEventListener('click',async()=>{fullscreen.disabled=true;try{if(active)await exit();else await enter();}finally{fullscreen.disabled=false;}});
 document.addEventListener('fullscreenchange',()=>{if(active&&root.dataset.fullscreen==='native'&&document.fullscreenElement!==root)restore();});
 document.querySelector('#fullscreen-tour-start').addEventListener('click',onGuide);
 return {isFullscreen:()=>active,showDetails:()=>showDock('detail'),showContents:()=>showDock('contents'),exit};
}
