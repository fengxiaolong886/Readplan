const key = 'shumai.public.shelf.v1';
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(key) : null;
const reader = './reader.html?book=public-demo';
const seed = {
  topics: [{ id: 'demo', label: '示例读物' }, { id: 'other', label: '未分类' }],
  read: [{ id: 'map', title: '给旧地图画一个新标记', author: '书脉展示样章', topic: 'demo', deepLink: reader, hasGuide: true, hasReflection: true }],
  wishlist: [{ id: 'river', title: '循着河岸走', author: '示例书目', topic: 'demo' }],
};

export function normalizeBookText(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu, '');
}

export async function loadShelf() {
  try { return JSON.parse(localStorage.getItem(key)) ?? structuredClone(seed); }
  catch { return structuredClone(seed); }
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
  localStorage.setItem(key, JSON.stringify(shelf));
  channel?.postMessage('updated');
  return method === 'POST' ? { bookId } : shelf;
}

export function watchShelf(refresh) {
  channel?.addEventListener('message', refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
}
