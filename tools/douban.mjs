// No library credentials or database access. Only public book metadata leaves this process.
import http from 'node:http';
const cache=new Map();
const valid=id=>/^\d{5,12}$/.test(id||'');
async function get(url,timeout=4000){
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(timeout)});
  if(!r.ok)throw Error('Unavailable');
  return r;
}
async function cover(url){
  if(!/^https:\/\/img\d*\.doubanio\.com\/view\/subject\/[sml]\/public\/s\d+\.jpg$/.test(url))return;
  return jpeg(await get(url));
}
async function jpeg(response){
  if(Number(response.headers.get('content-length'))>1400000)return;
  const b=Buffer.from(await response.arrayBuffer());
  if(b.length>1000&&b.length<=1400000&&b.readUIntBE(0,3)===0xffd8ff&&b.readUInt16BE(b.length-2)===0xffd9)return b.toString('base64');
}
async function alternate(page){
  const title=page.match(/property="og:title" content="([^"]+)"/)?.[1];
  const author=page.match(/property="book:author" content="([^"]+)"/)?.[1];
  if(!title||!author)return;
  const clean=s=>s.normalize('NFKC').replace(/\[[^\]]*\]|<[^>]*>/g,'').replace(/[\s\p{P}]/gu,'');
  const html=await (await get('https://weread.qq.com/web/search/books?keyword='+encodeURIComponent(title),3000)).text();
  for(const block of html.split('<img src="').slice(1)){
    const link=block.split('"')[0];
    if(!/^https:\/\/cdn\.weread\.qq\.com\/(?:weread\/cover|outpic)\/[\w./-]+\.jpg$/.test(link))continue;
    const name=block.match(/class="wr_bookList_item_title">([^<]+)/)?.[1];
    const by=block.match(/class="wr_bookList_item_author">(.+?)<\/p>/)?.[1];
    if(!name||!by||!clean(author)||clean(by)!==clean(author))continue;
    if(clean(name.split(/[：:（(【]/)[0])!==clean(title)&&clean(name)!==clean(title))continue;
    return jpeg(await get(link,2500));
  }
}
async function lookup(q){
  const id=q.get('id');
  if(valid(id)){
    const page=await (await get('https://book.douban.com/subject/'+id+'/')).text();
    const url=page.match(/property="og:image" content="([^"]+)"/)?.[1];
    let image=await cover(url).catch(()=>null);
    if(!image)image=await alternate(page).catch(()=>null);
    const isbn=page.match(/(?:ISBN[^\n]{0,80}|property="book:isbn" content=")(97[89]\d{10})/)?.[1];
    if(!image&&isbn){
      try{
        let r=await fetch('https://covers.openlibrary.org/b/isbn/'+isbn+'-M.jpg?default=false',{redirect:'manual',signal:AbortSignal.timeout(2200)});
        if(r.status===302&&/^https:\/\/covers\.openlibrary\.org\/b\/id\/\d+-M\.jpg$/.test(r.headers.get('location')))r=await get(r.headers.get('location'),2000);
        if(r.ok)image=await jpeg(r);
      }catch{}
    }
    return {image};
  }
  const title=q.get('title')?.trim();
  if(!title||title.length>160)throw Error();
  const data=await (await get('https://book.douban.com/j/subject_suggest?q='+encodeURIComponent(title))).json();
  return data.filter(i=>i.type==='b'&&valid(i.id)).slice(0,8).map(i=>({
    title:String(i.title),author:String(i.author_name||''),year:String(i.year||''),id:String(i.id)
  }));
}
http.createServer(async(req,res)=>{
  try{
    const q=new URL(req.url,'http://localhost').searchParams;
    const key=q.toString();
    let item=cache.get(key);
    if(!item||item.expire<Date.now()){
      const data=await lookup(q);
      item={data,expire:Date.now()+600000};
      if(cache.size>=35)cache.delete(cache.keys().next().value);
      cache.set(key,item);
    }
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(item.data));
  }catch{res.writeHead(503).end()}
}).listen(5199,'127.0.0.1');
