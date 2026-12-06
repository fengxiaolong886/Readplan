import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1600,height:1000}});
const checks=[],errors=[],failed=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
const check=(name,value)=>{assert.ok(value,name);checks.push(name);};
try{
 await page.goto('http://127.0.0.1:5187/?view=classic',{waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');
 await page.locator('#detail-panel').evaluate(e=>e.scrollTop=200);await page.locator('[data-chapter="ch2"]').click();
 check('switching chapter starts explanation at its top',await page.locator('#detail-panel').evaluate(e=>e.scrollTop===0));
 for(let number=1;number<=10;number++){
  await page.locator(`[data-chapter="ch${number}"]`).click();
  const data=await page.evaluate(()=>{const {chapter1:c,chapterPackages}=window.bookAtlas.getData();const p=chapterPackages.find(p=>p.chapter.number===c.number);return {number:c.number,label:c.label,doc:c.source.document_id,blocks:c.blocks.length,tour:c.tour,root:c.nodes.find(n=>n.kind==='root').id,examples:p.learning.deepReads,checks:p.learning.checkpoints};});
  check(`chapter ${number}: directory switches content`,data.number===number);
  check(`chapter ${number}: graph root is current`,(await page.locator('#detail-panel').innerText()).includes(data.label));
  const branch=page.locator('#detail-panel [data-learning-jump]').last();
  if(await branch.count()){
   const target=await branch.getAttribute('data-learning-jump');await branch.click();
   check(`chapter ${number}: detailed material jump selects an existing graph node`,await page.evaluate(id=>{const g=window.bookAtlas.getGraph();return g.selected===id&&g.nodes.some(n=>n.id===id);},target));
   await page.locator(`[data-chapter="ch${number}"]`).click();
  }
  await page.locator('#tour-start').click();
  for(let index=0;index<data.tour.length;index++){
   check(`chapter ${number}: guide ${index+1} progress`,(await page.locator('#tour-progress').innerText()).includes(`${index+1} / ${data.tour.length}`));
   check(`chapter ${number}: guide ${index+1} introduces content`,(await page.locator('#tour-reading').innerText()).length>120);
   await page.locator('#tour-original').click();
   check(`chapter ${number}: guide ${index+1} source document`,(await page.locator('#reader-source').innerText()).includes(`chapter${number+3}.xhtml`));
   check(`chapter ${number}: original block count`,await page.locator('.source-paragraph').count()===data.blocks);
   check(`chapter ${number}: highlighted block belongs to current source`,(await page.locator('.source-paragraph.is-target').first().getAttribute('data-block')).startsWith(data.doc+'-'));
   for(const image of await page.locator('#reader-content img').all()){
    await image.scrollIntoViewIfNeeded();await image.evaluate(img=>img.loading='eager');
    await image.evaluate(img=>img.complete?Promise.resolve():new Promise((res,rej)=>{img.onload=res;img.onerror=rej;}));
    check(`chapter ${number}: original image loads`,await image.evaluate(i=>i.naturalWidth>0));
   }
   await page.locator('#reader-close').click();
   if(index<data.tour.length-1)await page.keyboard.press('ArrowRight');
  }
  await page.locator('#tour-close').click();
  await page.locator('#structure-order').click();
  const detail=await page.evaluate(()=>{const {chapter1:c}=window.bookAtlas.getData();return {count:c.nodes.length,edgeCount:c.edges.length};});
  check(`chapter ${number}: expanded graph contains full materials`,await page.evaluate(()=>window.bookAtlas.getGraph().nodes.length)===detail.count);
  // Pick the graph node through the existing details relationship button, then exercise real UI actions.
  const example=data.examples[0];if(example){
   const jump=page.locator(`#detail-panel [data-select="${example.nodeId}"]`).first();
   if(await jump.count())await jump.click();
   else {await page.locator('#structure-hierarchy').click();}
   // The grouped tour guarantees the teaching example is reachable even if its node is not a direct root neighbor.
   await page.locator('#tour-start').click();
   const routeIndex=await page.evaluate(id=>{const c=window.bookAtlas.getData().chapter1;return c.tour.findIndex(n=>c.guides[n].coveredNodes.includes(id));},example.nodeId);
   for(let i=0;i<routeIndex;i++)await page.keyboard.press('ArrowRight');
   await page.locator(`#tour-reading [data-learning-example="${example.id}"]`).click();
   check(`chapter ${number}: deep read has current content`,(await page.locator('#learning-title').innerText())===example.title);
   await page.locator('#learning-original').click();check(`chapter ${number}: deep read source follows chapter`,(await page.locator('.source-paragraph.is-target').first().getAttribute('data-block')).startsWith(data.doc+'-'));
   await page.locator('#reader-close').click();await page.locator('#learning-close').click();await page.locator('#tour-close').click();
  }
  await page.locator('#structure-hierarchy').click();
  if([2,5,10].includes(number)){
   await page.locator(`[data-chapter="ch${number}"]`).click();
   await page.waitForFunction(()=>!window.bookAtlas.getGraph().targetCamera);
   await page.screenshot({path:`qa/chapter${number}-desktop.png`,fullPage:true});
  }
 }
 await page.locator('[data-chapter="ch10"]').click();await page.locator('#tour-start').click();await page.locator('#tour-fullscreen').click();await page.waitForSelector('.is-fullscreen');
 check('chapter ten guide operates in fullscreen',(await page.locator('#tour-progress').innerText()).includes('第十章'));
 await page.keyboard.press('ArrowDown');check('chapter ten arrows work in fullscreen',(await page.locator('#tour-progress').innerText()).includes('2 /'));
 await page.screenshot({path:'qa/chapter10-reading-fullscreen.png',fullPage:true});await page.locator('#tour-fullscreen').click();await page.locator('#tour-close').click();
 await page.locator('#chapter1-entry').click();check('first chapter shortcut restores first source',await page.evaluate(()=>window.bookAtlas.getData().chapter1.number)===1);
 await page.setViewportSize({width:390,height:900});await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');await page.locator('#menu-button').click();await page.locator('[data-chapter="ch8"]').click();await page.locator('#tour-start').click();
 check('mobile chapter eight guide is current',(await page.locator('#tour-progress').innerText()).includes('第八章'));
 check('mobile has no horizontal overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:'qa/chapter8-mobile.png',fullPage:true});
 check('no browser runtime errors',errors.length===0);check('no missing chapter resources',failed.length===0);
 await writeFile('qa/all-chapters-results.json',JSON.stringify({passed:checks.length,checks,errors,failed},null,2));console.log(`PASS: ${checks.length} checks across ten chapters`);
}finally{await browser.close();}
