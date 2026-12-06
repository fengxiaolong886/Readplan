import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url),{chromium}=require('C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',headless:true}),page=await browser.newPage({viewport:{width:1600,height:1000}}),checks=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));const check=(n,v)=>{assert.ok(v,n);checks.push(n);};
const height=()=>page.locator('#tour-bar').evaluate(e=>e.getBoundingClientRect().height);
async function dragBy(delta){const r=await page.locator('#tour-resize-handle').boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width/2,r.y+r.height/2+delta,{steps:12});await page.mouse.up();}
try{
 await page.goto('http://127.0.0.1:5187/?view=classic',{waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');await page.locator('#tour-start').click();
 check('Resize handle is visible',await page.locator('#tour-resize-handle').isVisible());
 const initial=await height();check('Default guide is substantially taller',initial>=440);
 const textBefore=await page.locator('#tour-reading').evaluate(e=>e.clientHeight);await dragBy(-140);
 check('Dragging top edge upward enlarges guide',await height()>initial+100);
 check('Pointer resizing does not capture subsequent guide arrows',await page.locator('#tour-resize-handle').evaluate(e=>document.activeElement!==e));
 check('Text area gains actual height',await page.locator('#tour-reading').evaluate(e=>e.clientHeight)>textBefore+80);
 const selected=await page.evaluate(()=>window.bookAtlas.getState().selected);await page.locator('#tour-resize-handle').focus();const beforeKey=await height();await page.keyboard.press('ArrowUp');
 check('Handle supports keyboard resizing',await height()>beforeKey+15);
 check('Resizing arrows do not change guide step',await page.evaluate(()=>window.bookAtlas.getState().selected)===selected);
 const saved=await height();await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');await page.locator('#tour-start').click();
 check('Custom size survives reload',Math.abs(await height()-saved)<8);
 await page.locator('#tour-size-reset').click();check('Default size can be restored',Math.abs(await height()-initial)<8);
 await page.locator('#tour-expand').click();check('Large reading preset remains available',await height()>initial+100);
 await page.locator('#tour-fullscreen').click();await page.waitForSelector('.is-fullscreen');
 check('Fullscreen can be reached from large guide',await page.locator('.is-fullscreen #tour-bar').isVisible());
 await page.screenshot({path:'qa/tour-resizable-comfortable.png',fullPage:true});
 await dragBy(-180);check('Fullscreen guide stays inside viewport',await page.locator('#tour-bar').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
 check('Navigation remains reachable after enlargement',await page.locator('#tour-next').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
 await page.screenshot({path:'qa/tour-resizable-desktop.png',fullPage:true});
 await page.locator('#tour-collapse').click();check('Text can collapse while retaining size preference',await page.locator('#tour-reading').isHidden());await page.locator('#tour-collapse').click();
 await page.locator('#tour-fullscreen').click();await page.locator('#tour-close').click();
 await page.setViewportSize({width:390,height:900});await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');await page.locator('#tour-start').click();
 await dragBy(-250);check('Mobile enlargement stays bounded',await page.locator('#tour-bar').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;}));
 check('Mobile controls stay visible',await page.locator('#tour-next').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
 await page.screenshot({path:'qa/tour-resizable-mobile.png',fullPage:false});
 check('No runtime errors',errors.length===0);const report={passed:checks.length,checks,errors};await writeFile('qa/tour-resize-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
