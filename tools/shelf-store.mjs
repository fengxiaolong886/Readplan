import { merge } from '../dist/merge.js';
import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { normalizeBookText } from '../dist/reading-2026/catalog.js';

export class ShelfError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readJson(file) {
  return JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
}

async function readState(file) {
  if (typeof file !== 'string') return file.read();
  try {
    const state = await readJson(file);
    if (!Array.isArray(state.added) || !state.statuses || typeof state.statuses !== 'object') {
      throw new Error('Invalid shelf state');
    }
    return { ...state, ratings: state.ratings ?? {} };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return { added: [], statuses: {}, ratings: {} };
  }
}

async function saveState(file, state) {
  if (typeof file !== 'string') return file.write(state);
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, JSON.stringify(state, null, 2) + '\n', { flag: 'wx' });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function contentFiles(folder, extension) {
  const entries = await readdir(folder, { withFileTypes: true });
  return new Set(entries.filter(entry => entry.isFile() && entry.name.endsWith(extension))
    .map(entry => entry.name.slice(0, -extension.length)));
}

function snapshot(state) {
  const fields={...state.sync?.fields};
  function record(key,value) {
    if (!fields[key]) fields[key]={at:1,value};
    else if(JSON.stringify(fields[key].value)!==JSON.stringify(value)) {
      fields[key]={at:Math.max(Date.now(),fields[key].at+1),value};
    }
  }
  for(const book of state.added) record('book:'+book.id,book);
  for(const [id,status] of Object.entries(state.statuses)) record('status:'+id,status);
  for(const [id,rating] of Object.entries(state.ratings)) record('rating:'+id,rating);
  for(const key of Object.keys(fields)) {
    if(key.startsWith('rating:') && !Object.hasOwn(state.ratings,key.slice(7))) record(key,null);
  }
  return {version:1,fields,questions:state.sync?.questions??[]};
}

function integrate(state,remote) {
  state.sync=merge(snapshot(state),remote);
  for(const [key,{value}] of Object.entries(state.sync.fields)) {
    const [kind,id]=key.split(':');
    if(!/^[a-z0-9-]+$/.test(id??'')) continue;
    if(kind==='status' && ['read','wishlist'].includes(value)) state.statuses[id]=value;
    if(kind==='rating') {
      if(value===null) delete state.ratings[id];
      else if(Number.isInteger(value) && value>=1 && value<=5) state.ratings[id]=value;
    }
    if(kind==='book' && value?.id===id && typeof value.title==='string') {
      const book={id,title:value.title,author:value.author??'',topic:value.topic??'other'};
      const index=state.added.findIndex(item=>item.id===id);
      if(index<0) state.added.push(book);
      else state.added[index]=book;
      state.sync.fields[key].value=book;
    }
  }
}

function compile({ seed, state, guides, reflections }) {
  const shelf = { topics: [...seed.topics, { id: 'other', label: '未分类' }], read: [], wishlist: [] };
  shelf.lastBook=state.sync?.fields?.lastBook?.value;
  if (state.removed) shelf.removed=[];
  const add = (book, originalStatus) => {
    if (state.removed?.[book.id]) {shelf.removed.push({id:book.id,title:book.title});return}
    const status = state.statuses[book.id] ?? originalStatus;
    shelf[status].push({
      ...book,
      ...(state.douban?.[book.id] ? {douban:state.douban[book.id]} : {}),
      topic: book.topic ?? 'other',
      ...(state.covers?.[book.id] ? {cover: state.covers[book.id]} : {}),
      rating: state.ratings[book.id] ?? null,
      hasGuide: guides.has(book.id),
      hasReflection: reflections.has(book.id),
    });
  };
  for (const book of seed.read) add(book, 'read');
  for (const book of [...seed.wishlist, ...state.added]) add(book, 'wishlist');
  return shelf;
}

export function createShelfStore(dataRoot, file) {
  async function load() {
    const [seed, state, guides, reflections] = await Promise.all([
      readJson(path.join(dataRoot, 'books.json')),
      readState(file),
      contentFiles(path.join(dataRoot, 'guides'), '.md'),
      contentFiles(path.join(dataRoot, 'reflections'), '.json'),
    ]);
    if(file.emptyCatalog){seed.read=[];seed.wishlist=[];}
    return { seed, state, guides, reflections };
  }

  let pending = Promise.resolve();
  function mutate(change) {
    const operation = pending.then(async () => {
      const data = await load();
      const before=JSON.stringify(data.state);
      data.state.sync=snapshot(data.state);
      const bookId = change(data.state, compile(data));
      if (bookId) {
        const next=snapshot(data.state);
        for (const key of ['book:'+bookId,'status:'+bookId,'rating:'+bookId]) {
          if(next.fields[key]?.at===1 && !data.state.sync?.fields?.[key]) next.fields[key].at=Date.now();
        }
        data.state.sync=next;
      }
      if (before!==JSON.stringify(data.state)) await saveState(file,data.state);
      return { ...compile(data), bookId };
    });
    pending = operation.catch(() => {});
    return operation;
  }

  return {
    async read() { return compile(await load()); },
    async snapshot() { return snapshot((await load()).state); },
    integrate(remote) { return mutate(state=>integrate(state,remote)); },
    add(details) {
      const title = typeof details.title === 'string' ? details.title.trim().replace(/^《(.+)》$/, '$1').trim() : '';
      const author = typeof details.author === 'string' ? details.author.trim() : '';
      if (!normalizeBookText(title) || title.length > 160 || /[\r\n]/.test(title)) {
        throw new ShelfError(400, '请输入有效书名，最多 160 个字符。');
      }
      if (author.length > 100 || /[\r\n]/.test(author)) throw new ShelfError(400, '作者姓名最多 100 个字符。');
      const topic = details.topic ?? 'other';
      return mutate((state, shelf) => {
        if (shelf.removed?.some(b=>normalizeBookText(b.title)===normalizeBookText(title)))throw new ShelfError(409,'此书已移除，可在书架的「已移除」中恢复。');
        if (!shelf.topics.some(item => item.id === topic)) throw new ShelfError(400, '请选择书架里的主题。');
        const duplicate = [...shelf.read, ...shelf.wishlist].some(book =>
          [book.title, ...(book.aliases ?? [])].some(name => normalizeBookText(name) === normalizeBookText(title)) &&
          (!author || !book.author || normalizeBookText(book.author) === normalizeBookText(author))
        );
        if (duplicate) throw new ShelfError(409, '书架上已有这本书，可以按书名查找。');
        const id = 'book-' + randomUUID();
        state.added.push({ id, title, ...(author ? { author } : {}), topic });
        return id;
      });
    },
    manage(id, action, value) {
      return mutate((state,shelf)=>{
        if(action==='restore'){
          if(!state.removed?.[id])throw new ShelfError(404,'未找到已移除的书');
          delete state.removed[id];
        }else if(action==='remove'){
          if(!shelf.wishlist.some(b=>b.id===id))throw new ShelfError(409,'仅可移除待读书籍');
          (state.removed??={})[id]=true;
        }else{
          if(![...shelf.read,...shelf.wishlist].some(b=>b.id===id))throw new ShelfError(404,'未找到该书');
          (state.douban??={})[id]=value;
        }
        state.sync.fields.libraryRevision={at:Date.now(),value:randomUUID()};
      });
    },
    cover(id, version) {
      return mutate((state, shelf) => {
        if (![...shelf.read, ...shelf.wishlist].some(b=>b.id===id)) throw new ShelfError(404,'找不到这本书。');
        (state.covers ??= {})[id]=version;
        state.sync.fields.libraryRevision={at:Date.now(),value:randomUUID()};
      });
    },
    move(id, status) {
      if (status !== 'read' && status !== 'wishlist') throw new ShelfError(400, '请选择已读或待读。');
      return mutate((state, shelf) => {
        if (![...shelf.read, ...shelf.wishlist].some(book => book.id === id)) {
          throw new ShelfError(404, '找不到这本书。');
        }
        state.statuses[id] = status;
        return id;
      });
    },
    rate(id, rating) {
      if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
        throw new ShelfError(400, '请选择 1 到 5 星，或清除评分。');
      }
      return mutate((state, shelf) => {
        if (![...shelf.read, ...shelf.wishlist].some(book => book.id === id)) {
          throw new ShelfError(404, '找不到这本书。');
        }
        if (rating === null) delete state.ratings[id];
        else state.ratings[id] = rating;
        return id;
      });
    },
  };
}
