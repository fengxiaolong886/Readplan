import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createShumaiServer } from './server.mjs';

const { chromium } = createRequire(import.meta.url)(
  'C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
);
const directory = await mkdtemp(path.join(tmpdir(), 'shumai-shelf-qa-'));
const server = createShumaiServer({ shelfFile: path.join(directory, 'shelf.json') }).listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port;
let browser;
const errors = [];
const screen = name => fileURLToPath(new URL('./qa/shelf-management-' + name + '.png', import.meta.url));

try {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 870 } });
  const home = await desktop.newPage();
  const shelf = await desktop.newPage();
  for (const page of [home, shelf]) page.on('pageerror', error => errors.push(error.message));
  await home.goto(base);
  const count = (key, value) => home.locator('[data-count="' + key + '"]').getByText(String(value), { exact: true }).waitFor();
  await count('read', 83);
  await shelf.goto(base);
  await shelf.getByRole('link', { name: '增加待读' }).click();
  const dialog = shelf.getByRole('dialog', { name: '增加待读' });
  await dialog.waitFor();
  assert.equal(await dialog.getByLabel('书名').evaluate(input => input === document.activeElement), true);
  await dialog.getByLabel('书名').fill('置身事内');
  await dialog.getByRole('button', { name: '加入待读' }).click();
  await dialog.getByText('书架上已有这本书，可以按书名查找。').waitFor();
  await dialog.getByLabel('书名').fill('书架验证用书');
  await dialog.getByLabel('作者').fill('测试作者');
  await dialog.getByLabel('主题').selectOption('literature');
  await shelf.screenshot({ path: screen('desktop') });
  await dialog.getByRole('button', { name: '加入待读' }).click();
  await shelf.locator('#shelf-feedback').getByText('《书架验证用书》已加入待读。').waitFor();
  const newCover = shelf.getByRole('link', { name: /书架验证用书/ }).locator('.book-art');
  assert.equal(await newCover.getAttribute('data-title'), '书架验证用书');
  assert.equal(await newCover.locator('img').count(), 0);
  const shelfRating = shelf.getByRole('group', { name: '《书架验证用书》评分' });
  await shelfRating.getByRole('button', { name: '4 星' }).click();
  await shelfRating.locator('[aria-pressed="true"]').waitFor();
  assert.equal(await shelfRating.locator('[aria-pressed="true"]').getAttribute('aria-label'), '4 星');
  await count('wishlist', 6);
  await count('guides', 88);
  await home.locator('#home-wishlist').getByText('书架验证用书').waitFor();

  await shelf.getByRole('button', { name: '将《大汉帝国在巴蜀》标为已读' }).click();
  await shelf.locator('#shelf-feedback').getByText('《大汉帝国在巴蜀》已移到已读。').waitFor();
  await count('wishlist', 5);
  await count('read', 84);
  await home.locator('#home-wishlist').getByText('大汉帝国在巴蜀').waitFor({ state: 'detached' });
  await shelf.reload();
  await shelf.getByRole('link', { name: /书架验证用书/ }).click();
  await shelf.getByRole('heading', { name: '书架验证用书' }).waitFor();
  const guideRating = shelf.getByRole('group', { name: '《书架验证用书》评分' });
  const fourStars = guideRating.getByRole('button', { name: '4 星' });
  assert.equal(await fourStars.getAttribute('aria-pressed'), 'true');
  await fourStars.click();
  await shelf.getByText('已清除《书架验证用书》的评分。').waitFor();
  assert.equal(await guideRating.locator('[aria-pressed="true"]').count(), 0);
  await shelf.getByText('这本书还没有导读和思考内容。').waitFor();
  await shelf.getByRole('button', { name: '标为已读', exact: true }).click();
  await shelf.getByRole('button', { name: '移回待读' }).waitFor();
  await count('read', 85);
  await shelf.getByRole('button', { name: '移回待读' }).click();
  await shelf.getByRole('button', { name: '标为已读', exact: true }).waitFor();
  await count('read', 84);

  await shelf.goto(base + '/library.html?book=84');
  await shelf.getByRole('heading', { name: '一分钟回忆' }).waitFor();
  await shelf.getByRole('link', { name: '思考与辨析' }).click();
  await shelf.getByRole('heading', { name: '观点与论据' }).waitFor();
  assert.equal(await shelf.locator('#reader-status').textContent(), '已读');

  const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.goto(base + '/library.html?status=wishlist');
  await mobile.getByRole('button', { name: '将《书架验证用书》标为已读' }).waitFor();
  assert.equal(await mobile.locator('#wishlist-list li').count(), 5);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.screenshot({ path: screen('mobile') });
  assert.deepEqual(errors, []);
  console.log('通过：桌面和手机新增入口、重复提醒、状态来回移动、刷新保留、首页跨标签同步及既有导读和思考连接。');
} finally {
  if (browser) await browser.close();
  const closed = once(server, 'close');
  server.close();
  await closed;
  await rm(directory, { recursive: true, force: true });
}
