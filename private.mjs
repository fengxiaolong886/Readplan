// Personal server. Run behind a TLS proxy which strips the /shumai/ prefix.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { join } from 'node:path';
import { createShumaiServer } from './server.mjs';
import { ShelfError } from './tools/shelf-store.mjs';
import { restoreArchive } from './dist/universe/model.js';

process.umask(0o077);
const dir=process.env.SHUMAI_DATA;
const site=new URL(process.env.SHUMAI_URL);
if(!dir || (site.protocol!=='https:' && site.hostname!=='localhost') || !site.pathname.endsWith('/')) throw Error('Invalid site');
mkdirSync(dir,{recursive:true});
const db=new DatabaseSync(join(dir,'library.sqlite'));
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA secure_delete=ON;'+
  'CREATE TABLE IF NOT EXISTS shelf (id INTEGER PRIMARY KEY, data TEXT NOT NULL);'+
  'CREATE TABLE IF NOT EXISTS covers (book TEXT PRIMARY KEY,image BLOB NOT NULL);'+
  'CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY,book TEXT NOT NULL,body TEXT NOT NULL,mime TEXT,audio BLOB,created INTEGER,updated INTEGER);'+
  'CREATE INDEX IF NOT EXISTS book_notes ON notes(book,created);'+
  'CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY,expires INTEGER);');
if(!db.prepare('SELECT 1 FROM shelf WHERE id=1').get()){
  const seed=JSON.parse(readFileSync(join(dir,'state.json'),'utf8').replace(/^\uFEFF/,''));
  if(!Array.isArray(seed.added)||!seed.statuses||!seed.ratings) throw Error('Invalid initial shelf');
  db.prepare('INSERT INTO shelf VALUES (1,?)').run(JSON.stringify(seed));
}
function profileShelf(id){
  db.prepare('INSERT OR IGNORE INTO shelf VALUES (?,?)').run(id,JSON.stringify({added:[],statuses:{},ratings:{}}));
  return {
  emptyCatalog:id!==1,
  read(){return JSON.parse(db.prepare('SELECT data FROM shelf WHERE id=?').get(id).data)},
  write(data){db.prepare('UPDATE shelf SET data=? WHERE id=?').run(JSON.stringify(data),id)}
};
}
const profiles=new Map([['owner',profileShelf(1)],['reader2',profileShelf(2)],['reader3',profileShelf(3)]]);
const [salt,hash,username]=readFileSync(join(dir,'password.hash'),'utf8').trim().split(':');
const login=readFileSync(new URL('./tools/login.html',import.meta.url));
const attempts=new Map();
const cookie='; Path='+site.pathname+'; HttpOnly; Secure; SameSite=Strict';
function check(ok,message='请求格式不正确',status=400){if(!ok)throw new ShelfError(status,message)}
function validatePatch(patch){
  check(patch.version===1 && patch.fields && Array.isArray(patch.questions));
  try{patch.questions=restoreArchive(patch)}catch{throw new ShelfError(400,'无效的观点记录')}
  for(const [key,entry] of Object.entries(patch.fields)){
    const [type,id]=key.split(':');
    check(/^(lastBook|(?:book|rating|position|status):[a-z0-9-]{1,80})$/.test(key));
    check(Number.isSafeInteger(entry?.at)&&entry.at>0&&entry.at<Date.now()+86400000);
    const v=entry.value;
    if(type==='book') check(v?.id===id&&typeof v.title==='string'&&v.title.length<=160&&typeof (v.author??'')==='string'&&typeof (v.topic??'')==='string');
    if(type==='status') check(['read','wishlist'].includes(v));
    if(type==='rating') check(v===null||(Number.isInteger(v)&&v>0&&v<6));
    if(type==='lastBook') check(typeof v==='string'&&/^[a-z0-9-]+$/.test(v));
    if(type==='position') check(Number.isSafeInteger(v));
  }
}
function media(res,bytes,type,range){
  check(bytes,'文件不存在',404);
  res.setHeader('Content-Type',type);
  res.setHeader('Accept-Ranges','bytes');
  if(range){
    const parts=/^bytes=(\d+)-(\d*)$/.exec(range);
    const start=Number(parts?.[1]), end=Math.min(Number(parts?.[2]||bytes.length-1),bytes.length-1);
    if(!(start>=0&&end>=start)) return res.writeHead(416,{'Content-Range':'bytes */'+bytes.length}).end();
    res.statusCode=206;
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+bytes.length);
    bytes=bytes.slice(start,end+1);
  }
  res.setHeader('Content-Length',bytes.length);
  res.end(bytes);
}
async function personal(req,res,path,store,body,json){
  const method=req.method;
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  const send=(data,status=200)=>{json(res,status,data);return true};
  if(!['GET','HEAD'].includes(method)) check(req.headers.origin===site.origin,'请求来源不匹配',403);
  const now=Date.now();
  if(path==='/api/login'&&method==='POST'){
    const ip=req.headers['x-real-ip']||req.socket.remoteAddress;
    for(const [k,v] of attempts) if(v.until<=now) attempts.delete(k);
    const a=attempts.get(ip)||{count:0,until:now+600000};
    check(a.count<8,'请在十分钟后重试',429);
    const data=await body(req);
    attempts.set(ip,a);a.count++;
    check(typeof data.password==='string' && timingSafeEqual(scryptSync(data.password,salt,64),Buffer.from(hash,'hex')) && (!username || data.username===username),'用户名或密码不正确',401);
    attempts.delete(ip);
    const sid=randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(now);
    db.prepare('INSERT INTO sessions VALUES (?,?)').run(sid,now+2592000000);
    res.setHeader('Set-Cookie','shumai_sid='+sid+cookie+'; Max-Age=2592000');
    return send({ok:true});
  }
  const sid=/(?:^|;\s*)shumai_sid=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1];
  if(!sid||!db.prepare('SELECT 1 FROM sessions WHERE id=? AND expires>?').get(sid,now)){
    if(method==='GET'&&(path==='/'||path.endsWith('.html'))){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(login);
      return true;
    }
    return send({error:'请刷新页面重新登录'},401);
  }
  if(path==='/api/logout'&&method==='POST'){
    db.prepare('DELETE FROM sessions WHERE id=?').run(sid);
    res.setHeader('Set-Cookie','shumai_sid='+cookie+'; Max-Age=0');
    return send({ok:true});
  }
  if(!path.startsWith('/api/')){
    check(['GET','HEAD'].includes(method),'方法不支持',405);
    return false;
  }
  // Only allow the authenticated, same-origin request through the local API guard.
  if(path.startsWith('/api/shelf')){
    return false;
  }
  if(path==='/api/import' && method==='POST'){
    const patch=await body(req,2000000);
    validatePatch(patch);
    await store.integrate(patch);
    return send({ok:true});
  }
  if(path==='/api/douban'&&method==='POST'){
    const {title,id}=await body(req);
    check((typeof title==='string'&&title.trim()&&title.length<=160)||/^\d{5,12}$/.test(id));
    try{
      const q=id?'id='+encodeURIComponent(id):'title='+encodeURIComponent(title);
      const r=await fetch('http://127.0.0.1:5199/?'+q,{signal:AbortSignal.timeout(20000)});
      if(r.ok)return send(await r.json());
    }catch{}
    return send({error:'暂时无法查询豆瓣，可粘贴链接或稍后再试。'},503);
  }
  const edit=/^\/api\/books\/([a-z0-9-]{1,80})\/(remove|restore|douban)$/.exec(path);
  if(edit&&method==='POST'){
    const {id}=await body(req);
    if(edit[2]==='douban')check(typeof id==='string'&&/^\d{5,12}$/.test(id),'豆瓣链接无效');
    await store.manage(edit[1],edit[2],id);
    return send({ok:true});
  }
  const m=/^\/api\/books\/([a-z0-9-]{1,80})\/(cover|notes)(?:\/([a-f0-9-]{36}))?$/.exec(path);
  check(m,'找不到入口',404);
  const [,item,kind,id]=m;
  const book=req.profile==='owner'?item:req.profile+':'+item;
  const shelf=await store.read();
  check([...shelf.read,...shelf.wishlist].some(b=>b.id===item),'书目不存在',404);
  if(kind==='cover'){
    if(method==='GET'){
      media(res,db.prepare('SELECT image FROM covers WHERE book=?').get(book)?.image,'image/jpeg');
      return true;
    }
    check(method==='PUT');
    const {image}=await body(req,2000000);
    check(typeof image==='string');
    const bytes=Buffer.from(image,'base64');
    check(bytes.length>16 && bytes.readUIntBE(0,3)===0xffd8ff && bytes.readUInt16BE(bytes.length-2)===0xffd9,'请选择有效的封面图');
    db.prepare('INSERT OR REPLACE INTO covers VALUES (?,?)').run(book,bytes);
    await store.cover(item,now);
    return send({ok:true});
  }
  if(method==='GET'&&id){
    const n=db.prepare('SELECT audio,mime FROM notes WHERE book=? AND id=?').get(book,id);
    media(res,n?.audio,n?.mime,req.headers.range);
    return true;
  }
  if(method==='GET')return send(db.prepare('SELECT id,body,mime,created,updated FROM notes WHERE book=? ORDER BY created DESC').all(book));
  if(method==='DELETE'&&id){
    const {updated}=await body(req);
    check(db.prepare('DELETE FROM notes WHERE book=? AND id=? AND updated=?').run(book,id,updated).changes,'笔记已更新，请刷新',409);
    return send({ok:true});
  }
  check((!id&&method==='POST')||(id&&method==='PATCH'));
  const data=await body(req,17000000);
  check(typeof data.body==='string'&&data.body.length<=50000,'最多五万字');
  const text=data.body.trim();
  if(id){
    check(db.prepare('UPDATE notes SET body=?,updated=? WHERE book=? AND id=? AND updated=? AND (audio IS NOT NULL OR ? != ?)').run(text,now,book,id,data.updated,text,'').changes,'笔记为空或已更新，请刷新确认',409);
    return send({ok:true});
  }
  const audio=data.audio?Buffer.from(data.audio,'base64'):null;
  if(audio){
    const mime=data.mime;
    check(audio.length>16 && audio.length<=12000000 && (
      (mime==='audio/webm'&&audio.readUInt32BE(0)===0x1a45dfa3)||
      (mime==='audio/mp4'&&audio.toString('ascii',4,8)==='ftyp')||
      (mime==='audio/ogg'&&audio.toString('ascii',0,4)==='OggS')
    ),'不支持此录音或超过 12 MB');
  }
  check(text||audio,'请输入文字或录音');
  const key=randomUUID();
  db.prepare('INSERT INTO notes VALUES (?,?,?,?,?,?,?)').run(key,book,text,audio?data.mime:null,audio,now,now);
  return send({id:key},201);
}
createShumaiServer({profiles,personal}).listen(Number(process.env.PORT||5197),'127.0.0.1');
