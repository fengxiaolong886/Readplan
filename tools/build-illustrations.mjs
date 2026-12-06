import assert from 'node:assert/strict';
import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { libraryBooks, libraryPackages, librarySources } from '../dist/chapter-registry.js';

const root = new URL('../', import.meta.url);
const readJson = async name => JSON.parse(await readFile(new URL(name, root), 'utf8'));
const shelf = await readJson('dist/reading-2026/books.json');
const index = {};
for (const book of [...shelf.read, ...shelf.wishlist]) {
  if (!book.deepLink) continue;
  const key = new URL(book.deepLink, root).searchParams.get('book');
  const edition = libraryBooks[key];
  const extracted = await readJson(edition.sourcePath);
  const documents = new Map(extracted.documents.map(doc => [doc.id, doc]));
  const chapters = [];
  for (const unit of edition.units) {
    const sources = librarySources[key][unit.number];
    const rawImages = documents.get(unit.document).images;
    assert.deepEqual(sources.images.map(image => path.posix.basename(image.url)),
      rawImages.map(image => path.posix.basename(image.src)), `${key}/${unit.label} 原图数量或顺序有差异`);
    if (!sources.images.length) continue;
    const title = libraryPackages[key].find(pack => pack.chapter.number === unit.number).chapter.title;
    const images = sources.images.map(({ url, caption }) => ({ url, caption }));
    await Promise.all(images.map(image => access(new URL('dist/' + image.url, root))));
    chapters.push({ label: unit.label, title, images });
  }
  index[book.id] = { publisher: edition.publisher, chapters };
}
const publicSources = await readJson('content/public-illustrations.json');
const bookIds = new Set([...shelf.read, ...shelf.wishlist].map(book => book.id));
for (const [id, edition] of Object.entries(publicSources)) {
  assert.ok(bookIds.has(id) && !index[id], `无法登记公开插图书号 ${id}`);
  for (const chapter of edition.chapters) {
    assert.equal(new URL(chapter.source).protocol, 'https:');
    for (const image of chapter.images) {
      assert.ok(image.url.startsWith(`readings/public-illustrations/${id}/`));
      await access(new URL('dist/' + image.url, root));
    }
  }
  index[id] = edition;
}
await writeFile(new URL('dist/reading-2026/illustrations.json', root), JSON.stringify(index, null, 2) + '\n');
console.log('Built source illustrations:', Object.fromEntries(Object.entries(index)
  .map(([id, book]) => [id, book.chapters.reduce((sum, chapter) => sum + chapter.images.length, 0)])));
