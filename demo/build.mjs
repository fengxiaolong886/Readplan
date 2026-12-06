import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const output = '_site';
const tracked = execFileSync('git', ['ls-files', '-z', '--', 'dist/'], { encoding: 'utf8' }).split('\0').filter(Boolean);
for (const file of tracked) {
  const to = output + '/' + file.slice(5);
  await mkdir(dirname(to), { recursive: true });
  await cp(file, to);
}

const id = 'public-demo';
const title = '给旧地图画一个新标记';
const author = '书脉展示样章';
const paragraphs = [
  '小林整理祖父的地图时，发现有一座桥被墨水划掉了。他原以为那是一处错误，到了河边才知道，桥在多年前被洪水冲走。祖父划去的是走法，留下的却是渡河这个问题。',
  '地图交到一个新读者手里，标记的意义也发生了变化。小林在原来的黑线旁画了一条虚线，并写下今天能过河的位置。两个人没有一起旅行，但在同一张纸上各自留下了判断的证据。',
];
const blocks = paragraphs.map((text, index) => ({
  id: 'demo-p0000' + (index + 1), document_id: 'demo', kind: 'p', text,
  source: { file: '展示样章', href: 'reader.html' }, links: [], images: [],
}));
const source = { file: '自写展示样章', href: 'reader.html',
  sha256: createHash('sha256').update(paragraphs.join('\n')).digest('hex') };
const node = (id, title, kind, pos, body, index) => ({
  id, title, label: title, kind, pos, nature: '样章分析', body,
  reason: body, limit: '以样章两段文字为限。', blocks: [blocks[index].id],
  evidence: [{ block: blocks[index].id, quote: blocks[index].text }],
});
const nodes = [
  node('demo-root', '地图怎样保存判断', 'root', [0, 2, 2], '地图上的不同标记记录了路线发生改变的理由。', 0),
  node('demo-old', '被划掉的桥', 'group', [-5, -2, 0], '墨线保存了原来路线与改变路线的理由。', 0),
  node('demo-new', '新画的虚线', 'group', [5, -1, -4], '虚线标出现在能过河的位置，读者能同时看到历史与现状。', 1),
];
const tour = nodes.slice(1).map(node => node.id);
const edges = nodes.slice(1).map(node => ({
  from: nodes[0].id, to: node.id, type: '论述材料', origin: 'interpretation', verified: false,
  explanation: node.body, evidence: node.blocks,
}));
const guides = Object.fromEntries(nodes.map(node => [node.id, {
  title: node.title, coveredNodes: [node.id], materials: node.blocks, original: node.blocks,
  paragraphs: [{ text: node.body, blocks: node.blocks }],
}]));
const pack = {
  id: 'public-demo-1', revision: 1, schemaVersion: '1.1.0',
  chapter: { number: 1, title, genre: '短篇', sourceAuthor: author }, source,
  analysis: { nodes, edges, tour, guides, limitations: ['自写样章'], tourRationale: '从旧路到新路。' },
  learning: {
    core: { question: '为什么划掉的桥仍值得留在地图上？', plain: '标记可以保存判断。', explanation: nodes[0].body, scope: '自写样章的两段文字。', refs: blocks.map(block => block.id) },
    branches: nodes.slice(1).map(node => ({ title: node.title, explanation: node.body, nodeIds: [node.id], refs: node.blocks })),
    concepts: [], bridges: [], deepReads: [], checkpoints: [], unresolved: [],
  },
  production: { status: '公开样章', humanReview: { status: 'pending' }, readerTrial: { status: 'pending' } },
};
const books = { [id]: { id, title, shortTitle: title, author, publisher: '书脉', year: '公开演示', entry: 1, units: [{ number: 1, label: '样章' }] } };
await writeFile(output + '/chapter-registry.js', [
  'export const libraryBooks = ' + JSON.stringify(books),
  'export const libraryPackages = ' + JSON.stringify({ [id]: [pack] }),
  'export const librarySources = ' + JSON.stringify({ [id]: { 1: { source, blocks, images: [] } } }),
].join(';\n') + ';\n');
await cp('demo/catalog.js', output + '/reading-2026/catalog.js');
await mkdir(output + '/reading-2026/guides', { recursive: true });
await mkdir(output + '/reading-2026/reflections', { recursive: true });
await writeFile(output + '/reading-2026/guides/map.md',
  '# '+title+'\n\n## 先看改动留下了什么\n\n划去的桥保存了改变路线的证据，虚线记录今天可行的办法。\n\n## 回到文字\n\n比较两段中描述「黑线」和「虚线」的位置，再读最后一句。\n');
await writeFile(output + '/reading-2026/reflections/map.json', JSON.stringify({
  question: '为什么保留已经失效的路线？',
  writing: '两种线并置，让读者从地图上看见判断发生变化的过程。',
  limits: '这是一篇原创展示短文，只讨论故事里两人的选择。',
  positions: [
    { label: '保留旧线', claim: '旧线可以保存历史证据。', evidence: '桥被洪水冲走后仍留有墨线。', limit: '旧线需要清楚注明已失效。' },
    { label: '优先突出新线', claim: '地图应让新读者先找到可走的路。', evidence: '小林用虚线标出今天能过河的位置。', limit: '突出新线仍可保留旧线的解释。' },
  ],
  disagreement: '两种做法对导航和记录历史的优先次序不同。',
  persistence: '地图在不同场景里承担不同任务。',
  conditions: '读者能清楚辨别哪条路线当前可用。',
  prompt: '你会怎样设计图例，既保留历史又避免误走？',
  sources: [],
}));

async function customize(file, transform) {
  const to = output + '/' + file;
  await writeFile(to, transform(await readFile(to, 'utf8')));
}
await customize('chapter-content.js', text => text.replace("activeBookId='china-spirit'", "activeBookId='public-demo'"));
await customize('app.js', text => text
  .replace("let chapterPackages=libraryPackages['china-spirit'];", "let chapterPackages=libraryPackages['public-demo'];")
  .replace("initialBook:'china-spirit'", "initialBook:'public-demo'")
  .replace("'16篇已接入原文':'十章已接入原文'", "'16篇已接入原文':'示例样章已接入'")
  .replace("state.tourScope=state.mode==='firstchapter'?", "if(activeBookId==='public-demo'&&state.mode!=='firstchapter')openChapter(1);state.tourScope=state.mode==='firstchapter'?"));
await customize('reader.html', text => text.replace(/<select id="book-select"[^>]*>[\s\S]*?<\/select>/,
  '<select id="book-select" aria-label="选择书籍"><option value="public-demo">' + title + '</option></select>'));
