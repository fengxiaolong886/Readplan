import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,unlink,rmdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {validateChapterPackage} from '../tools/validate-content.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),runtime=path.join(root,'.runtime');await mkdir(runtime,{recursive:true});
const folder=await mkdtemp(path.join(runtime,'scaffold-')),output=path.join(folder,'chapter.json');
const sourcePath=path.join(root,'data','中国文化的精神','book.json');
const args=[path.join(root,'tools','new-chapter.mjs'),'--id','quality-template-01','--book','quality-template','--source',sourcePath,'--document','d008','--number','1','--output',output];
try{
 const result=spawnSync(process.execPath,args,{encoding:'utf8'});assert.equal(result.status,0,result.stderr);
 const before=await readFile(output,'utf8'),pack=JSON.parse(before),source=JSON.parse(await readFile(sourcePath,'utf8'));
 assert.equal(pack.source.sha256,source.source_sha256);assert.equal(pack.analysis.nodes[0].blocks.length,53);
 assert.equal(pack.production.status,'ai_draft');assert.equal(pack.production.humanReview.status,'pending');
 assert.ok(validateChapterPackage(pack,source).length>0,'Empty scaffold must not pretend to be qualified content');
 const again=spawnSync(process.execPath,args,{encoding:'utf8'});assert.notEqual(again.status,0);assert.equal(await readFile(output,'utf8'),before,'Existing chapter must not be overwritten');
 console.log('PASS: scaffold preserves source, stays pending, fails until authored, and refuses overwrite');
}finally{
 if(!path.resolve(folder).startsWith(path.resolve(runtime)+path.sep))throw new Error('Unexpected temporary path');
 await unlink(output).catch(e=>{if(e.code!=='ENOENT')throw e;});await rmdir(folder);
}
