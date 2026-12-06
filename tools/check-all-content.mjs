import {writeFile} from 'node:fs/promises';
import {checkLibrary} from './library-content.mjs';
const checked=await checkLibrary();
const reports=Object.values(checked).flatMap(items=>items.map(r=>r.report));
await writeFile(new URL('../qa/content-all.json',import.meta.url),JSON.stringify({scope:'两本书已登记的全部篇目',mechanicalChecks:'passed',chapters:reports,limits:'程序检查不能证明概括忠实或理解效果；人审及真实试读待完成。'},null,2)+'\n');
console.log(`PASS: ${Object.keys(checked).length} books / ${reports.length} packages pass source, quotation, coverage and structure; human review and reader trial remain pending.`);
