import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { mkdir, mkdtemp, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createShumaiServer } from './server.mjs';

const { chromium } = createRequire(import.meta.url)(
  'C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
);
const directory = await mkdtemp(path.join(tmpdir(), 'shumai-reading-qa-'));
let url = process.env.SHUMAI_QA_URL;
let server;
let browser;
const output = new URL('./qa/', import.meta.url);

try {
  if (!url) {
    server = createShumaiServer({ shelfFile: path.join(directory, 'shelf.json') }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    url = 'http://127.0.0.1:' + server.address().port;
  }
  await mkdir(output, { recursive: true });
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  desktop.on('pageerror', error => errors.push(error.message));
  await desktop.goto(url);
  await desktop.getByRole('link', { name: '书架', exact: true }).waitFor();
  const readingTheme = () => desktop.evaluate(() => ({
    background: getComputedStyle(document.documentElement).getPropertyValue('--ground').trim(),
    accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),
    font: getComputedStyle(document.body).fontFamily,
  }));
  const homeTheme = await readingTheme();
  const resources = () => desktop.evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname));
  await desktop.getByRole('link', { name: '书架', exact: true }).click();
  await desktop.locator('#read-list li').first().waitFor();
  assert.equal(homeTheme.background, '#050913');
  assert.equal(homeTheme.accent, '#75dafa');
  assert.match(homeTheme.font, /Public Sans/);
  assert.deepEqual(await readingTheme(), homeTheme);
  assert.equal(await desktop.locator('#read-list li').count(), 83);
  assert.equal(await desktop.locator('#wishlist-list li').count(), 5);
  assert.equal(await desktop.locator('#read-list a:text-is("原文精读")').count(), 2);
  assert.equal(await desktop.locator('canvas').count(), 0);
  const covers = desktop.locator('#shelf .book-art img');
  assert.equal(await covers.count(), 88);
  await covers.first().evaluate(image => image.decode());
  const shelfResources = await resources();
  assert.equal(shelfResources.filter(path => /guides\//.test(path)).length, 0);
  await desktop.screenshot({ path: fileURLToPath(new URL('reading-2026-shelf.png', output)) });

  await desktop.getByLabel('查找书名').fill('置身事内');
  assert.equal(await desktop.locator('#read-list li').count(), 1);
  assert.equal(await desktop.locator('#wishlist-section').isVisible(), false);
  await desktop.getByRole('link', { name: '置身事内' }).click();
  await desktop.getByRole('heading', { name: '一分钟回忆' }).waitFor();
  assert.equal(await desktop.locator('article h1').textContent(), '置身事内：中国政府与经济发展');
  assert.ok(await desktop.locator('article a[href^="https://"]').count() >= 7);
  const guideResources = await resources();
  assert.deepEqual(guideResources.filter(path => /guides\//.test(path)), ['/reading-2026/guides/01.md']);
  assert.equal(guideResources.some(path => path.endsWith('/covers.json')), false);
  assert.ok([...shelfResources, ...guideResources].every(path => !/vendor|cosmos|chapter-registry/.test(path)));
  await desktop.getByRole('link', { name: '返回书架' }).click();
  await desktop.getByRole('link', { name: '置身事内' }).waitFor();
  assert.equal(await desktop.getByLabel('查找书名').inputValue(), '置身事内');
  await desktop.getByLabel('查找书名').fill('不存在的书');
  assert.equal(await desktop.getByRole('status').textContent(), '没有找到匹配的书名。');
  await desktop.getByLabel('查找书名').fill('有一类战犯叫参谋');
  assert.equal(await desktop.locator('#read-list li').count(), 1);
  assert.equal(await desktop.locator('#read-list li a').textContent(), '有一种战犯叫参谋');
  await desktop.getByLabel('查找书名').fill('天下格局');
  await desktop.locator('#read-list').getByRole('link', { name: '原文精读', exact: true }).click();
  await desktop.getByRole('heading', { name: '天下格局', exact: true }).first().waitFor();
  assert.equal(new URL(desktop.url()).searchParams.get('book'), 'tianxia');
  assert.deepEqual(await readingTheme(), homeTheme);

  const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.goto(url + '/library.html');
  await mobile.locator('#read-list .book-art img').first().evaluate(image => image.decode());
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(await mobile.locator('#read-list').evaluate(list => getComputedStyle(list).gridTemplateColumns.split(' ').length), 3);
  await mobile.screenshot({ path: fileURLToPath(new URL('reading-2026-shelf-mobile.png', output)) });
  await mobile.goto(url + '/library.html?book=85');
  await mobile.locator('article h1').waitFor();
  assert.match(await mobile.locator('article h1').textContent(), /汴京之围/);
  assert.equal(await mobile.locator('#reader-status').textContent(), '待读');
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.screenshot({ path: fileURLToPath(new URL('reading-2026-guide-mobile.png', output)) });
  await mobile.goto(url + '/library.html?book=missing');
  await mobile.getByText('找不到这本书。').waitFor();
  assert.deepEqual(errors, []);
  console.log('通过：书目与封面数量、桌面和手机书架、搜索与返回、按需加载导读、来源链接、精读入口、非法书号。');
} finally {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await rmdir(directory);
}
