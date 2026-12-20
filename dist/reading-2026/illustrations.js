import * as cloud from '../cloud.js';
const section = document.querySelector('#illustrations');
const dialog = document.querySelector('#illustration-dialog');
const enlarged = dialog.querySelector('img');
const enlargedCaption = dialog.querySelector('figcaption');

function renderImage(image, label, index) {
  const src = image.url.startsWith('data:image/') ? image.url : new URL('../' + image.url, import.meta.url).href;
  const caption = image.caption.replace('（相邻正文见下方）', '');
  const figure = document.createElement('figure');
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', `放大${label}第 ${index + 1} 张插图`);
  const thumbnail = document.createElement('img');
  thumbnail.alt = '';
  thumbnail.src = src;
  thumbnail.loading = 'lazy';
  thumbnail.decoding = 'async';
  const text = document.createElement('figcaption');
  text.textContent = caption;
  button.append(thumbnail);
  figure.append(button, text);
  button.addEventListener('click', () => {
    enlarged.src = src;
    enlargedCaption.textContent = caption;
    dialog.showModal();
  });
  return figure;
}

export async function showIllustrations(bookId) {
  try {
    const index = cloud.connected && !cloud.local
      ? await cloud.asset('images-' + bookId)
      : await fetch(new URL('./illustrations.json', import.meta.url)).then(response => response.json());
    const book = index?.[bookId];
    if (!book) return;
    const total = book.chapters.reduce((sum, chapter) => sum + chapter.images.length, 0);
    document.querySelector('#illustrations-summary').textContent = total
      ? (book.edition ? `${book.edition} · ${total} 张` : `${book.publisher}电子版 · ${total} 张，按原书章节排列。`)
      : '项目保存的这个电子版正文没有插图。';
    const chapters = document.querySelector('#illustrations-chapters');
    for (const { label, title, source, images } of book.chapters) {
      const heading = document.createElement('h3');
      heading.textContent = title ? `${label}　${title}` : label;
      chapters.append(heading);
      if (source) {
        const reference = document.createElement('a');
        reference.href = source;
        reference.className = 'illustration-source';
        reference.textContent = '查看原刊来源';
        reference.setAttribute('aria-label', `${label}，查看原刊来源`);
        chapters.append(reference);
      }
      const grid = document.createElement('div');
      grid.className = 'illustration-grid';
      grid.append(...images.map((image, index) => renderImage(image, label, index)));
      chapters.append(grid);
    }
    section.hidden = false;
    document.querySelector('#illustrations-link').hidden = false;
    if (location.hash === '#illustrations') section.scrollIntoView();
  } catch { /* The guide remains available if the optional image index cannot load. */ }
}
