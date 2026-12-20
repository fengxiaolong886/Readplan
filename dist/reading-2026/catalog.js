const endpoint = new URL('../api/shelf', import.meta.url);
const channelName = 'shumai-shelf';
let channel;

function shelfChannel() {
  if (typeof BroadcastChannel === 'function') channel ??= new BroadcastChannel(channelName);
  return channel;
}

export function normalizeBookText(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu, '');
}

export async function loadShelf() {
  const response = await fetch(endpoint);
  if (!response.ok) throw new Error('暂时无法读取书目，请刷新页面重试。');
  return response.json();
}

export async function updateShelf(method, data, bookId) {
  const url = bookId ? new URL(endpoint.href + '/' + encodeURIComponent(bookId)) : endpoint;
  let response, payload;
  try {
    response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    payload = await response.json();
  } catch {
    throw new Error('暂时无法连接书脉，请检查本地服务后重试。');
  }
  if (!response.ok) throw new Error(payload.error);
  shelfChannel()?.postMessage('updated');
  window.dispatchEvent(new Event('shumai-written'));
  return payload;
}

export function watchShelf(refresh) {
  window.addEventListener('shumai-pulled',refresh);
  shelfChannel()?.addEventListener('message', refresh);
  window.addEventListener('pageshow', event => {
    if (event.persisted) refresh();
  });
}
