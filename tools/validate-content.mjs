import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const schema=JSON.parse(await readFile(new URL('../content/chapter-package.schema.json',import.meta.url),'utf8'));
function structure(value,s,at,errors){
 if(s.allOf)for(const part of s.allOf)structure(value,part,at,errors);
 if(s.if){const condition=[];structure(value,s.if,at,condition);if(!condition.length&&s.then)structure(value,s.then,at,errors);if(condition.length&&s.else)structure(value,s.else,at,errors);}
 if(s.$ref){const target=s.$ref.split('/').slice(1).reduce((o,k)=>o[k],schema);return structure(value,target,at,errors);}
 if(s.const!==undefined&&value!==s.const)errors.push(at+' must match schema version');
 if(s.enum&&!s.enum.includes(value))errors.push(at+' invalid enum');
 const type=value===null?'null':Array.isArray(value)?'array':typeof value;
 const match=t=>t===type||(t==='integer'&&typeof value==='number'&&Number.isInteger(value));
 if(s.type&&!(Array.isArray(s.type)?s.type:[s.type]).some(match)){errors.push(at+' invalid type');return;}
 if(type==='string'){
  if(s.minLength&&value.trim().length<s.minLength)errors.push(at+' empty text');
  if(s.pattern&&!new RegExp(s.pattern).test(value))errors.push(at+' invalid pattern');
 }
 if(type==='number'&&((s.minimum!==undefined&&value<s.minimum)||(s.maximum!==undefined&&value>s.maximum)))errors.push(at+' outside allowed range');
 if(type==='array'){
  if(s.minItems!==undefined&&value.length<s.minItems)errors.push(at+' missing items');
  if(s.maxItems!==undefined&&value.length>s.maxItems)errors.push(at+' too many items');
  if(s.uniqueItems&&new Set(value.map(v=>JSON.stringify(v))).size!==value.length)errors.push(at+' duplicate items');
  if(s.items)value.forEach((v,i)=>structure(v,s.items,at+'['+i+']',errors));
 }
 if(type==='object'){
  for(const k of s.required||[])if(!(k in value))errors.push(at+'.'+k+' required');
  for(const [k,v] of Object.entries(value)){
   if(s.properties?.[k])structure(v,s.properties[k],at+'.'+k,errors);
   else if(s.additionalProperties===false)errors.push(at+'.'+k+' unexpected field');
   else if(s.additionalProperties&&typeof s.additionalProperties==='object')structure(v,s.additionalProperties,at+'.'+k,errors);
  }
 }
}
export function validateChapterPackage(pack,source){
 const errors=[];structure(pack,schema,'chapter',errors);if(errors.length)return errors;
 if(pack.source.sha256!==source.source_sha256)errors.push('source fingerprint mismatch');
 if(pack.source.file!==source.source_file)errors.push('source file mismatch');
 const docs=source.documents.filter(d=>d.id===pack.source.document_id);
 if(docs.length!==1||docs[0].href!==pack.source.href)errors.push('source document mismatch');
 const blocks=new Map(source.blocks.filter(b=>b.document_id===pack.source.document_id).map(b=>[b.id,b]));
 const nodes=new Map();const coverage=new Set();
 const checkRefs=(ids,at)=>{if(!ids.length)errors.push(at+' empty references');for(const id of ids)if(!blocks.has(id))errors.push(at+' invalid reference '+id);};
 for(const n of pack.analysis.nodes){
  if(nodes.has(n.id))errors.push('duplicate node '+n.id);nodes.set(n.id,n);checkRefs(n.blocks,n.id);n.blocks.forEach(id=>coverage.add(id));
  for(const e of n.evidence)if(!blocks.get(e.block)?.text.includes(e.quote))errors.push(n.id+' quote mismatch at '+e.block);
  const guide=pack.analysis.guides[n.id];if(!guide)continue;
  if(![...blocks.keys()].some(id=>id.endsWith('-b'+String(guide.original).padStart(5,'0'))))errors.push(n.id+' invalid guide original');
  for(const paragraph of guide.paragraphs)checkRefs(paragraph.blocks,n.id+' guide');
 }
 for(const excluded of pack.analysis.uncovered||[]){checkRefs([excluded.block],'uncovered');coverage.add(excluded.block);}
 for(const id of blocks.keys())if(!coverage.has(id))errors.push('source block not covered or explained: '+id);
 for(const e of pack.analysis.edges){if(!nodes.has(e.from)||!nodes.has(e.to))errors.push('edge unresolved endpoint');checkRefs(e.evidence,'edge');if(e.verified!==(e.origin==='explicit'))errors.push('edge origin mismatch');}
 if(new Set(pack.analysis.tour).size!==pack.analysis.tour.length||pack.analysis.tour.some(id=>!nodes.has(id)))errors.push('tour unresolved or duplicate step');
 const guided=new Set();
 for(const id of pack.analysis.tour){
  const guide=pack.analysis.guides[id];if(!guide){errors.push('missing guide '+id);continue;}
  for(const covered of guide.coveredNodes){if(!nodes.has(covered))errors.push('guide unknown covered node '+covered);guided.add(covered);}
 }
 for(const id of nodes.keys())if(!guided.has(id))errors.push('node missing from grouped guide '+id);
 for(const id of Object.keys(pack.analysis.guides))if(!pack.analysis.tour.includes(id))errors.push('unused guide '+id);
 function teaching(v,at='learning'){
  if(Array.isArray(v)){v.forEach((x,i)=>teaching(x,at+'['+i+']'));return;}
  if(!v||typeof v!=='object')return;
  if(v.refs)checkRefs(v.refs,at);
  for(const field of ['nodeId','atNode'])if(v[field]&&!nodes.has(v[field]))errors.push(at+' invalid node reference');
  if(v.nodeIds)for(const id of v.nodeIds)if(!nodes.has(id))errors.push(at+' invalid node reference '+id);
  for(const [k,x] of Object.entries(v))teaching(x,at+'.'+k);
 }
 teaching(pack.learning);
 const route=pack.learning.studyRoute;
 if(route){
  const sceneIds=new Set(),visitedGuides=new Set(),checkIds=new Set(pack.learning.checkpoints.map(c=>c.id));
  if(!checkIds.has(route.recapCheckpointId))errors.push('study recap checkpoint unresolved');
  for(const scene of route.scenes){
   if(sceneIds.has(scene.id))errors.push('study duplicate scene id');sceneIds.add(scene.id);
   if(!pack.analysis.tour.includes(scene.guideId))errors.push('study scene guide unresolved');visitedGuides.add(scene.guideId);
   if(scene.checkpointId&&!checkIds.has(scene.checkpointId))errors.push('study scene checkpoint unresolved');
   for(const i of scene.edgeIndices)if(!Number.isInteger(i)||!pack.analysis.edges[i])errors.push('study scene edge unresolved');
   const supportIds=scene.supports.map(s=>s.id);if(new Set(supportIds).size!==supportIds.length)errors.push('study duplicate support id');
   for(const e of scene.evidence){checkRefs([e.block],'study evidence');if(!blocks.get(e.block)?.text.includes(e.quote))errors.push('study evidence quote mismatch');}
  }
  for(const id of pack.analysis.tour)if(!visitedGuides.has(id))errors.push('study guide not covered '+id);
 }
 for(const key of ['branches','concepts','bridges','deepReads','checkpoints']){const ids=pack.learning[key].map(x=>x.id);if(new Set(ids).size!==ids.length)errors.push('duplicate '+key+' id');}
 for(const key of ['concepts','bridges','deepReads','checkpoints'])if(!pack.learning[key].length&&!pack.production.adaptationNotes)errors.push(key+' is not needed only when adaptationNotes explains why');
 for(const example of pack.learning.deepReads){
  if(example.type==='painting'&&(!example.image||!example.annotationNote))errors.push('painting needs original image and annotation note');
  if(example.image&&(!example.image.startsWith('readings/')||example.image.includes('..')))errors.push('invalid image path');
  if(example.type==='poem'){
   if(!example.refs.some(id=>blocks.get(id)?.text.includes(example.verse)))errors.push('poem verse does not match source');
   const tokens=example.stages.map(s=>s.token);if(new Set(tokens).size!==tokens.length||tokens.some(t=>!t||!example.verse.includes(t)))errors.push('poem token does not match verse');
  }
 }
 const h=pack.production.humanReview;
 if((pack.production.status==='human_reviewed'||h.status==='approved')&&(!h.reviewer?.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(h.date||'')||!h.record?.trim()||h.status!=='approved'))errors.push('human review requires real reviewer, date, record and approval');
 if(pack.production.readerTrial.status==='recorded'&&!pack.production.readerTrial.record?.trim())errors.push('reader trial requires actual record');
 return errors;
}
export async function checkContentFile(packagePath=new URL('../content/chapters/china-spirit/01.json',import.meta.url),sourcePath=new URL('../data/中国文化的精神/book.json',import.meta.url)){
 const pack=JSON.parse(await readFile(packagePath,'utf8')),source=JSON.parse(await readFile(sourcePath,'utf8'));
 const errors=validateChapterPackage(pack,source);
 const root=new URL('../',import.meta.url);const raw=await readFile(new URL('Book/'+encodeURIComponent(pack.source.file),root));
 if(createHash('sha256').update(raw).digest('hex')!==pack.source.sha256)errors.push('actual EPUB fingerprint mismatch');
 for(const d of pack.learning.deepReads)if(d.image){try{await readFile(new URL('dist/'+d.image,root));}catch{errors.push('missing image '+d.image);}}
 const report={schemaVersion:pack.schemaVersion,package:pack.id,revision:pack.revision,mechanicalChecks:errors.length?'failed':'passed',errors,humanReview:pack.production.humanReview.status,readerTrial:pack.production.readerTrial.status,meaning:'程序检查只验证结构、来源和引用条件，不证明语义完全正确或读者已经读懂。'};
 await mkdir(new URL('../qa/content/',import.meta.url),{recursive:true});
 await writeFile(new URL('../qa/content-quality.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
 const reportId=String(pack.id).replace(/[^a-z0-9-]/g,'_');
 await writeFile(new URL('../qa/content/'+reportId+'-r'+pack.revision+'.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
 if(errors.length)throw new Error(errors.join('\n'));
 return {pack,source,report};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=await checkContentFile(process.argv[2]||undefined,process.argv[3]||undefined);console.log(JSON.stringify(result.report,null,2));
}
