import {picker,parse,post,choose,associate} from './douban.js';
import {notebook,photo,upload,coverURL} from './notebook.js';
import * as cloud from '../cloud.js';
import { showReflection } from './reflection.js';
import { showIllustrations } from './illustrations.js';
import { loadShelf, normalizeBookText, updateShelf, watchShelf } from './catalog.js';

const shelf = document.querySelector('#shelf');
const reader = document.querySelector('#reader');
const status = document.querySelector('#status');
const search = document.querySelector('#search');
const guide = document.querySelector('#guide');
const deepLink = document.querySelector('#deep-link');
const params = new URLSearchParams(location.search);
const selectedId = params.get('book');
const shelfUrl = new URL('../library.html', import.meta.url);
const savedSearch = params.get('q') ?? '';
const selectedTopic = params.get('topic');
const selectedStatus = params.get('status');
const shelfFeedback = document.querySelector('#shelf-feedback');
let saving = false;
let covers = {};

async function loadCovers() {
  try {
    const response = await fetch(new URL('./covers.json', import.meta.url));
    if (response.ok) covers = await response.json();
  } catch { /* Books retain readable covers when the optional index is unavailable. */ }
}

function shelfContext(searchText) {
  const url = new URL(shelfUrl);
  if (selectedTopic) url.searchParams.set('topic', selectedTopic);
  if (selectedStatus === 'read' || selectedStatus === 'wishlist') {
    url.searchParams.set('status', selectedStatus);
  }
  if (searchText.trim()) url.searchParams.set('q', searchText.trim());
  return url;
}

function link(label, url) {
  const anchor = document.createElement('a');
  anchor.textContent = label;
  anchor.href = url;
  return anchor;
}

function showMessage(element, message, isError = false) {
  element.toggleAttribute('data-error', isError);
  element.textContent = message;
  element.hidden = !message;
}

async function moveBook(book, nextStatus, button, feedback, onSuccess) {
  if (saving) return;
  saving = true;
  button.disabled = true;
  showMessage(feedback, '');
  try {
    const updated = await updateShelf('PATCH', { status: nextStatus }, book.id);
    showMessage(feedback, '《' + book.title + '》已移到' + (nextStatus === 'read' ? '已读' : '待读') + '。');
    onSuccess(updated);
  } catch (error) {
    showMessage(feedback, error.message || '未能保存，请重试。', true);
  } finally {
    saving = false;
    button.disabled = false;
  }
}

function bookRating(book, feedback) {
  const group = document.createElement('div');
  group.className = 'book-rating';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', '《' + book.title + '》评分');
  const buttons = Array.from({ length: 5 }, (_, index) => {
    const stars = index + 1;
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', stars + ' 星');
    button.addEventListener('click', async () => {
      if (saving) return;
      saving = true;
      const next = book.rating === stars ? null : stars;
      group.setAttribute('aria-busy', 'true');
      try {
        await updateShelf('PATCH', { rating: next }, book.id);
        book.rating = next;
        render();
        showMessage(feedback, next === null ? '已清除《' + book.title + '》的评分。' : '《' + book.title + '》已评为 ' + next + ' 星。');
      } catch (error) {
        showMessage(feedback, error.message || '未能保存评分，请重试。', true);
      } finally {
        group.removeAttribute('aria-busy');
        saving = false;
      }
    });
    return button;
  });
  function render() {
    buttons.forEach((button, index) => {
      const stars = index + 1;
      const selected = book.rating === stars;
      button.textContent = stars <= book.rating ? '★' : '☆';
      button.setAttribute('aria-pressed', String(selected));
      button.title = selected ? '再次点击清除评分' : '评为 ' + stars + ' 星';
    });
  }
  group.append(...buttons);
  render();
  return { group, render };
}

function renderList(key, books, onMove, addedId) {
  const list = document.querySelector('#' + key + '-list');
  document.querySelector('#' + key + '-section').hidden = books.length === 0;
  document.querySelector('#' + key + '-count').textContent = books.length + ' 本';
  list.replaceChildren(...books.map(book => {
    const item = document.createElement('li');
    item.classList.toggle('added-book', book.id === addedId);
    const url = shelfContext(search.value);
    url.searchParams.set('book', book.id);
    const title = link(book.title, url.href);
    title.className = 'book-entry';
    const cover = document.createElement('span');
    cover.className = 'book-art';
    cover.dataset.title = book.title;
    cover.dataset.topic = book.topic;
    cover.setAttribute('aria-hidden', 'true');
    if (book.cover || covers[book.id]) {
      const thumbnail = document.createElement('img');
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.decoding = 'async';
      thumbnail.src = book.cover ? coverURL(book) : new URL(covers[book.id].file, import.meta.url).href;
      thumbnail.addEventListener('error', () => thumbnail.remove(), { once: true });
      cover.append(thumbnail);
    }
    title.prepend(cover);
    if (book.author) {
      const author = document.createElement('small');
      author.textContent = book.author;
      title.append(author);
    }
    item.append(title);
    if (book.deepLink) item.append(link('原文精读', new URL(book.deepLink,cloud.personal ? import.meta.url : location.href).href));
    item.append(bookRating(book, shelfFeedback).group);
    if (key === 'wishlist') {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'shelf-button';
      button.textContent = '标为已读';
      button.setAttribute('aria-label', '将《' + book.title + '》标为已读');
      button.addEventListener('click', () => onMove(book, button));
      item.append(button);
      if(cloud.personal){
        const remove=document.createElement('button');
        remove.className='remove-wish';remove.textContent='删除待读';
        remove.onclick=async()=>{
          if(!confirm('从待读删除《'+book.title+'》？笔记与评分会保留，可在「已移除」恢复。'))return;
          try{await post('books/'+book.id+'/remove');location.reload()}catch(e){alert(e.message)}
        };
        item.append(remove);
      }
    }
    return item;
  }));
}

function initAddDialog(topics) {
  const button = document.querySelector('#add-book');
  const dialog = document.querySelector('#add-dialog');
  const form = document.querySelector('#add-form');
  let douban;
  const coverInput=document.createElement('input');
  if(cloud.personal){
    coverInput.type='file';coverInput.accept='image/*';coverInput.id='new-cover';
    const label=document.createElement('label');label.className='add-field';label.textContent='书籍封面 · 选填';
    label.append(coverInput);form.querySelector('.form-actions').before(label);
    const panel=document.createElement('div');panel.className='db-panel';label.before(panel);
    douban=picker(panel);
    const auto=document.createElement('label');
    auto.innerHTML='<input type="checkbox" checked id="auto-db"> 自动匹配豆瓣，缺图时补查微信读书和开放图书馆';
    panel.prepend(auto);
    form.elements.title.addEventListener('input',()=>{douban.value='';panel.querySelector('section').replaceChildren()});
  }
  const cancel = document.querySelector('#cancel-add');
  const submit = form.querySelector('[type="submit"]');
  const feedback = document.querySelector('#add-feedback');
  const select = form.elements.topic;
  select.append(new Option('未分类', 'other'));
  for (const topic of topics) {
    if (topic.id !== 'other') select.append(new Option(topic.label, topic.id));
  }
  const open = () => {
    form.reset();
    showMessage(feedback, '');
    dialog.showModal();
  };
  button.disabled = false;
  button.addEventListener('click', open);
  cancel.addEventListener('click', () => dialog.close());
  form.addEventListener('input', () => showMessage(feedback, ''));
  dialog.addEventListener('cancel', event => {
    if (submit.disabled) event.preventDefault();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const details = Object.fromEntries(new FormData(form));
    showMessage(feedback, '');
    submit.disabled = cancel.disabled = true;
    try {
      let id=parse(douban?.value),notice='';
      if(douban?.value.trim()&&!id)throw Error('请检查豆瓣链接');
      const image=await photo(coverInput.files?.[0]);
      if(!id&&document.querySelector('#auto-db')?.checked){
        showMessage(feedback,'正在匹配豆瓣版本…');
        const matches=await post('douban',{title:details.title}).catch(()=>[]);
        id=choose(matches,details.title,details.author);
        if(!id)notice='未能唯一匹配，请在书中选择豆瓣版本。';
      }
      const { bookId } = await updateShelf('POST', details);
      if(id){
        try{
          const found=await associate(bookId,id,!image);
          if(!image&&!found)notice='已关联豆瓣，暂未取得封面。';
        }catch{notice='豆瓣关联失败，可在书中重试。'}
      }
      if(notice)sessionStorage.setItem('shumai.notice',notice);
      if(image){
        try{await upload(bookId,image)}catch{
          alert('书已添加，封面上传失败。可在笔记页重新选择。');
          location.assign(shelfUrl+'?book='+bookId);return;
        }
      }
      const url = new URL(shelfUrl);
      url.search = new URLSearchParams({ status: 'wishlist', added: bookId });
      location.assign(url);
    } catch (error) {
      showMessage(feedback, error.message || '未能加入待读，请重试。', true);
      submit.disabled = cancel.disabled = false;
    }
  });
  if (params.get('add') === '1') {
    open();
    const url = new URL(location.href);
    url.searchParams.delete('add');
    history.replaceState(null, '', url);
  }
}

function displayShelf(initial) {
  let books = initial;
  const topic = books.topics.find(item => item.id === selectedTopic);
  const addedId = params.get('added');
  const views = [...document.querySelectorAll('#shelf-views a')];
  if (topic) {
    document.querySelector('#view-label').textContent = topic.label;
    document.querySelector('#view-filter').hidden = false;
  } else {
    const active = views.find(view => view.dataset.view === selectedStatus) ?? views[0];
    active.setAttribute('aria-current', 'page');
  }
  const filter = () => {
    const query = normalizeBookText(search.value);
    for (const view of views) {
      const url = new URL(shelfUrl);
      if (view.dataset.view !== 'all') url.searchParams.set('status', view.dataset.view);
      if (search.value.trim()) url.searchParams.set('q', search.value.trim());
      view.href = url.href;
    }
    const matches = book => [book.title, ...(book.aliases ?? [])].some(title => normalizeBookText(title).includes(query));
    const read = !topic && selectedStatus === 'wishlist' ? [] : books.read.filter(book => (!topic || book.topic === topic.id) && matches(book));
    const wishlist = topic || selectedStatus === 'read' ? [] : books.wishlist.filter(matches);
    renderList('read', read);
    renderList('wishlist', wishlist, (book, button) => {
      void moveBook(book, 'read', button, shelfFeedback, updated => {
        books = updated;
        filter();
        shelfFeedback.focus({ preventScroll: true });
      });
    }, addedId);
    const count = read.length + wishlist.length;
    status.textContent = count ? (query ? '找到 ' + count + ' 本书' : '')
      : (!query && selectedStatus === 'wishlist' ? '待读清单为空，可点「增加待读」添加书目。' : !query && !books.read.length && !books.wishlist.length ? '书架还是空的，点「增加待读」放入第一本书。' : '没有找到匹配的书名。');
    status.hidden = status.textContent === '';
  };
  search.value = savedSearch;
  search.addEventListener('input', filter);
  filter();
  initAddDialog(books.topics);
  if(cloud.personal){
    const bin=document.createElement('details');bin.className='db-box';
    shelf.append(bin);
    const draw=()=>{
      bin.hidden=!books.removed?.length;
      bin.innerHTML='<summary>已移除 · '+(books.removed?.length||0)+'</summary>';
      for(const book of books.removed||[]){
        const restore=document.createElement('button');restore.className='shelf-button';
        restore.textContent='恢复《'+book.title+'》';
        restore.onclick=async()=>{try{await post('books/'+book.id+'/restore');location.reload()}catch(e){alert(e.message)}};
        bin.append(restore);
      }
    };
    draw();window.addEventListener('shumai-pulled',async()=>{books=await loadShelf();draw()});
  }
  const added = books.wishlist.find(book => book.id === addedId);
  if (added) {
    showMessage(shelfFeedback, '《' + added.title + '》已加入待读。'+(sessionStorage.getItem('shumai.notice')||''));
    sessionStorage.removeItem('shumai.notice');
    const url = new URL(location.href);
    url.searchParams.delete('added');
    history.replaceState(null, '', url);
  }
  watchShelf(async () => {
    try {
      books = await loadShelf();
      filter();
    } catch { /* Keep the last loaded list visible. */ }
  });
}

function appendInline(element, value) {
  const pattern = /\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let cursor = 0;
  for (const match of value.matchAll(pattern)) {
    element.append(value.slice(cursor, match.index));
    if (match[1]) {
      const strong = document.createElement('strong');
      strong.textContent = match[1];
      element.append(strong);
    } else {
      element.append(link(match[2], match[3]));
    }
    cursor = match.index + match[0].length;
  }
  element.append(value.slice(cursor));
}

function renderMarkdown(markdown) {
  const fragment = document.createDocumentFragment();
  let list;
  for (const line of markdown.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const bullet = /^[-*] (.+)$/.exec(line);
    if (bullet) {
      if (!list) {
        list = document.createElement('ul');
        fragment.append(list);
      }
      const item = document.createElement('li');
      appendInline(item, bullet[1]);
      list.append(item);
      continue;
    }
    list = undefined;
    const heading = /^(#{1,4}) (.+)$/.exec(line);
    const element = document.createElement(heading ? 'h' + heading[1].length : 'p');
    appendInline(element, heading ? heading[2] : line);
    fragment.append(element);
  }
  guide.replaceChildren(fragment);
}

function followGuide(id) {
  const parts = [...guide.children];
  const saved = cloud.progress(id);
  if (!location.hash && saved > 0) parts[saved]?.scrollIntoView();
  let timer;
  function remember() {
    const index = parts.findIndex(part => part.getBoundingClientRect().bottom > 70);
    if (index >= 0) cloud.change('position:'+id, index);
  }
  window.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(remember, 900);
  }, {passive:true});
}

async function showGuide(book, unread) {
  shelf.hidden = true;
  reader.hidden = false;
  const backUrl = shelfContext(savedSearch);
  document.querySelector('#back').href = backUrl.href;
  const readerStatus = document.querySelector('#reader-status');
  if (!book) {
    readerStatus.textContent = '找不到这本书。';
    return;
  }
  document.title = book.title + ' · 书脉';
  if (book.deepLink) {
    deepLink.href = new URL(book.deepLink,cloud.personal ? import.meta.url : location.href).href;
    deepLink.hidden = false;
  }
  const move = document.querySelector('#reader-move');
  const feedback = document.querySelector('#reader-feedback');
  const rating = bookRating(book, feedback);
  document.querySelector('#reader-rating').append(rating.group);
  const renderStatus = () => {
    readerStatus.textContent = unread ? '待读' : '已读';
    move.textContent = unread ? '标为已读' : '移回待读';
  };
  const syncStatus = catalog => {
    unread = catalog.wishlist.some(item => item.id === book.id);
    const updated = [...catalog.read, ...catalog.wishlist].find(item => item.id === book.id);
    if (updated) book.rating = updated.rating;
    rating.render();
    renderStatus();
  };
  move.hidden = false;
  move.addEventListener('click', () => {
    void moveBook(book, unread ? 'read' : 'wishlist', move, feedback, syncStatus);
  });
  if (cloud.connected) cloud.change('lastBook', book.id);
  renderStatus();
  watchShelf(async () => {
    try { syncStatus(await loadShelf()); } catch { /* Keep the last loaded status visible. */ }
  });
  if(cloud.personal){
    notebook(book,covers[book.id]);
    if(!book.hasGuide){guide.hidden=true;return}
  }
  if (!book.hasGuide) {
    const title = document.createElement('h1');
    const description = document.createElement('p');
    title.textContent = book.title;
    description.textContent = book.hasReflection ? '这本书还没有文字导读。' : '这本书还没有导读和思考内容。';
    guide.replaceChildren(title);
    if (book.author) {
      const author = document.createElement('p');
      author.textContent = book.author;
      guide.append(author);
    }
    guide.append(description);
    await showIllustrations(book.id);
    if (book.hasReflection) void showReflection(book.id, appendInline);
    return;
  }
  readerStatus.textContent = '正在读取导读…';
  try {
    const response = await fetch(new URL('./guides/' + book.id + '.md', import.meta.url));
    if (!response.ok) throw new Error('Guide unavailable');
    renderMarkdown(await response.text());
    if (cloud.connected && !cloud.personal) followGuide(book.id);
    if(cloud.personal){
      if(guide.parentElement.open)followGuide(book.id);
      else guide.parentElement.addEventListener('toggle',()=>followGuide(book.id),{once:true});
    }
    renderStatus();
  } catch {
    readerStatus.textContent = '暂时无法打开《' + book.title + '》的导读。';
  }
  await showIllustrations(book.id);
  if (book.hasReflection) void showReflection(book.id, appendInline);
}

try {
  const [books] = await Promise.all([loadShelf(), loadCovers()]);
  if (selectedId) {
    const unread = books.wishlist.find(book => book.id === selectedId);
    await showGuide(books.read.find(book => book.id === selectedId) ?? unread, Boolean(unread));
  } else {
    displayShelf(books);
  }
} catch {
  status.textContent = '暂时无法读取书目，请刷新页面重试。';
}
