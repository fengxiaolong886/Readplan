import * as cloud from '../cloud.js';
const key = 'shumai.public.shelf.v1';
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(key) : null;
const seedUrl = new URL('./books.json', import.meta.url);

export function normalizeBookText(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu, '');
}

export async function loadShelf() {
  const response = await fetch(seedUrl, { cache: 'no-cache' });
  if (!response.ok) throw new Error('书目加载失败');
  const seed = await response.json();
  if (cloud.connected) {
    for (const book of [...seed.read, ...seed.wishlist]) {
      const id = {'72':'china-spirit','73':'tianxia'}[book.id];
      if (id) book.deepLink = './reader.html?book='+id;
    }
    return cloud.privateShelf(seed);
  }
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); }
  catch { return seed; }
  if (!Array.isArray(saved?.read) || !Array.isArray(saved?.wishlist)) return seed;
  const books = new Map([...seed.read, ...seed.wishlist].map(book => [book.id, book]));
  const result = { topics: seed.topics, read: [], wishlist: [] };
  for (const status of ['read', 'wishlist']) {
    for (const item of saved[status]) {
      if (item.id === 'map' || item.id === 'river') continue;
      const original = books.get(item.id);
      if (original) {
        result[status].push({ ...original, rating: item.rating ?? null });
        books.delete(item.id);
      } else {
        result[status].push({ ...item, topic: item.topic === 'demo' ? 'other' : item.topic });
      }
    }
  }
  for (const status of ['read', 'wishlist']) {
    result[status].push(...seed[status].filter(book => books.has(book.id)));
  }
  return result;
}

export async function updateShelf(method, data, bookId) {
  const shelf = await loadShelf();
  if (method === 'POST') {
    const title = String(data.title ?? '').trim();
    if (!title) throw new Error('请输入书名');
    if ([...shelf.read, ...shelf.wishlist].some(book =>
      normalizeBookText(book.title) === normalizeBookText(title))) throw new Error('书架中已有这本书');
    bookId = crypto.randomUUID();
    shelf.wishlist.push({ id: bookId, title, author: String(data.author ?? ''), topic: data.topic ?? 'other' });
  } else if (method === 'PATCH') {
    const from = ['read','wishlist'].find(status => shelf[status].some(book => book.id === bookId));
    if (!from) throw new Error('未找到这本书');
    if (Object.hasOwn(data, 'rating')) {
      if (data.rating !== null && !(Number.isInteger(data.rating) && data.rating >= 1 && data.rating <= 5)) {
        throw new Error('评分应为一到五星');
      }
      shelf[from].find(item => item.id === bookId).rating = data.rating;
    } else {
      if (!['read','wishlist'].includes(data.status)) throw new Error('不支持的阅读状态');
      if (from !== data.status) {
        const [book] = shelf[from].splice(shelf[from].findIndex(item => item.id === bookId), 1);
        shelf[data.status].push(book);
      }
    }
  } else throw new Error('不支持的书架操作');
  const change=cloud.connected?cloud.change:cloud.guestChange;
  if (method === 'POST') change('book:'+bookId,shelf.wishlist.at(-1));
  else if (Object.hasOwn(data,'rating')) change('rating:'+bookId,data.rating);
  else change('status:'+bookId,data.status);
  if (!cloud.connected) localStorage.setItem(key, JSON.stringify(shelf));
  channel?.postMessage('updated');
  return method === 'POST' ? { bookId } : shelf;
}

export function watchShelf(refresh) {
  window.addEventListener('shumai-pulled', refresh);
  channel?.addEventListener('message', refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
}
