import {readFile,readdir} from 'node:fs/promises';
import {checkContentFile} from './validate-content.mjs';
const root=new URL('../',import.meta.url);
export const books=JSON.parse(await readFile(new URL('content/books.json',root),'utf8'));
export async function checkLibrary(){
 const result={};
 for(const [id,book] of Object.entries(books)){
  const dir=new URL(book.packageFolder+'/',root),files=(await readdir(dir)).filter(n=>/^\d\d\.json$/.test(n)).sort();
  if(files.length!==book.units.length)throw new Error(id+': incomplete package count');
  result[id]=[];
  for(const unit of book.units){
   const checked=await checkContentFile(new URL(String(unit.number).padStart(2,'0')+'.json',dir),new URL(book.sourcePath,root));
   if(checked.pack.chapter.number!==unit.number||checked.pack.source.document_id!==unit.document)throw new Error(id+': unit/source mismatch');
   result[id].push(checked);
  }
 }
 const ids=Object.values(result).flat().flatMap(r=>r.pack.analysis.nodes.map(n=>n.id));
 if(ids.length!==new Set(ids).size)throw new Error('Node IDs collide across books');
 return result;
}
