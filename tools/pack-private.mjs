import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { libraryBooks, libraryPackages, librarySources } from '../dist/chapter-registry.js';

const root = resolve('../Readplan-private');
const remote = execFileSync('git', ['-C',root,'remote','get-url','origin'],{encoding:'utf8'}).trim();
if (remote !== 'https://github.com/fengxiaolong886/Readplan-private.git') throw Error('检查私有仓库路径');
const folder = resolve(root,'mobile');
await mkdir(folder,{recursive:true});
const json = async path => JSON.parse(await readFile(path,'utf8'));
const save = (name,value) => writeFile(resolve(folder,name+'.json'),JSON.stringify(value));
async function embed(file) {
  const type = {'.gif':'gif','.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp','.png':'png'}[extname(file).toLowerCase()];
  if (!type) throw Error(file);
  return 'data:image/'+type+';base64,'+(await readFile('dist/'+file)).toString('base64');
}
const covers = await json('dist/reading-2026/covers.json');
for (const item of Object.values(covers)) item.file = await embed('reading-2026/'+item.file);
await save('covers',covers);
const illustrations = await json('dist/reading-2026/illustrations.json');
for (const [id,book] of Object.entries(illustrations)) {
  for (const chapter of book.chapters) {
    for (const image of chapter.images) image.url = await embed(image.url);
  }
  await save('images-'+id,{[id]:book});
}
for (const chapters of Object.values(librarySources)) {
  for (const chapter of Object.values(chapters)) {
    for (const image of chapter.images) image.url = await embed(image.url);
  }
}
await save('reader',{libraryBooks,libraryPackages,librarySources,extras:await json('dist/tianxia-extras.json')});
const shelf = await json(root+'/data/shelf-state.json');
const fields = {};
for (const [id,value] of Object.entries(shelf.statuses)) fields['status:'+id]={at:1,value};
for (const [id,value] of Object.entries(shelf.ratings??{})) fields['rating:'+id]={at:1,value};
for (const value of shelf.added) fields['book:'+value.id]={at:1,value};
try {
  await writeFile(folder+'/sync.json',JSON.stringify({version:1,fields,questions:[]}),{flag:'wx'});
} catch (error) { if(error.code!=='EEXIST') throw error; }
console.log(Object.keys(covers).length,Object.keys(illustrations).length,Object.keys(libraryBooks));
