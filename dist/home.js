import * as cloud from './cloud.js';
import { loadShelf, watchShelf } from './reading-2026/catalog.js';

const shelf = new URL('./library.html', location.href);

function shelfLink(params) {
  const url = new URL(shelf);
  url.search = new URLSearchParams(params);
  return url.href;
}

function listItem(label, href) {
  const item = document.createElement('li');
  const anchor = document.createElement('a');
  anchor.textContent = label;
  anchor.href = href;
  item.append(anchor);
  return item;
}

const colors = ['--topic-1', '--topic-2', '--topic-3', '--topic-4', '--topic-5'];

function renderTopics(topics, read) {
  const counts = new Map();
  for (const book of read) counts.set(book.topic, (counts.get(book.topic) ?? 0) + 1);
  const topicsWithBooks = topics.filter(topic => counts.has(topic.id));
  const segments = [];
  let end = 0;
  document.querySelector('#home-topics').replaceChildren(...topicsWithBooks.map((topic, index) => {
    const count = counts.get(topic.id);
    const color = `var(${colors[index % colors.length]})`;
    const start = end;
    end += count / read.length * 100;
    segments.push(color + ' ' + start + '% ' + end + '%');
    const item = listItem(topic.label, shelfLink({ topic: topic.id }));
    const anchor = item.firstElementChild;
    anchor.dataset.topic = topic.id;
    const label = document.createElement('span');
    label.className = 'topic-label';
    label.textContent = topic.label;
    const key = document.createElement('span');
    key.className = 'topic-key';
    key.setAttribute('aria-hidden', 'true');
    key.style.setProperty('--topic-color', color);
    const countCell = document.createElement('span');
    countCell.className = 'topic-count-cell';
    const countText = document.createElement('span');
    countText.className = 'topic-count';
    countText.textContent = count;
    countCell.append(countText, ' 本');
    anchor.replaceChildren(key, label, countCell);
    return item;
  }));
  const chart = document.querySelector('#topic-chart');
  chart.style.background = segments.length ? 'conic-gradient(' + segments.join(', ') + ')' : '';
  document.querySelector('#topic-total').textContent = read.length;
}

function renderStatus(read, wishlist) {
  const total = read + wishlist;
  document.querySelector('#status-chart').dataset.total = total;
  const readShare = total ? Math.round(read / total * 100) : 0;
  for (const [key, share] of Object.entries({ read: readShare, wishlist: total ? 100 - readShare : 0 })) {
    document.querySelector('[data-status-fill="' + key + '"]').style.width = share + '%';
    document.querySelector('[data-share="' + key + '"]').textContent = share + '%';
  }
}


function renderOverview(books) {
  const allBooks = [...books.read, ...books.wishlist];
  const last = allBooks.find(book => book.id === books.lastBook);
  if (last) {
    const resume = document.createElement('a');
    resume.href = shelfLink({book:last.id});
    resume.textContent = '继续阅读《'+last.title+'》';
    document.querySelector('.introduction p').replaceChildren(resume);
  }
  const originals = allBooks.filter(book => book.deepLink);
  const totals = {
    read: books.read.length,
    wishlist: books.wishlist.length,
    guides: allBooks.filter(book => book.hasGuide).length,
    deep: originals.length,
  };
  for (const [key, count] of Object.entries(totals)) {
    document.querySelector('[data-count="' + key + '"]').textContent = count;
  }
  renderTopics(books.topics, books.read);
  renderStatus(totals.read, totals.wishlist);
  document.querySelector('#home-wishlist').replaceChildren(
    ...books.wishlist.map(book => listItem(book.title, shelfLink({ book: book.id })))
  );
  document.querySelector('#home-wishlist-empty').hidden = books.wishlist.length > 0;
  document.querySelector('#home-deep').replaceChildren(...originals.map(book => {
    const item = listItem(book.title, new URL(book.deepLink,cloud.personal ? new URL('./reading-2026/',shelf) : shelf));
    const anchor = item.firstElementChild;
    const label = document.createElement('span');
    label.textContent = book.title;
    const action = document.createElement('span');
    action.textContent = '打开精读';
    anchor.replaceChildren(label, action);
    return item;
  }));
}

const status = document.querySelector('#home-status');
async function refresh() {
  try {
    renderOverview(await loadShelf());
    status.hidden = true;
  } catch {
    status.textContent = '暂时无法读取书目，可以刷新或直接打开书架。';
    status.hidden = false;
  }
}
watchShelf(refresh);
void refresh();
