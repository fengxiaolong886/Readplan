import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chapter1} from '../dist/chapter1.js';
import {chapter1Guides} from '../dist/chapter1-guides.js';
const extracted=JSON.parse(await readFile(new URL('../data/中国文化的精神/book.json',import.meta.url),'utf8'));
const original=extracted.blocks.filter(b=>b.document_id==='d008');
assert.equal(chapter1.source.sha256,extracted.source_sha256);
assert.equal(chapter1.blocks.length,53);
assert.deepEqual(chapter1.blocks.map(b=>[b.id,b.text,b.source]),original.map(b=>[b.id,b.text,b.source]));
assert.equal(chapter1.images.length,3);
const blockMap=new Map(chapter1.blocks.map(b=>[b.id,b]));
const nodeIds=new Set(chapter1.nodes.map(n=>n.id));
const covered=new Set();
for(const node of chapter1.nodes){
 assert.ok(node.nature && node.limit && node.reason && node.evidence.length, node.id);
 for(const evidence of node.evidence){
  const b=blockMap.get(evidence.block);assert.ok(b,node.id);
  assert.ok(evidence.quote.length>0 && b.text.includes(evidence.quote),node.id+' exact quotation');
 }
 for(const id of node.blocks){assert.ok(blockMap.has(id));covered.add(id);}
}
assert.deepEqual([...covered].sort(),original.map(b=>b.id).sort(),'All first-chapter blocks have a reading destination');
for(const edge of chapter1.edges){
 assert.ok(nodeIds.has(edge.from)&&nodeIds.has(edge.to));
 assert.ok(edge.explanation&&edge.evidence.length);
 assert.ok(edge.evidence.every(id=>blockMap.has(id)));
 assert.ok(['explicit','interpretation'].includes(edge.origin));
 assert.equal(edge.verified,edge.origin==='explicit');
}
assert.ok(chapter1.tour.every(id=>nodeIds.has(id)));
assert.equal(new Set(chapter1.tour).size,chapter1.tour.length);
for(const id of chapter1.tour){
 const reading=chapter1Guides[id];assert.ok(reading&&reading.coveredNodes.length);
 assert.ok(blockMap.has('d008-b'+String(reading.original).padStart(5,'0')));
 for(const paragraph of reading.paragraphs)assert.ok(paragraph.blocks.length>0&&paragraph.blocks.every(id=>blockMap.has(id)),id+' guide source references');
}
for(const image of chapter1.images){assert.ok(blockMap.has(image.before));await readFile(new URL('../dist/'+image.url,import.meta.url));}
console.log('PASS: source fingerprint, 53 paragraph locations, exact quotations, full chapter coverage, relation provenance, guide and 3 images');
