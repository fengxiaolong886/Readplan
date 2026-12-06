import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {writeFile,readFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});
const checks=[],errors=[],failed=[];const check=(s,v)=>{assert.ok(v,s);checks.push(s);};
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push(r.url());});
try{
 await page.goto('http://127.0.0.1:5187/?view=classic',{waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');
 await page.evaluate(()=>localStorage.setItem('shumai.answer.china-spirit-01.r3.why-art','旧书原有笔记'));
 check('book picker has both books',await page.locator('#book-select option').count()===2);
 await page.locator('#book-select').selectOption('tianxia');
 check('second book switches real package',await page.evaluate(()=>window.bookAtlas.getData().chapter1.bookId)==='tianxia');
 check('all sixteen authored units are navigable',await page.locator('.chapter-item').count()===16);
 check('original lecture labels are used',await page.locator('[data-chapter=ch3]').innerText().then(t=>t.includes('第一讲')));
 check('legacy public sample is hidden',await page.locator('button[data-mode=arguments]').isHidden());
 for(let number=1;number<=16;number++){
  await page.locator(`[data-chapter=ch${number}]`).click();
  const d=await page.evaluate(()=>{const {book,chapter1:c,chapterPackages}=window.bookAtlas.getData();const p=chapterPackages.find(p=>p.chapter.number===c.number);return {book:book.id,number:c.number,title:c.title,label:c.label,author:c.sourceAuthor,doc:c.source.document_id,blocks:c.blocks.length,route:c.tour,examples:p.learning.deepReads,checks:p.learning.checkpoints};});
  check(`unit ${number}: scoped to own book`,d.book==='tianxia'&&d.number===number);
  check(`unit ${number}: source attribution visible`,(await page.locator('.book-unit-source').innerText()).includes(d.author));
  await page.locator('#tour-start').click();
  for(let index=0;index<d.route.length;index++){
   check(`unit ${number} guide ${index+1}: correct progress`,(await page.locator('#tour-progress').innerText()).includes(`${index+1} / ${d.route.length}`));
   check(`unit ${number} guide ${index+1}: substantive reading`,(await page.locator('#tour-reading').innerText()).length>80);
   await page.locator('#tour-original').click();
   check(`unit ${number} guide ${index+1}: source file belongs to second book`,(await page.locator('#reader-source').innerText()).includes('天下格局.epub'));
   check(`unit ${number} guide ${index+1}: correct source block`,(await page.locator('.source-paragraph.is-target').first().getAttribute('data-block')).startsWith(d.doc+'-'));
   check(`unit ${number} guide ${index+1}: entire original available`,await page.locator('.source-paragraph').count()===d.blocks);
   check(`unit ${number} guide ${index+1}: original unit title`,(await page.locator('#reader-title').innerText()).includes(d.label));
   await page.locator('#reader-close').click();if(index<d.route.length-1)await page.keyboard.press('ArrowRight');
  }
  await page.locator('#tour-close').click();
  await page.locator('#structure-order').click();
  check(`unit ${number}: all material nodes appear`,await page.evaluate(()=>{const d=window.bookAtlas.getData();return window.bookAtlas.getGraph().nodes.length===d.chapter1.nodes.length;}));
  await page.locator('#structure-hierarchy').click();
  for(const example of d.examples){
   await page.locator('#tour-start').click();
   const idx=await page.evaluate(id=>{const c=window.bookAtlas.getData().chapter1;return c.tour.findIndex(n=>c.guides[n].coveredNodes.includes(id));},example.nodeId);
   for(let i=0;i<idx;i++)await page.keyboard.press('ArrowDown');
   await page.locator(`#tour-reading [data-learning-example="${example.id}"]`).click();
   check(`unit ${number}: ${example.id} deep read`,(await page.locator('#learning-title').innerText())===example.title);
   await page.locator('#learning-original').click();check(`unit ${number}: ${example.id} original`,(await page.locator('.source-paragraph.is-target').first().getAttribute('data-block')).startsWith(d.doc+'-'));
   await page.locator('#reader-close').click();await page.locator('#learning-close').click();await page.locator('#tour-close').click();
  }
  for(const checkpoint of d.checks){
   await page.locator('#tour-start').click();
   const idx=await page.evaluate(id=>{const c=window.bookAtlas.getData().chapter1;return c.tour.findIndex(n=>c.guides[n].coveredNodes.includes(id));},checkpoint.atNode);
   for(let i=0;i<idx;i++)await page.keyboard.press('ArrowDown');
   await page.locator(`#tour-reading [data-learning-check="${checkpoint.id}"]`).click();
   check(`unit ${number}: checkpoint opens its own question`,(await page.locator('#learning-content').innerText()).includes(checkpoint.question));
   await page.locator('#learning-answer').fill(`本书第${number}篇的试读笔记`);await page.locator('#learning-reference summary').click();
   check(`unit ${number}: reference explanation is available`,(await page.locator('#learning-reference').innerText()).includes(checkpoint.reference));
   await page.locator('#learning-close').click();await page.locator(`#tour-reading [data-learning-check="${checkpoint.id}"]`).click();
   check(`unit ${number}: local note returns`,await page.locator('#learning-answer').inputValue()===`本书第${number}篇的试读笔记`);
   await page.locator('#learning-close').click();await page.locator('#tour-close').click();
  }
  if([3,4,14,15,16].includes(number)){
   await page.locator(`[data-chapter=ch${number}]`).click();await page.waitForFunction(()=>!window.bookAtlas.getGraph().targetCamera);
   await page.screenshot({path:`qa/tianxia-unit${number}-desktop.png`,fullPage:true});
  }
 }
 await page.locator('#book-extras').click();await page.locator('#info-dialog').waitFor({state:'visible'});check('copyright and course list originals are retained',(await page.locator('#dialog-content').innerText()).includes('课程')&&(await page.locator('#dialog-content').innerText()).includes('COPYRIGHT'));await page.locator('#dialog-close').click();
 await page.locator('#overview-button').click();check('second book overview has no first book claims',!(await page.locator('#detail-panel').innerText()).includes('普通人的精神生活'));
 await page.locator('[data-open-chapter="2"]').click();check('overview enters introduction',await page.evaluate(()=>window.bookAtlas.getData().chapter1.number)===2);
 await page.locator('button[data-mode=chapters]').click();check('second book chapter map has sixteen units',await page.evaluate(()=>window.bookAtlas.getGraph().nodes.length)===16);
 await page.locator('#chapter1-entry').click();await page.locator('#tour-start').click();await page.locator('#tour-fullscreen').click();await page.waitForSelector('.is-fullscreen');
 await page.keyboard.press('ArrowDown');check('new book fullscreen arrows advance',(await page.locator('#tour-progress').innerText()).includes('2 /'));
 await page.screenshot({path:'qa/tianxia-reading-fullscreen.png',fullPage:true});
 await page.locator('[data-dock=contents]').click();await page.locator('#book-select').selectOption('china-spirit');
 check('switching books inside fullscreen preserves fullscreen',await page.locator('.is-fullscreen').count()===1&&await page.evaluate(()=>window.bookAtlas.getData().chapter1.bookId)==='china-spirit');
 await page.locator('[data-dock=contents]').click();await page.locator('#book-select').selectOption('tianxia');await page.locator('#fullscreen-button').click();
 check('fullscreen book roundtrip restores own book',await page.evaluate(()=>window.bookAtlas.getData().chapter1.bookId)==='tianxia');
 const download=page.waitForEvent('download');await page.locator('#export-button').click();await (await download).saveAs('qa/tianxia-export.json');const exported=JSON.parse(await readFile('qa/tianxia-export.json','utf8'));
 check('export contains only current book canonical packages',exported.book.id==='tianxia'&&exported.chapterPackages.length===16&&exported.chapterPackages.every(p=>p.id.startsWith('tianxia-')));
 check('export excludes reader notes',!JSON.stringify(exported).includes('试读笔记')&&!JSON.stringify(exported).includes('旧书原有笔记'));
 await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');check('URL preserves selected book on reload',await page.locator('#book-select').inputValue()==='tianxia');
 await page.locator('#book-select').selectOption('china-spirit');check('switching back restores original ten chapters',await page.locator('.chapter-item').count()===10&&await page.evaluate(()=>window.bookAtlas.getData().chapter1.source.file)==='中国文化的精神.epub');
 await page.locator('[data-learning-jump=c1-poetry]').click();await page.locator('#detail-panel [data-learning-check=why-art]').click();
 check('old book checkpoint retains its separate note',await page.locator('#learning-answer').inputValue()==='旧书原有笔记');await page.locator('#learning-close').click();
 await page.setViewportSize({width:390,height:900});await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#graph[data-rendered=true]');await page.locator('#menu-button').click();await page.locator('#book-select').selectOption('tianxia');await page.locator('[data-chapter=ch14]').click();await page.locator('#tour-start').click();
 check('mobile appendix uses its original label',(await page.locator('#tour-progress').innerText()).includes('附录三'));
 check('mobile does not overflow horizontally',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:'qa/tianxia-mobile.png',fullPage:true});
 check('no runtime errors',errors.length===0);check('no missing resources',failed.length===0);
 await writeFile('qa/library-results.json',JSON.stringify({passed:checks.length,checks,errors,failed},null,2));console.log(`PASS: ${checks.length} two-book and complete new-book browser checks`);
}finally{await browser.close();}
