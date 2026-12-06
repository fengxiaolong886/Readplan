import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
await mkdir('qa',{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const checks=[];
const check=(name,condition)=>{assert.ok(condition,name);checks.push(name);};
try{
  await page.goto('http://127.0.0.1:5187/?view=classic',{waitUntil:'networkidle'});
  await page.waitForSelector('#graph[data-rendered="true"]');
  await page.locator('#overview-button').click();
  await page.screenshot({path:'qa/desktop.png',fullPage:true});
  check('Three.js renders the initial 14-node graph',await page.locator('.graph-label').count()===14);
  check('All ten chapters are present',await page.locator('.chapter-item').count()===10);
  check('Only local assets load',await page.evaluate(()=>performance.getEntriesByType('resource').every(r=>r.name.startsWith(location.origin))));
  await page.locator('button[data-mode="chapters"]').click();
  check('Chapter view contains ten nodes',await page.locator('.graph-label').count()===10);
  await page.locator('.graph-label[data-node="ch4"]').click();
  check('Node selection opens the matching chapter',await page.locator('.detail-title').innerText()==='多元互动的秩序');
  check('Chapter overview offers original close reading',(await page.locator('#detail-panel').innerText()).includes('本章已有原文精读入口')&&await page.locator('[data-open-chapter="4"]').isVisible());
  await page.screenshot({path:'qa/chapter.png',fullPage:true});
  await page.locator('button[data-mode="arguments"]').click();
  await page.locator('.graph-label[data-node="a1"]').click();
  check('Evidence links to the publisher',(await page.locator('.detail-source a').getAttribute('href')).includes('ilixiangguo'));
  check('Quote is tied to a source',(await page.locator('.detail-source blockquote').innerText()).includes('我从普通民众的角度来看这些问题'));
  await page.screenshot({path:'qa/argument.png',fullPage:true});
  await page.locator('.graph-label[data-node="a6"]').click();
  check('Analyst reconstruction is marked',(await page.locator('#detail-panel').innerText()).includes('分析重建'));
  await page.locator('#search').fill('宗教');
  check('Chapter search filters correctly',await page.locator('.chapter-item').count()===1);
  await page.locator('#search').fill('未出现的词');
  check('Empty search state is explained',await page.locator('.sidebar-empty').isVisible());
  await page.locator('#search').fill('');
  await page.locator('#tour-start').click();
  check('Guided reading starts at step one',(await page.locator('#tour-progress').innerText()).includes('1 / 6'));
  for(let i=0;i<5;i++)await page.locator('#tour-next').click();
  check('Guided reading reaches its final step',(await page.locator('#tour-progress').innerText()).includes('6 / 6'));
  await page.locator('#tour-next').click();
  check('Guided reading completes',await page.locator('#tour-bar').isHidden());
  await page.locator('label.switch').click();
  check('Flat mode disables rotation',await page.evaluate(()=>window.bookAtlas.getGraph().controls.enableRotate===false));
  const before=await page.evaluate(()=>window.bookAtlas.getGraph().camera.position.distanceTo(window.bookAtlas.getGraph().controls.target));
  await page.locator('#zoom-in').click();
  const after=await page.evaluate(()=>window.bookAtlas.getGraph().camera.position.distanceTo(window.bookAtlas.getGraph().controls.target));
  check('Zoom changes the actual Three.js camera',after<before);
  await page.locator('#sources-button').click();
  check('Boundary dialog exposes all three sources',await page.locator('#info-dialog .source-row').count()===3);
  await page.keyboard.press('Escape');
  check('Dialog closes with Escape',await page.locator('#info-dialog').isHidden());
  const downloadEvent=page.waitForEvent('download');await page.locator('#export-button').click();
  const download=await downloadEvent;await download.saveAs('qa/export.json');
  const exported=JSON.parse(await readFile('qa/export.json','utf8'));
  check('Export includes provenance and all ten chapters',exported.chapters.length===10&&exported.sources.publisher&&exported.chapterPackages.length===10&&exported.scope.includes('人审与真实试读待完成'));
  for(const width of [768,390]){
    await page.setViewportSize({width,height:900});await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered="true"]');
    check('No horizontal overflow at '+width,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:'qa/'+(width===390?'mobile':'tablet')+'.png',fullPage:true});
    if(width===390){
      await page.locator('#menu-button').click();check('Mobile chapter navigation opens',await page.locator('#sidebar').isVisible());
      await page.locator('[data-chapter="ch9"]').click();check('Mobile chapter selection enters current source',await page.evaluate(()=>window.bookAtlas.getData().chapter1.number===9)&&await page.locator('[data-chapter="ch9"]').getAttribute('aria-current')==='true');
      check('Mobile drawer closes after selecting',await page.locator('#sidebar').isHidden());
      await page.locator('button[data-mode="chapters"]').click();await page.screenshot({path:'qa/mobile-chapters.png',fullPage:true});
      const overlaps=await page.locator('.graph-label').evaluateAll(els=>{const rs=els.map(e=>e.getBoundingClientRect());let count=0;for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){const a=rs[i],b=rs[j];if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)count++;}return count;});
      check('Mobile chapter labels do not overlap',overlaps===0);
    }
  }
  check('No page or console errors',errors.length===0);
  const report={passed:checks.length,checks,errors};await writeFile('qa/results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}

