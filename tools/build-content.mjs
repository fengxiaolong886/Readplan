import {writeFile,readFile,readdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {books,checkLibrary} from './library-content.mjs';
const checked=await checkLibrary();
const results=Object.entries(checked).flatMap(([bookId,items])=>items.map(r=>({...r,bookId})));
const python = process.env.SHUMAI_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
for (const script of ['build-all-sources.py', 'build-library-sources.py']) {
  const scriptPath = fileURLToPath(new URL(script, import.meta.url));
  execFileSync(python, [scriptPath], { stdio: 'inherit' });
}
await writeFile(new URL('../dist/chapter-registry.js',import.meta.url),'// Generated from canonical book config and chapter packages.\nexport {chapterSources} from "./chapter-sources.js";\nexport {librarySources} from "./library-sources.js";\nexport const libraryBooks = '+JSON.stringify(books)+';\nexport const libraryPackages = '+JSON.stringify(Object.fromEntries(Object.entries(checked).map(([key,items])=>[key,items.map(r=>r.pack)])),null,2)+';\nexport const chapterPackages = libraryPackages["china-spirit"];\n');
await import('./build-illustrations.mjs');
for(const name of ['chapter-content.js','chapter1.js','chapter1-guides.js','library-model.js'])await writeFile(new URL('../dist/'+name,import.meta.url),await readFile(new URL('../src/'+name,import.meta.url)));
for(const {pack,report,bookId} of results){
const chapterName=books[bookId].units.find(u=>u.number===pack.chapter.number).label;
const lines=['# '+chapterName+'理解分析（由章节包生成）','',pack.learning.core.plain,'',pack.learning.core.explanation,'','来源：'+pack.source.file+' / '+pack.source.sha256,'','状态：AI辅助初稿；人工复核与读者试读均待完成。',''];
lines.push('## 导读分段理由','',pack.analysis.tourRationale,'');
for(const id of pack.analysis.tour){const g=pack.analysis.guides[id];lines.push('## '+g.title,'');for(const p of g.paragraphs)lines.push(p.text,'','依据：'+p.blocks.join('、'),'');}
for(const branch of pack.learning.branches)lines.push('## '+branch.title,'',branch.explanation,'','依据：'+branch.refs.join('、'),'');
for(const bridge of pack.learning.bridges)lines.push('## '+bridge.title,'',bridge.explanation,'','性质：'+bridge.origin+'；依据：'+bridge.refs.join('、'),'');
for(const example of pack.learning.deepReads){lines.push('## '+example.title,'');for(const stage of example.stages)lines.push('### '+stage.title,'',stage.text,'','依据：'+stage.refs.join('、'),'');lines.push('理解落点：'+example.takeaway,'','边界：'+example.limit,'');}
lines.push('## 理解自检','');for(const check of pack.learning.checkpoints)lines.push('- '+check.question,'','参考理解：'+check.reference,'');
await writeFile(new URL('../'+books[bookId].sourcePath.replace(/book\.json$/,chapterName+'分析.md'),import.meta.url),lines.join('\n'));
console.log(`Built ${pack.id} revision ${pack.revision}; source/structure passed; human review ${report.humanReview}, reader trial ${report.readerTrial}.`);
}
