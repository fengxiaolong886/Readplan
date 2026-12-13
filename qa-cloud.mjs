import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const base='https://localhost/Readplan/';
const dir='../Readplan-private/mobile/';
let state=JSON.parse(await readFile(dir+'sync.json','utf8'));
let revision=1;
let conflict=true;
const errors=[];
async function device(width) {
  const page=await browser.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
  page.on('pageerror',e=>{errors.push(e.message); console.log(e.message)});
  page.setDefaultTimeout(25000);
  await page.route(base+'**/*',route=>{
    const path=new URL(route.request().url()).pathname.slice('/Readplan/'.length);
    return route.fulfill({path:'_site/'+path}).catch(()=>route.abort());
  });
  await page.route('https://api.github.com/**',async route=>{
    const req=route.request();
    const path=new URL(req.url()).pathname;
    if(req.headers().authorization!=='Bearer github_pat_test') return route.fulfill({status:401});
    if(path.endsWith('/Readplan-private')) return route.fulfill({json:{private:true,full_name:'fengxiaolong886/Readplan-private'}});
    if(path.endsWith('/sync.json')) {
      if(req.method()==='PUT') {
        const body=req.postDataJSON();
        if(conflict){conflict=false;revision++;state.fields['rating:02']={at:50,value:3};}
        if(body.sha!==String(revision)) return route.fulfill({status:409});
        revision++;
        state=JSON.parse(Buffer.from(body.content,'base64').toString());
        return route.fulfill({json:{}});
      }
      return route.fulfill({json:{sha:String(revision),content:Buffer.from(JSON.stringify(state)).toString('base64')}});
    }
    return route.fulfill({path:dir+path.split('/').at(-1)}).catch(()=>route.fulfill({status:404}));
  });
  await page.goto(base+'index.html');
  await page.getByText('连接 GitHub',{exact:true}).click();
  await page.getByLabel('GitHub 细粒度令牌').fill('github_pat_test');
  await page.getByText('连接并同步',{exact:true}).click();
  await page.getByText('已同步',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-count=deep]').innerText(),'2');
  return page;
}
try {
  const a=await device(1280);
  const b=await device(375);
  await a.goto(base+'library.html');
  await a.locator('.book-art img').first().waitFor();
  await a.getByRole('group',{name:'《置身事内》评分'}).getByRole('button',{name:'5 星'}).click();
  await a.getByText('待同步',{exact:true}).waitFor();
  await a.getByText('已同步',{exact:true}).waitFor();
  assert.equal(state.fields['rating:02'].value,3);
  assert.equal(state.fields['rating:01'].value,5);
  await b.goto(base+'library.html?book=01');
  await b.locator('#illustrations img').first().waitFor();
  assert.equal(await b.locator('#reader-rating [aria-pressed=true]').getAttribute('aria-label'),'5 星');
  await b.getByText('已同步',{exact:true}).waitFor();
  await a.goto(base+'universe.html');
  await a.locator('#question').fill('测试问题');
  await a.getByText('新增问题',{exact:true}).click();
  await a.locator('#view').fill('甲的观点');
  await a.getByText('保存观点版本',{exact:true}).click();
  await a.getByText('已同步',{exact:true}).waitFor();
  await b.goto(base+'universe.html');
  await b.locator('#history').getByText('甲的观点').waitFor();
  await b.locator('#view').fill('乙的观点');
  await b.getByText('保存观点版本',{exact:true}).click();
  await b.getByText('已同步',{exact:true}).waitFor();
  await a.reload();
  await a.locator('#history').getByText('乙的观点').waitFor();
  assert.equal(await a.locator('#history li').count(),2);
  await a.goto(base+'reader.html?book=china-spirit');
  await a.locator('#chapter-list [data-chapter="ch2"]').first().click();
  await a.getByText('已同步',{exact:true}).waitFor();
  assert.equal(state.fields['position:china-spirit'].value,2);
  await b.goto(base+'reader.html?book=china-spirit');
  await b.locator('#chapter-list [data-chapter="ch2"]').first().waitFor({state:'attached'});
  assert.equal(state.fields['position:china-spirit'].value,2);
  await a.locator('#book-select').selectOption('tianxia');
  await a.getByText('已同步',{exact:true}).waitFor();
  await a.locator('.sync-control').click();
  await a.getByText('退出此标签页').click();
  await a.getByText('连接 GitHub',{exact:true}).waitFor();
  assert.equal(await a.locator('[data-count=deep]').innerText(),'0');
  assert.deepEqual(errors,[]);
  console.log('PASS two browsers, private covers, images, reader, chapter sync, rating, revision conflict, history, logout');
} finally {await browser.close();}
