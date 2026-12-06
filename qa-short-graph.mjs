import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
try{const page=await browser.newPage({viewport:{width:1600,height:1000}});await page.goto('http://127.0.0.1:5187/?view=classic',{waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');await page.locator('[data-chapter="ch10"]').click();await page.locator('#tour-start').click();await page.locator('#tour-fullscreen').click();await page.keyboard.press('ArrowDown');
 await page.waitForFunction(()=>document.querySelector('#graph').clientHeight<190);
 const visible=await page.locator('.graph-label').evaluateAll(els=>els.filter(e=>getComputedStyle(e).visibility==='visible').map(e=>({selected:e.classList.contains('selected'),rect:e.getBoundingClientRect().toJSON()})));
 assert.equal(visible.length,1,'A short 3D strip should show only the active label, not stack every label');assert.ok(visible[0].selected);
 await page.screenshot({path:'qa/chapter10-reading-fullscreen.png',fullPage:true});console.log('PASS: short 3D strip retains only selected label without stacked text');
}finally{await browser.close();}
