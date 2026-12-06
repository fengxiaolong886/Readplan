import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const registry=await import('../dist/chapter-registry.js');
assert.ok(registry.libraryPackages?.tianxia,'Second book must have its own registered packages');
assert.equal(registry.libraryPackages.tianxia.length,16);
const runtime=await import('../dist/chapter1.js'),content=await import('../dist/chapter-content.js');
for(const [bookId,packs] of Object.entries(registry.libraryPackages)){
 const source=JSON.parse(await readFile(new URL('../data/'+(bookId==='tianxia'?'天下格局':'中国文化的精神')+'/book.json',import.meta.url),'utf8'));
 for(const p of packs){
  runtime.activateChapter(p.chapter.number,bookId);
  assert.equal(content.chapterContent.id,p.id);
  assert.equal(runtime.chapter1.bookId,bookId);
  assert.equal(runtime.chapter1.source.sha256,source.source_sha256);
  assert.deepEqual(runtime.chapter1.blocks,source.blocks.filter(b=>b.document_id===p.source.document_id));
  assert.ok(!runtime.chapter1.label.includes('undefined'));
  const ids=new Set(runtime.chapter1Spec.nodes.map(n=>n.id));
  assert.ok(runtime.chapter1Spec.edges.every(e=>ids.has(e.from)&&ids.has(e.to)));
  if(bookId==='tianxia'){
   const root=p.analysis.nodes.find(n=>n.kind==='root');
   assert.ok(root.evidence.some(e=>Number(e.block.slice(-5))>3),'Overview must cite substantive text, not just title or greeting');
  }
 }
}
runtime.activateChapter(1,'china-spirit');assert.equal(content.chapterContent.id,'china-spirit-01');
runtime.activateChapter(1,'tianxia');assert.equal(content.chapterContent.id,'tianxia-01');assert.equal(runtime.chapter1.label,'序');
assert.throws(()=>runtime.activateChapter(1,'missing'),/book/i);
assert.ok(registry.librarySources.tianxia[2].sourceRoles['d005-b00017'].includes('未单列署名'));
assert.ok(!registry.librarySources.tianxia[2].sourceRoles['d005-b00017'].includes('许倬云'));
assert.ok(registry.librarySources.tianxia[12].sourceRoles['d015-b00008'].startsWith('李善友'),'Unprefixed continuation stays with the interviewer');
assert.ok(registry.librarySources.tianxia[14].sourceRoles['d017-b00008'].startsWith('许倬云'),'Appendix three begins with Xu speech');
assert.ok(registry.librarySources.tianxia[14].sourceRoles['d017-b00045'].includes('结构提示'),'Dialogue heading must not be attributed as speech');
assert.ok(registry.librarySources.tianxia[15].sourceRoles['d018-b00008'].startsWith('汤向阳'));
assert.ok(registry.librarySources.tianxia[16].sourceRoles['d019-b00011'].startsWith('冯俊文'));
console.log('PASS: two books, all packages and raw paragraphs, non-colliding chapter numbers, original unit labels');
