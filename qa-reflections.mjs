import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(
  'C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
);
const root = process.env.SHUMAI_QA_URL ?? 'http://127.0.0.1:5187';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const desktop = await browser.newPage({ viewport: { width: 1350, height: 990 } });
  await desktop.goto(root + '/library.html?book=01');
  await desktop.getByRole('link', { name: '思考与辨析' }).click({ timeout: 4500 });
  const module = desktop.locator('#reflection');
  await module.getByRole('heading', { name: '思考与辨析' }).waitFor({ timeout: 4500 });
  await module.locator('.reflection-position').first().waitFor({ timeout: 4500 });
  assert.equal(await module.locator('.reflection-position').count(), 2);
  assert.match(await module.locator('.reflection-question').textContent(), /地方|土地|财政/);
  assert.match(await module.textContent(), /为何坚持/);
  assert.match(await module.textContent(), /什么条件下成立/);
  assert.equal(await desktop.evaluate(() => location.hash), '#reflection');
  await module.getByText('依据与延伸阅读', { exact: true }).click();
  assert.ok(await module.locator('details a[href^="https://"]').first().isVisible());
  await module.scrollIntoViewIfNeeded();
  await module.screenshot({ path: fileURLToPath(new URL('./qa/reflection-desktop.png', import.meta.url)) });

  const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await mobile.goto(root + '/library.html?book=06#reflection');
  await mobile.locator('.reflection-position').first().waitFor({ timeout: 5500 });
  assert.equal(await mobile.locator('.reflection-position').count(), 2);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.locator('#reflection').screenshot({ path: fileURLToPath(new URL('./qa/reflection-mobile.png', import.meta.url)) });

  await desktop.goto(root + '/reader.html?book=tianxia');
  const readerLink = desktop.locator('#reflection-entry');
  await readerLink.waitFor();
  assert.match(await readerLink.getAttribute('href'), /book=73#reflection$/);
  await desktop.locator('#book-select').selectOption('china-spirit');
  assert.match(await readerLink.getAttribute('href'), /book=72#reflection$/);

  await desktop.goto(root + '/library.html');
  await desktop.locator('#read-list li').first().waitFor();
  const requests = await desktop.evaluate(() => performance.getEntriesByType('resource').map(entry => entry.name));
  assert.ok(requests.every(url => !url.includes('/reflections/')));
  console.log('通过：全书思考入口、双立场、来源展开、手机直达、精读切书和按需加载。');
} finally {
  await browser.close();
}
