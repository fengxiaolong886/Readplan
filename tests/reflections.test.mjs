import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const shelf = new URL('../dist/reading-2026/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('books.json', shelf), 'utf8'));
const books = [...catalog.read, ...catalog.wishlist];
const folder = new URL('reflections/', shelf);
const expected = books.map(book => book.id + '.json').sort();
const actual = (await readdir(folder)).sort();
const errors = [];
const questions = new Set();
const proseFields = ['question', 'writing', 'limits', 'disagreement', 'persistence', 'conditions', 'prompt'];
const positionFields = ['label', 'claim', 'evidence', 'limit'];

function assertText(value, field) {
  assert.ok(typeof value === 'string' && value.trim(), field + '缺少正文');
}

for (const book of books) {
  try {
    const raw = await readFile(new URL(book.id + '.json', folder), 'utf8');
    const content = JSON.parse(raw.replace(/^\uFEFF/, ''));
    for (const field of proseFields) assertText(content[field], field);
    assert.ok(!questions.has(content.question), '争点与另一本重复');
    questions.add(content.question);
    assert.equal(content.positions.length, 2, '需要两种可比较的观点');
    for (const position of content.positions) {
      for (const field of positionFields) assertText(position[field], field);
    }
    assert.notEqual(content.positions[0].claim, content.positions[1].claim, '两个主张相同');
    assert.notEqual(content.positions[0].evidence, content.positions[1].evidence, '两边应提供各自的依据');
    assert.ok(content.sources.length > 0, '缺少来源');
    for (const source of content.sources) {
      assertText(source.label, '出处标签');
      assert.match(new URL(source.url).protocol, /^https?:$/, '仅允许网页来源');
    }
  } catch (error) {
    errors.push(book.id + ' ' + book.title + '：' + error.message.split('\n')[0]);
  }
}

assert.deepEqual(errors, [], errors.join('\n'));
assert.deepEqual(actual, expected, '思考模块与书架条目必须一一对应');
console.log('通过：' + books.length + ' 本书的争点、比较观点、论据、适用条件和来源。');
