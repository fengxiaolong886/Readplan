import assert from 'node:assert/strict';
import { nodes, relations } from '../dist/universe/data.js';
import { forTheme, addQuestion, saveView, restoreArchive } from '../dist/universe/model.js';

assert.ok(nodes.length >= 10);
assert.equal(new Set(nodes.map(node => node.id)).size, nodes.length);
assert.equal(new Set(relations.map(edge => edge.id)).size, relations.length);
for (const edge of relations) {
  assert.ok(nodes.some(node => node.id === edge.from));
  assert.ok(nodes.some(node => node.id === edge.to));
  assert.ok(edge.reason && edge.limit && edge.evidence.length);
  assert.ok(['source', 'inference', 'pending'].includes(edge.status));
  for (const source of edge.evidence) assert.ok(source.location && source.url.startsWith('https://'));
}
const group = forTheme('power');
assert.ok(group.nodes.some(node => node.id === 'book-23'));
assert.ok(!group.nodes.some(node => node.id === 'book-19'));
assert.ok(group.edges.every(edge => group.nodes.some(node => node.id === edge.from)));
const first = addQuestion([], '权力应如何受约束？', 'one');
const second = saveView(first, 'one', '要看规则是否可预期。', ['law'], '2026-12-05T12:00:00Z');
assert.equal(first[0].versions.length, 0);
const third = saveView(second, 'one', '还要看谁能申诉。', ['law'], '2026-12-06T12:00:00Z');
assert.equal(third[0].versions.length, 2);
assert.deepEqual(restoreArchive({ version: 1, questions: third }), third);
assert.throws(() => restoreArchive({ version: 1, questions: [{ id: 'one', title: '问题', versions: ['bad'] }] }));
assert.throws(() => saveView(first, 'one', '任意观点', ['missing'], '2026-12-05T12:00:00Z'));
console.log('思想宇宙：图谱关系、来源与归属、筛选、观点历史、导入校验通过。');
import { research, closeReadings, comparisons } from '../dist/universe/research.js';
for (const node of nodes) {
  const reading = research[node.id] ?? closeReadings[node.id];
  assert.ok(reading?.sections.length >= 3, node.id);
  assert.ok(reading.edges.length && reading.edges.every(id => relations.some(edge => edge.id === id)));
}
for (const edge of relations) assert.ok(comparisons[edge.id]?.length >= 2, edge.id);
