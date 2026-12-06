import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const registryPath=new URL('../dist/chapter-registry.js',import.meta.url);
assert.ok(await readFile(registryPath,'utf8').catch(()=>''),'Multi-chapter registry must be built');
const {chapterPackages,chapterSources}=await import(registryPath);
const runtime=await import('../dist/chapter1.js');
const content=await import('../dist/chapter-content.js');
assert.equal(chapterPackages.length,10,'All ten canonical chapters are available');
for(const pack of chapterPackages){
 runtime.activateChapter(pack.chapter.number);
 assert.equal(content.chapterContent.id,pack.id);
 assert.equal(runtime.chapter1.source.document_id,pack.source.document_id);
 assert.deepEqual(runtime.chapter1.blocks,chapterSources[pack.chapter.number].blocks);
 assert.ok(runtime.chapter1Spec.nodes.some(n=>n.kind==='root'));
 const ids=new Set(runtime.chapter1Spec.nodes.map(n=>n.id));
 assert.ok(runtime.chapter1Spec.edges.every(e=>ids.has(e.from)&&ids.has(e.to)));
 assert.ok(runtime.chapter1.tour.every(id=>runtime.chapter1.nodes.some(n=>n.id===id)));
}
runtime.activateChapter(1);
assert.equal(content.chapterContent.id,'china-spirit-01','Switch back restores first chapter');
assert.throws(()=>runtime.activateChapter(99),/chapter/i);
console.log('PASS: ten chapter packages, live content/source/spec switching, return and unknown chapter');
