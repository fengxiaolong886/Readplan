export function initTourResize(){
 const panel=document.querySelector('#tour-bar'),handle=document.querySelector('#tour-resize-handle'),expand=document.querySelector('#tour-expand');
 const storageKey='shumai.tour.heightRatio';let ratio=.56,drag=null;
 try{const saved=Number(localStorage.getItem(storageKey));if(saved>=.2&&saved<=.9)ratio=saved;}catch{}
 const bounds=()=>{const min=Math.min(matchMedia('(max-width:720px)').matches?380:360,Math.max(220,innerHeight-190));return {min,max:Math.max(min,Math.min(innerHeight*.82,innerHeight-150))};};
 function apply(save=false){
  const {min,max}=bounds(),h=Math.round(Math.max(min,Math.min(max,ratio*innerHeight)));
  panel.style.setProperty('--guide-height',h+'px');handle.setAttribute('aria-valuemin',String(Math.round(min)));handle.setAttribute('aria-valuemax',String(Math.round(max)));handle.setAttribute('aria-valuenow',String(h));handle.setAttribute('aria-valuetext','导读区高度 '+h+' 像素');
  document.body.classList.toggle('guide-tall',!panel.hidden&&!panel.classList.contains('text-collapsed')&&h>innerHeight*.58);
  document.querySelector('#tour-fullscreen').textContent=document.querySelector('.reading-layout').classList.contains('is-fullscreen')?'退出全屏':'全屏';
  if(save)try{localStorage.setItem(storageKey,String(h/innerHeight));}catch{}
 }
 function setHeight(h,save=true){const {min,max}=bounds();ratio=Math.max(min,Math.min(max,h))/innerHeight;apply(save);}
 function preset(large){ratio=large?.72:.56;panel.dataset.size=large?'large':'normal';expand.textContent=large?'恢复大小':'放大阅读';expand.setAttribute('aria-expanded',String(large));apply(true);}
 handle.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(panel.classList.contains('text-collapsed'))document.querySelector('#tour-collapse').click();
  e.preventDefault();handle.focus({preventScroll:true});handle.setPointerCapture(e.pointerId);drag={id:e.pointerId,y:e.clientY,height:panel.getBoundingClientRect().height};document.body.classList.add('resizing-guide');
 });
 handle.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){drag.moved=Math.abs(drag.y-e.clientY)>3;setHeight(drag.height+drag.y-e.clientY,false);}});
 function stop(e){if(drag?.id!==e.pointerId)return;const moved=drag.moved;drag=null;document.body.classList.remove('resizing-guide');if(moved)handle.blur();apply(true);}
 handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop);handle.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)stop(e);});
 handle.addEventListener('keydown',e=>{
  if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();e.stopPropagation();
  const {min,max}=bounds();setHeight(e.key==='Home'?min:e.key==='End'?max:ratio*innerHeight+(e.key==='ArrowUp'?32:-32));
 });
 handle.addEventListener('dblclick',()=>preset(false));
 expand.addEventListener('click',()=>preset(panel.dataset.size!=='large'));
 document.querySelector('#tour-size-reset').addEventListener('click',()=>preset(false));
 document.querySelector('#tour-fullscreen').addEventListener('click',()=>document.querySelector('#fullscreen-button').click());
 new MutationObserver(()=>apply()).observe(panel,{attributes:true,attributeFilter:['hidden','class']});
 new MutationObserver(()=>apply()).observe(document.querySelector('.reading-layout'),{attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',()=>apply());apply();
}
