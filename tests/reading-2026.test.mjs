import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const home = await read('dist/reader.html');
assert.match(home, /href="\.\/library\.html"/, '精读页应提供书架链接');

const shelf = await read('dist/library.html');
assert.doesNotMatch(shelf, /importmap|cosmos|three|<canvas/i, '书架应独立于图谱');
const books = JSON.parse(await read('dist/reading-2026/books.json'));
assert.equal(books.read.length, 83);
assert.equal(books.wishlist.length, 5);
assert.equal(new Set([...books.read, ...books.wishlist].map(book => book.id)).size, 88);
assert.deepEqual(books.read.filter(book => book.deepLink).map(book => book.deepLink), [
  '../reader.html?book=china-spirit',
  '../reader.html?book=tianxia',
]);
const topicIds = new Set(books.topics.map(topic => topic.id));
assert.equal(topicIds.size, books.topics.length);
assert.ok(books.read.every(book => topicIds.has(book.topic)));
assert.ok(books.topics.every(topic => books.read.some(book => book.topic === topic.id)));
const normalizeTitle = title => title.normalize('NFKC').replace(/[\s\p{P}]/gu, '');
const contents = new Set();
const exceptions = [];
for (const book of [...books.read, ...books.wishlist]) {
  try {
    const guide = (await read('dist/reading-2026/guides/' + book.id + '.md')).trim();
    const heading = guide.split(/\r?\n/, 1)[0];
    assert.match(heading, /^# /, '缺少一级标题');
    assert.ok([book.title, ...(book.aliases ?? [])].some(title => normalizeTitle(heading).includes(normalizeTitle(title))), '导读标题与书架不符');
    assert.match(guide, /^## 一分钟回忆/m, '缺少全书回顾');
    assert.match(guide, /^## 顺着原书走一遍/m, '缺少原书顺序');
    assert.match(guide, /^## 回来时记住/m, '缺少回忆线索');
    assert.match(guide, /\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)/, '缺少来源链接');
    assert.ok((guide.match(/\p{Script=Han}/gu) ?? []).length >= 240, '导读内容不足');
    assert.ok(!contents.has(guide), '导读与另一条完全重复');
    contents.add(guide);
  } catch (error) {
    exceptions.push(book.id + ' ' + book.title + '：' + error.message.split('\n')[0]);
  }
}
assert.deepEqual(exceptions, [], exceptions.join('\n'));
console.log('书架入口、88 条书目及逐书导读已核对');
