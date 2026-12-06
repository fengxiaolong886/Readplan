import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chapterSources} from '../dist/chapter-sources.js';
const source=JSON.parse(await readFile(new URL('../data/中国文化的精神/book.json',import.meta.url),'utf8'));
assert.equal(chapterSources[2].images[0].before,'d009-b00014','Fuxi/Nuwa image must accompany its own caption, not the next jade caption');
assert.ok(chapterSources[2].images[0].caption.includes('伏羲女娲'));
for(const [n,c] of Object.entries(chapterSources)){
 assert.deepEqual(c.blocks,source.blocks.filter(b=>b.document_id===c.source.document_id));
 assert.equal(c.images.length,source.documents.find(d=>d.id===c.source.document_id).images.length);
 for(const i of c.images){assert.ok(c.blocks.some(b=>b.id===i.before));assert.ok((await readFile(new URL('../dist/'+i.url,import.meta.url))).length>0);}
}
console.log('PASS: ten chapter raw texts unchanged, original image counts and Fuxi/Nuwa caption placement');
