import assert from 'node:assert/strict';
import {chapter1,chapter1Spec,chapter1OrderSpec} from '../dist/chapter1.js';
assert.ok(chapter1.tour.length<chapter1.nodes.length,'Guide should merge related materials instead of one step per node');
assert.equal(chapter1.tour.length,4,'This chapter naturally groups as life, poetry, painting, conclusion');
assert.equal(chapter1Spec.nodes.length,4,'Default view should show only the main ideas');
assert.equal(chapter1OrderSpec.nodes.length,11,'Detailed materials remain available');
assert.ok(chapter1.tourRationale?.length>30);
const covered=new Set();
for(const id of chapter1.tour){const g=chapter1.guides[id];assert.ok(g.title&&g.coveredNodes.length);g.coveredNodes.forEach(n=>covered.add(n));}
assert.deepEqual([...covered].sort(),chapter1.nodes.map(n=>n.id).sort());
const titles=chapter1.nodes.map(n=>n.title);
for(const old of ['人、时间与空间相互交融','农耕建立持续的环境关系','由生活感受转入诗词美学','从诗画相通，进入移动的视野'])assert.ok(!titles.includes(old));
assert.ok(titles.includes('诗人用自然景物表达感受'));
assert.ok(chapter1.blocks.some(b=>b.text.includes('三者合一')),'Original terminology must remain intact');
console.log('PASS: direct labels, four justified reading sections, expandable details and unchanged original terminology');
