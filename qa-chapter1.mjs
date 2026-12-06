import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1600,height:1000}});
const errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const check=(name,condition)=>{assert.ok(condition,name);checks.push(name);};
try{
 await page.goto('http://127.0.0.1:5187/?view=classic',{waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');
 check('First chapter is the default scope',await page.locator('body').getAttribute('data-mode')==='firstchapter');
 check('Default view shows four main ideas',await page.locator('.graph-label').count()===4);
 check('Chapter graph occupies genuine depth',await page.evaluate(()=>{const z=window.bookAtlas.getGraph().nodes.map(n=>n.anchor.position.z);return Math.max(...z)-Math.min(...z)>=20;}));
 await page.screenshot({path:'qa/chapter1-desktop.png',fullPage:true});
 await page.locator('#structure-order').click();
 check('All 11 detailed materials remain available',await page.locator('.graph-label').count()===11);
 check('Detailed view distinguishes explicit and analyst links',await page.evaluate(()=>{const es=window.bookAtlas.getGraph().edges;return es.some(e=>e.line.material.isLineDashedMaterial)&&es.some(e=>!e.line.material.isLineDashedMaterial);}));
 await page.locator('.graph-label[data-node="c1-calendar"]').click();
 check('Node explains the actual calendar material',(await page.locator('#detail-panel').innerText()).includes('月令')&&(await page.locator('#detail-panel').innerText()).includes('农事'));
 await page.locator('#detail-panel .chapter-evidence [data-read="d008-b00003"]').click();
 check('Original reader opens',await page.locator('#reader-dialog').isVisible());
 check('All 53 original text blocks remain available',await page.locator('.source-paragraph').count()===53);
 check('The correct source paragraph is highlighted',await page.locator('.source-paragraph.is-target').getAttribute('data-block')==='d008-b00003');
 check('Exact excerpt is highlighted in its full paragraph',(await page.locator('.source-paragraph.is-target mark').innerText()).includes('季节变化'));
 check('Location has no invented print page',(await page.locator('#reader-location').innerText()).includes('无纸书页码'));
 await page.locator('#reader-next').click();
 check('Reader moves through actual adjacent source blocks',await page.locator('.source-paragraph.is-target').getAttribute('data-block')==='d008-b00004');
 await page.locator('#reader-prev').click();
 check('Reader can return to prior source block',await page.locator('.source-paragraph.is-target').getAttribute('data-block')==='d008-b00003');
 await page.screenshot({path:'qa/chapter1-reader.png',fullPage:true});
 await page.keyboard.press('Escape');check('Escape dismisses original reader',await page.locator('#reader-dialog').isHidden());
 await page.locator('#detail-panel [data-edge="2"]').click();
 check('Reconstructed relation explains its interpretation',(await page.locator('#reader-relation').innerText()).includes('分析整理'));
 check('Relation shows all cited source paragraphs',await page.locator('.source-paragraph.is-target').count()===3);
 await page.locator('#reader-close').click();
 await page.locator('.graph-label[data-node="c1-life"]').click();
 await page.locator('#detail-panel .detail-link[data-read]').click();
 check('Three original illustrations are accessible',await page.locator('#reader-content figure img').count()===3);
 for(const img of await page.locator('#reader-content figure img').all()){
  const response=await page.request.get('http://127.0.0.1:5187/?view=classic'+await img.getAttribute('src'));assert.equal(response.status(),200);
 }
 checks.push('All three original image files load');
 await page.locator('#reader-close').click();
 await page.locator('#tour-start').click();check('Chapter guide starts at 1 of 4',(await page.locator('#tour-progress').innerText()).includes('1 / 4'));
 for(let i=0;i<3;i++)await page.locator('#tour-next').click();
 check('Chapter guide reaches author conclusion',(await page.locator('#tour-title').innerText()).includes('作者最后'));
 await page.locator('#tour-next').click();check('Chapter guide completes',await page.locator('#tour-bar').isHidden());
 await page.locator('#overview-button').click();check('Full-book overview is retained',await page.locator('.graph-label').count()===14);
 await page.locator('[data-chapter="ch1"]').click();check('Chapter sidebar enters close reading',await page.locator('body').getAttribute('data-mode')==='firstchapter');
 const pending=page.waitForEvent('download');await page.locator('#export-button').click();const download=await pending;await download.saveAs('qa/chapter1-export.json');
 const payload=JSON.parse(await readFile('qa/chapter1-export.json','utf8'));
 check('Export includes source text and edge provenance',payload.chapter1.blocks.length===53&&payload.chapter1.edges.every(e=>e.explanation&&e.evidence.length));
 for(const width of [768,390]){
  await page.setViewportSize({width,height:1000});await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');
  check('No page overflow at '+width,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  check('Chapter labels remain readable without overlaps at '+width,await page.locator('.graph-label').evaluateAll(els=>{const rs=els.filter(e=>getComputedStyle(e).visibility!=='hidden').map(e=>e.getBoundingClientRect());return rs.every((a,i)=>rs.every((b,j)=>i===j||a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom));}));
  await page.screenshot({path:'qa/chapter1-'+(width===390?'mobile':'tablet')+'.png',fullPage:true});
  await page.locator('#detail-panel [data-read]').first().click();
  check('Original text reads on '+width,await page.locator('#reader-dialog').isVisible()&&await page.locator('.source-paragraph.is-target').isVisible());
  check('Reader fits screen at '+width,await page.locator('#reader-dialog').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;}));
  await page.locator('#reader-close').click();
 }
 check('No browser errors',errors.length===0);
 const report={passed:checks.length,checks,errors};await writeFile('qa/chapter1-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}

