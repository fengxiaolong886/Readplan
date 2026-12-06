import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)(
  'C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
);
const base = process.env.SHUMAI_QA_URL ?? 'http://127.0.0.1:5187';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
const testPage = async options => {
  const page = await browser.newPage(options);
  page.on('pageerror', error => errors.push(error.message));
  return page;
};

try {
  const desktop = await testPage({ viewport: { width: 1440, height: 1024 } });
  await desktop.goto(base);
  await desktop.getByRole('heading', { name: '阅读总览', exact: true }).waitFor({ timeout: 3500 });
  await desktop.locator('[data-count="read"]').filter({ hasText: '83' }).waitFor({ timeout: 3500 });
  for (const [key, count] of Object.entries({ read: '83', wishlist: '5', guides: '88', deep: '2' })) {
    assert.equal(await desktop.locator('[data-count="' + key + '"]').textContent(), count);
  }
  await desktop.locator('#topic-chart').waitFor();
  assert.match(await desktop.locator('#topic-chart').getAttribute('style'), /conic-gradient/);
  assert.equal(await desktop.locator('#status-chart').getAttribute('data-total'), '88');
  for (const key of ['read', 'wishlist']) {
    const count = key === 'read' ? 83 : 5;
    await desktop.locator('[data-share="' + key + '"]').waitFor();
    const share = await desktop.locator('[data-share="' + key + '"]').textContent();
    assert.equal(share, Math.round(count / 88 * 100) + '%');
  }
  for (const selector of ['.hero-image', '.wishlist-image']) {
    const photo = desktop.locator(selector);
    await photo.scrollIntoViewIfNeeded();
    assert.ok(await photo.evaluate(async img => {
      await img.decode();
      return img.naturalWidth > 0;
    }));
  }
  await desktop.evaluate(() => scrollTo(0, 0));
  assert.doesNotMatch(await desktop.locator('body').innerText(), /2026|年度|今年/);
  assert.equal(await desktop.locator('#home-wishlist li').count(), 5);
  assert.equal(await desktop.locator('#home-deep li').count(), 2);
  assert.equal(await desktop.locator('canvas').count(), 0);
  const resources = await desktop.evaluate(() => performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname));
  assert.ok(resources.every(path => !/vendor|cosmos|chapter-registry|guides\//.test(path)));
  await desktop.screenshot({ path: fileURLToPath(new URL('./qa/home-desktop.png', import.meta.url)), fullPage: true });

  for (const [status, key, expectedCount] of [['read', 'read', 83], ['wishlist', 'wishlist', 5]]) {
    await desktop.goto(base);
    await desktop.locator('[data-count="' + key + '"]').filter({ hasText: String(expectedCount) }).click();
    await desktop.locator('#' + key + '-list li').first().waitFor();
    assert.equal(new URL(desktop.url()).pathname, '/library.html');
    assert.equal(new URL(desktop.url()).searchParams.get('status'), status);
    assert.equal(await desktop.locator('#' + key + '-list li').count(), expectedCount);
    assert.equal(await desktop.locator('#' + (key === 'read' ? 'wishlist' : 'read') + '-section').isVisible(), false);
  }

  await desktop.goto(base);
  const history = desktop.locator('[data-topic="history"]');
  const expected = Number(await history.locator('.topic-count').textContent());
  await history.click();
  await desktop.locator('#read-list li').first().waitFor();
  assert.equal(await desktop.locator('#read-list li').count(), expected);
  assert.equal(await desktop.locator('#wishlist-section').isVisible(), false);
  await desktop.locator('#read-list li a').first().click();
  await desktop.locator('article h1').waitFor();
  await desktop.getByRole('link', { name: '返回书架' }).click();
  await desktop.locator('#read-list li').first().waitFor();
  assert.equal(new URL(desktop.url()).searchParams.get('topic'), 'history');
  assert.equal(await desktop.locator('#read-list li').count(), expected);

  await desktop.goto(base);
  await desktop.getByLabel('按书名查找').fill('万历十五年');
  await desktop.getByRole('button', { name: '查找' }).click();
  await desktop.locator('#read-list li').first().waitFor();
  assert.equal(await desktop.locator('#read-list li').count(), 1);
  assert.equal(await desktop.locator('#read-list li a').textContent(), '万历十五年');

  const mobile = await testPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await mobile.goto(base);
  await mobile.locator('#home-wishlist li').first().waitFor();
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.screenshot({ path: fileURLToPath(new URL('./qa/home-mobile.png', import.meta.url)), fullPage: true });
  await mobile.getByRole('link', { name: '汴京之围', exact: true }).click();
  await mobile.locator('article h1').waitFor();
  assert.match(await mobile.locator('article h1').textContent(), /汴京之围/);

  await mobile.goto(base + '/reading-2026/index.html?book=01');
  await mobile.locator('article h1').waitFor();
  assert.equal(new URL(mobile.url()).pathname, '/library.html');
  assert.equal(new URL(mobile.url()).searchParams.get('book'), '01');
  assert.doesNotMatch(await mobile.locator('article > p').first().textContent(), /2026\s*已读/);

  for (const [query, book] of [['book=china-spirit', 'china-spirit'], ['book=tianxia', 'tianxia'], ['view=classic', 'china-spirit']]) {
    await desktop.goto(base + '/?' + query);
    await desktop.waitForSelector('#sidebar[data-book="' + book + '"]');
    assert.equal(new URL(desktop.url()).pathname, '/reader.html');
    assert.ok(await desktop.locator('#graph').count());
  }
  assert.deepEqual(errors, []);
  console.log('通过：首页真实数据、主题筛选、书名搜索、手机视图、待读与旧精读链接。');
} finally {
  await browser.close();
}
