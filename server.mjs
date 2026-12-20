import {startSync} from './tools/github-sync.mjs';
import {restoreArchive} from './dist/universe/model.js';
import {existsSync} from 'node:fs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createShelfStore, ShelfError } from './tools/shelf-store.mjs';

const script = fileURLToPath(import.meta.url);
const project = path.dirname(script);
const root = path.join(project, 'dist');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.ico':'image/x-icon'};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' }).end(JSON.stringify(data));
}

async function readJsonBody(req,limit=4096) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ShelfError(415, '请发送 JSON 格式的书目信息。');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) {
      req.resume();
      throw new ShelfError(413, '书目信息过长。');
    }
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* Report malformed input below. */ }
  throw new ShelfError(400, '书目信息格式有误。');
}

async function handleShelf(req, res, pathname, store, sync) {
  const host = req.headers.host ?? '';
  const origin = req.headers.origin;
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(host) || (origin && origin !== 'http://' + host)) {
    sendJson(res, 403, { error: '请通过本地书脉页面操作书架。' });
    return;
  }
  if (pathname==='/api/shelf/sync') {
    if (!sync) return sendJson(res,200,{enabled:false});
    if (req.method==='POST') {
      const patch=await readJsonBody(req,900000);
      try {
        patch.questions=restoreArchive(patch);
        for(const [key,entry] of Object.entries(patch.fields)) {
          if(!/^(lastBook|position:[a-z0-9-]+)$/.test(key) || !Number.isSafeInteger(entry.at) ||
            (key==='lastBook' ? !/^[a-z0-9-]+$/.test(entry.value) : !Number.isSafeInteger(entry.value))) throw Error();
        }
      } catch {throw new ShelfError(400,'无效的阅读记录');}
      await store.integrate(patch);
      sync.schedule();
    }
    return sendJson(res,200,{enabled:true,state:await store.snapshot(),...sync.status});
  }
  const id = /^\/api\/shelf\/([a-z0-9-]+)$/.exec(pathname)?.[1];
  if (pathname === '/api/shelf' && req.method === 'GET') {
    sendJson(res, 200, await store.read());
  } else if (pathname === '/api/shelf' && req.method === 'POST') {
    sendJson(res, 201, await store.add(await readJsonBody(req)));
  } else if (id && req.method === 'PATCH') {
    const details = await readJsonBody(req);
    if (Object.hasOwn(details, 'rating')) {
      if (Object.hasOwn(details, 'status')) throw new ShelfError(400, '请分别保存评分和阅读状态。');
      sendJson(res, 200, await store.rate(id, details.rating));
    } else {
      sendJson(res, 200, await store.move(id, details.status));
    }
  } else {
    sendJson(res, 404, { error: '找不到书架入口。' });
  }
}

export function createShumaiServer({ shelfFile = path.join(project, 'data', 'shelf-state.json'), syncEnabled=false, exchange } = {}) {
  const store = createShelfStore(path.join(root, 'reading-2026'), shelfFile);
  const sync=syncEnabled?startSync(store,exchange):null;
  const server=http.createServer(async (req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (pathname === '/api/shelf' || pathname.startsWith('/api/shelf/')) {
      try {
        await handleShelf(req, res, pathname, store, sync);
        if(req.method!=='GET' && res.statusCode<300 && pathname!=='/api/shelf/sync') sync?.schedule();
      } catch (error) {
        if (error instanceof ShelfError) sendJson(res, error.status, { error: error.message });
        else {
          console.error('Shelf request failed:', error);
          sendJson(res, 500, { error: '未能读取或保存书架，请稍后重试。' });
        }
      }
      return;
    }
    try {
      const target = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!target.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      const file = await readFile(target);
      res.writeHead(200, { 'Content-Type': types[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(file);
    } catch { res.writeHead(404).end('Not found'); }
  });
  server.on('close',()=>sync?.stop());
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === script) {
  const server = createShumaiServer({syncEnabled:existsSync(path.join(project,'data','github-sync.enabled'))});
  server.listen(Number(process.env.PORT || 5187), '127.0.0.1', () => {
    console.log('Local: http://127.0.0.1:' + server.address().port);
  });
}
