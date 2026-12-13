import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createShumaiServer } from './server.mjs';

const { chromium } = createRequire(import.meta.url)(
  'C:/Users/xlfen/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'
);
const server = createShumaiServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  desktop.on('pageerror', error => errors.push(error.message));
  await desktop.goto(base);
  await desktop.getByRole('link', { name: '思想宇宙', exact: true }).click();
  await desktop.locator('#graph[data-rendered="true"] canvas').waitFor();
  await desktop.getByRole('heading', { name: '奥威尔为什么一面赞同哈耶克，一面反对他？' }).waitFor();
  await desktop.getByRole('button', { name: '放大', exact: true }).click();
  await desktop.getByRole('button', { name: '复位', exact: true }).click();
  await desktop.getByLabel('查找当前主题节点').fill('哈耶克');
  const nodeList = desktop.getByRole('list', { name: '可选节点' });
  assert.equal(await nodeList.getByRole('button').count(), 1);
  await nodeList.getByRole('button', { name: '通往奴役之路' }).click();
  await desktop.getByText('展开论证与写法', { exact: true }).click();
  await desktop.getByRole('heading', { name: '交通规则比喻在做什么' }).waitFor();
  await desktop.getByRole('button', { name: /支持.*通往奴役之路/ }).click();
  await desktop.getByText('书内论述的整理 · 支持').waitFor();
  assert.equal(await desktop.getByRole('link', { name: '打开书脉导读' }).getAttribute('href'), './library.html?book=23');
  await desktop.getByRole('button', { name: /补充.*动物农场/ }).click();
  await desktop.getByText('AI 辅助分析推断 · 补充').waitFor();
  await desktop.getByRole('button', { name: /质疑.*公共保障/ }).click();
  await desktop.getByText('待验证关联 · 质疑').waitFor();
  await desktop.getByRole('button', { name: /质疑.*奥威尔的书评/ }).click();
  await desktop.getByRole('link', { name: /Grounds for Dismay/ }).waitFor();
  await desktop.getByRole('heading', { name: '书评里真实存在的争点' }).waitFor();
  await desktop.getByRole('button', { name: '财富能解决哪些问题？', exact: true }).first().click();
  await nodeList.getByRole('button', { name: '沉思录' }).waitFor();
  assert.equal(await nodeList.getByRole('button', { name: '动物农场' }).count(), 0);
  await desktop.getByLabel('长期研究问题').fill('制度如何自我修正？');
  await desktop.getByRole('button', { name: '新增问题' }).click();
  await desktop.getByLabel('我的观点').fill('第一版：观察规则是否公开。');
  await desktop.getByLabel('关联证据（选填）').selectOption('law');
  await desktop.getByRole('button', { name: '保存观点版本' }).click();
  await desktop.getByLabel('我的观点').fill('第二版：同时观察申诉机制。');
  await desktop.getByRole('button', { name: '保存观点版本' }).click();
  await desktop.reload();
  const history = desktop.getByRole('list', { name: '观点历史' });
  await history.getByText('第二版：同时观察申诉机制。').waitFor();
  assert.equal(await history.getByRole('listitem').count(), 2);
  const exported = desktop.waitForEvent('download');
  await desktop.getByRole('button', { name: '导出 JSON' }).click();
  const backup = JSON.parse(await readFile(await (await exported).path(), 'utf8'));
  assert.equal(backup.questions[0].versions.length, 2);
  await desktop.getByLabel('导入 JSON').setInputFiles({
    name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  });
  await desktop.getByText('已合并备份，原有记录仍保留。').waitFor();
  assert.equal(await history.getByRole('listitem').count(), 2);
  assert.deepEqual(errors, []);
  await mkdir(new URL('./qa/', import.meta.url), { recursive: true });
  await desktop.evaluate(() => scrollTo(0, 0));
  await desktop.screenshot({ path: fileURLToPath(new URL('./qa/universe-desktop.png', import.meta.url)) });

  const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await mobile.goto(base + '/universe.html');
  await mobile.locator('#graph[data-rendered="true"] canvas').waitFor();
  await mobile.getByRole('navigation', { name: '研究主题' }).getByRole('button', { name: '社会秩序靠什么维持？' }).tap();
  await mobile.getByRole('heading', { name: '同样是修路，三本书会让你看见什么？' }).waitFor();
  await mobile.getByRole('list', { name: '可选节点' }).getByRole('button', { name: '乡土中国' }).tap();
  await mobile.getByRole('button', { name: /补充.*乡土中国/ }).tap();
  await mobile.getByText('AI 辅助分析推断 · 补充').waitFor();
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.screenshot({ path: fileURLToPath(new URL('./qa/universe-mobile.png', import.meta.url)) });
  console.log('通过：桌面和 375px 手机版实际渲染 WebGL、主题筛选、节点搜索、证据、观点修订、刷新与备份。');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
