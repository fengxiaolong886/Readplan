import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createShelfStore} from '../tools/shelf-store.mjs';
import {merge} from '../dist/merge.js';

const temp=await mkdtemp(join(tmpdir(),'shumai-sync-'));
try {
  const local=createShelfStore('dist/reading-2026',join(temp,'state.json'));
  let web={version:1,fields:{'status:84':{at:5,value:'read'},'rating:01':{at:10,value:4}},questions:[]};
  await local.integrate(web);
  assert.equal((await local.read()).read.find(b=>b.id==='01').rating,4);
  assert.ok((await local.read()).read.some(b=>b.id==='84'));
  await local.rate('01',null);
  await local.move('84','wishlist');
  const added=await local.add({title:'测试新增'});
  web=merge(web,await local.snapshot());
  assert.equal(web.fields['rating:01'].value,null);
  assert.equal(web.fields['status:84'].value,'wishlist');
  assert.equal(web.fields['book:'+added.bookId].value.title,'测试新增');
  web.fields['book:phone']={at:12,value:{id:'phone',title:'移动端新增',topic:'other',author:''}};
  web.fields['position:01']={at:100,value:3};
  web.questions.push({id:'test',title:'测试问题',versions:[]});
  await Promise.all([local.rate('02',5),local.integrate(web)]);
  const next=await local.snapshot();
  assert.equal(next.fields['rating:02'].value,5);
  assert.equal(next.fields['position:01'].value,3);
  assert.equal(next.questions.length,1);
  assert.equal((await local.read()).wishlist.filter(b=>b.id==='phone').length,1);
  await local.integrate(web);
  assert.deepEqual(await local.snapshot(),next);
  console.log('PASS local and mobile updates, concurrent changes, repeated merge, cleared rating, archived question');
} finally {await rm(temp,{recursive:true,force:true});}
