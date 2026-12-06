import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(
  'C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
);
const base = process.env.SHUMAI_QA_URL ?? 'http://127.0.0.1:5187';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 920 } });
  const response = await page.goto(base + '/library.html?book=72#illustrations');
  assert.equal(response.status(), 200);
  const section = page.locator('#illustrations');
  await section.getByRole('heading', { name: '原书插图' }).waitFor({ timeout: 4000 });
  assert.equal(await section.locator('figure').count(), 36);
  assert.equal(await section.getByRole('heading', { level: 3 }).count(), 10);
  const images = await section.locator('img').evaluateAll(items => items.map(i => i.src));
  await Promise.all(images.map(async url => assert.ok((await page.request.get(url)).ok(), url)));
  await section.locator('button').first().click();
  const dialog = page.getByRole('dialog', { name: '查看原图' });
  await dialog.waitFor();
  assert.ok(await dialog.locator('img').evaluate(async image => { await image.decode(); return image.naturalWidth > 0; }));
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.screenshot({ path: fileURLToPath(new URL('./qa/illustrations-desktop.png', import.meta.url)) });
  const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await mobile.goto(base + '/library.html?book=72');
  await mobile.getByRole('link', { name: '原书插图' }).click();
  assert.equal(new URL(mobile.url()).hash, '#illustrations');
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.screenshot({ path: fileURLToPath(new URL('./qa/illustrations-mobile.png', import.meta.url)) });
  await page.goto(base + '/library.html?book=73#illustrations');
  await page.getByText('项目保存的这个电子版正文没有插图。').waitFor();
  const catalog = JSON.parse(await readFile(new URL('./content/public-illustrations.json', import.meta.url), 'utf8'));
  for (const [id, book] of Object.entries(catalog)) {
    const expected = book.chapters.flatMap(chapter => chapter.images);
    await page.goto(base + '/library.html?book=' + id + '#illustrations');
    await section.getByRole('heading', { name: '原书插图' }).waitFor({ timeout: 4000 });
    assert.equal(await section.locator('#illustrations-summary').textContent(), `${book.edition} · ${expected.length} 张`);
    const figures = section.locator('figure');
    assert.equal(await figures.count(), expected.length);
    const images = await figures.locator('img').evaluateAll(items => items.map(i => i.src));
    await Promise.all(images.map(async url => assert.ok((await page.request.get(url)).ok(), url)));
    assert.ok(await page.evaluate(async urls => (await Promise.all(urls.map(async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image.naturalWidth > 0;
    }))).every(Boolean), images));
    assert.deepEqual(await section.locator('.illustration-source').evaluateAll(items => items.map(i => i.href)),
      book.chapters.map(chapter => chapter.source));
    await figures.first().getByRole('button').click();
    assert.ok(await dialog.locator('img').evaluate(async image => { await image.decode(); return image.naturalWidth > 0; }));
    await page.keyboard.press('Escape');
    await page.screenshot({ path: fileURLToPath(new URL('./qa/illustrations-' + id + '.png', import.meta.url)) });
  }
  const shelf = JSON.parse(await readFile(new URL('./dist/reading-2026/books.json', import.meta.url), 'utf8'));
  const withoutIllustrations = [...shelf.read, ...shelf.wishlist].find(book => !book.deepLink && !catalog[book.id]);
  assert.ok(withoutIllustrations, '需要一本暂无插图的书检查空状态');
  await page.goto(base + '/library.html?book=' + withoutIllustrations.id);
  await page.getByRole('heading', { name: '一分钟回忆' }).waitFor();
  assert.equal(await page.getByRole('link', { name: '原书插图' }).count(), 0);
  console.log(`通过：36 张原 EPUB 插图、${Object.keys(catalog).length} 本书的公开插图、来源和放大、手机及无来源书目。`);
} finally {
  await browser.close();
}
