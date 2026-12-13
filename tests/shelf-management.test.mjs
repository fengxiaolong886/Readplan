import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as app from '../server.mjs';

const directory = await mkdtemp(path.join(tmpdir(), 'shumai-shelf-'));
const shelfFile = path.join(directory, 'shelf.json');
let server;

async function start() {
  server = app.createShumaiServer({ shelfFile }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port + '/api/shelf';
}

async function stop() {
  const closed = once(server, 'close');
  server.close();
  await closed;
  server = undefined;
}

function change(url, method, body, headers = {}) {
  return fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

try {
  let url = await start();
  const initial = await (await fetch(url)).json();
  assert.equal(initial.read.length, 83);
  assert.equal(initial.wishlist.length, 5);
  assert.ok(initial.wishlist.find(book => book.id === '84').hasReflection);
  assert.equal(initial.wishlist.find(book => book.id === '84').rating, null);
  assert.equal((await change(url + '/84', 'PATCH', { rating: 5 })).status, 200);
  for (const rating of [0, 6, 2.5, '4']) {
    assert.equal((await change(url + '/84', 'PATCH', { rating })).status, 400);
  }

  const moved = await change(url + '/84', 'PATCH', { status: 'read' });
  assert.equal(moved.status, 200);
  const updated = await moved.json();
  assert.equal(updated.wishlist.length, 4);
  assert.equal(updated.read.find(book => book.id === '84').topic, 'history');

  assert.equal((await change(url, 'POST', { title: '《置身事内》' })).status, 409);
  assert.equal((await change(url, 'POST', { title: '  ' })).status, 400);
  assert.equal((await change(url, 'POST', { title: '测试', topic: 'missing' })).status, 400);
  assert.equal((await change(url, 'POST', { title: '测试' }, { Origin: 'https://elsewhere.example' })).status, 403);

  const additions = await Promise.all([
    change(url, 'POST', { title: ' 动态书架测试 ', author: '测试作者', topic: 'ideas' }),
    change(url, 'POST', { title: '另一本书' }),
  ]);
  assert.deepEqual(additions.map(response => response.status), [201, 201]);
  const { bookId } = await additions[0].json();
  const { bookId: otherId } = await additions[1].json();
  assert.notEqual(bookId, otherId);

  await stop();
  url = await start();
  const saved = await (await fetch(url)).json();
  assert.ok(saved.read.some(book => book.id === '84'));
  assert.equal(saved.read.find(book => book.id === '84').rating, 5);
  const cleared = await (await change(url + '/84', 'PATCH', { rating: null })).json();
  assert.equal(cleared.read.find(book => book.id === '84').rating, null);
  assert.equal((await change(url + '/missing', 'PATCH', { rating: 3 })).status, 404);
  const added = saved.wishlist.find(book => book.id === bookId);
  assert.equal(added.title, '动态书架测试');
  assert.equal(added.author, '测试作者');
  assert.equal(added.topic, 'ideas');
  assert.equal(added.hasGuide, false);
  assert.equal(added.hasReflection, false);
  assert.equal(saved.wishlist.find(book => book.id === otherId).topic, 'other');
  assert.equal((await change(url + '/missing', 'PATCH', { status: 'read' })).status, 404);

  const reverted = await (await change(url + '/84', 'PATCH', { status: 'wishlist' })).json();
  assert.equal(reverted.read.length, 83);
  assert.ok(reverted.wishlist.some(book => book.id === '84' && book.hasGuide));
  console.log('通过：默认书目、状态移动和恢复、书名去重、并发新增、真实内容状态及重启保留。');
} finally {
  if (server) await stop();
  await rm(directory, { recursive: true, force: true });
}
