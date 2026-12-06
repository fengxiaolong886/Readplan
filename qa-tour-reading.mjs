import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1600,height:1000}}),checks=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));
const check=(name,ok)=>{assert.ok(ok,name);checks.push(name);};
try{
 await page.goto('http://127.0.0.1:5187/?view=classic',{waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');
 await page.locator('#tour-start').click();
 check('Guide explains content in multiple paragraphs',await page.locator('#tour-reading p').count()>=2);
 const total=await page.evaluate(()=>window.bookAtlas.getData().chapter1.tour.length);
 for(let i=0;i<total;i++){
  const text=await page.locator('#tour-reading').innerText();check('Step '+(i+1)+' has substantive reading content',text.length>=160);
  if(i<total-1)await page.keyboard.press('ArrowRight');
 }
 check('Guide retains the final author conclusion',(await page.locator('#tour-reading').innerText()).includes('道家'));
 await page.locator('#tour-prev').click();
 await page.locator('#tour-original').click();
 check('Guide links to corresponding original text',await page.locator('#reader-dialog').isVisible()&&(await page.locator('#reader-location').innerText()).includes('47 / 53'));
 await page.locator('#reader-close').click();
 await page.locator('#tour-expand').click();check('Reading area can expand',await page.locator('#tour-bar').getAttribute('data-size')==='large');
 await page.locator('#tour-collapse').click();check('Text can collapse without closing guide',await page.locator('#tour-reading').isHidden()&&await page.locator('#tour-bar').isVisible());
 await page.keyboard.press('ArrowLeft');check('Collapsed guide keeps keyboard navigation',(await page.locator('#tour-title').innerText()).includes('诗人怎样'));
 await page.locator('#tour-collapse').click();check('Content reopens after collapse',await page.locator('#tour-reading').isVisible());
 await page.locator('#tour-fullscreen').click();await page.waitForSelector('.is-fullscreen');
 check('Reading panel stays within fullscreen',await page.locator('#tour-bar').evaluate(e=>e.closest('.is-fullscreen')!==null));
 check('Graph remains above the reading area',await page.evaluate(()=>document.querySelector('#graph').getBoundingClientRect().bottom<=document.querySelector('#tour-bar').getBoundingClientRect().top));
 await page.screenshot({path:'qa/tour-reading-fullscreen.png',fullPage:true});
 await page.locator('#tour-fullscreen').click();await page.locator('#tour-close').click();
 await page.setViewportSize({width:390,height:900});await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');
 await page.locator('#tour-start').click();
 check('Mobile guide text is scrollable and sized for screen',await page.locator('#tour-reading').evaluate(e=>{const r=e.getBoundingClientRect();return r.height>100&&r.height<innerHeight*.6&&r.right<=innerWidth;}));
 check('Mobile guide navigation remains reachable',await page.locator('#tour-next').evaluate(e=>{const r=e.getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0;}));
 await page.screenshot({path:'qa/tour-reading-mobile.png',fullPage:true});
 check('No runtime errors',errors.length===0);
 const report={passed:checks.length,checks,errors};await writeFile('qa/tour-reading-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
