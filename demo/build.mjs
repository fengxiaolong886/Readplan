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
const shelfPath = output + '/reading-2026';
const catalog = JSON.parse(await readFile(shelfPath + '/books.json', 'utf8'));
catalog.topics.push({ id: 'other', label: '未分类' });
for (const book of [...catalog.read, ...catalog.wishlist]) {
  delete book.deepLink;
  await readFile(shelfPath + '/guides/' + book.id + '.md');
  JSON.parse(await readFile(shelfPath + '/reflections/' + book.id + '.json', 'utf8'));
  book.hasGuide = true;
  book.hasReflection = true;
}
await writeFile(shelfPath + '/books.json', JSON.stringify(catalog));
const covers=JSON.parse(await readFile(shelfPath+'/covers.json','utf8'));
for(const {file} of Object.values(covers)) await readFile(shelfPath+'/'+file);
await writeFile(shelfPath+'/illustrations.json','{}');

async function customize(file, transform) {
  const to = output + '/' + file;
  await writeFile(to, transform(await readFile(to, 'utf8')));
}

await cp('demo/offline.js',output+'/cloud.js');
await cp('demo/cloud.css',output+'/cloud.css');
for (const page of ['index','library','reader','universe']) {
  await customize(page+'.html',text=>text.replace('</head>','<link rel="stylesheet" href="./cloud.css"></head>'));
}
await customize('chapter-registry.js',text=>text+
  "\nimport * as cloud from './cloud.js';\n"+
  "export const privateReader = cloud.connected ? await cloud.asset('reader') : null;\n"+
  "if(privateReader){ Object.assign(libraryBooks,privateReader.libraryBooks); Object.assign(libraryPackages,privateReader.libraryPackages); Object.assign(librarySources,privateReader.librarySources); }\n");
await customize('chapter-content.js',text=>text.replace("activeBookId='china-spirit'","activeBookId='public-demo'"));
await customize('app.js',text=>"import {privateReader} from './chapter-registry.js';\n"+text
  .replace("let chapterPackages=libraryPackages['china-spirit'];","let chapterPackages=libraryPackages['public-demo'];")
  .replace("initialBook:'china-spirit'", "initialBook:'public-demo'")
  .replace(/const rows=await fetch\('\.\/tianxia-extras\.json'.*/, "const rows=privateReader.extras;")
  .replace("const initialBook=", "document.querySelector('#book-select').replaceChildren(...Object.values(libraryBooks).map(book=>new Option(book.title,book.id)));\nconst initialBook=")
  .replace("'16篇已接入原文':'十章已接入原文'", "'16篇已接入原文':bookId==='public-demo'?'示例样章已接入':'十章已接入原文'")
  .replace("state.tourScope=state.mode==='firstchapter'?", "if(activeBookId==='public-demo'&&state.mode!=='firstchapter')openChapter(1);state.tourScope=state.mode==='firstchapter'?"));
await customize('index.html', text => text.replace('逐章回看原文与图谱',
  '公开演示仅保存在当前设备。<a href="./reader.html?book=public-demo">体验公开样章</a>'));
