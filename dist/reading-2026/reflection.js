const panel = document.querySelector('#reflection');
const body = document.querySelector('#reflection-body');
const status = document.querySelector('#reflection-status');

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function labeledText(tag, heading, text, appendInline, className) {
  const element = node('section', '', className);
  const paragraph = node('p');
  appendInline(paragraph, text);
  element.append(node(tag, heading), paragraph);
  return element;
}

function renderPosition(position, appendInline) {
  const card = node('article', '', 'reflection-position');
  card.append(
    node('h4', position.label),
    labeledText('h5', '主张', position.claim, appendInline),
    labeledText('h5', '依据', position.evidence, appendInline),
    labeledText('h5', '能说明到哪', position.limit, appendInline)
  );
  return card;
}

function renderSources(sources) {
  const details = node('details', '', 'reflection-sources');
  const list = node('ul');
  for (const source of sources) {
    const url = new URL(source.url);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') continue;
    const anchor = node('a', source.label);
    anchor.href = url.href;
    const item = node('li');
    item.append(anchor);
    list.append(item);
  }
  details.append(node('summary', '依据与延伸阅读'), list);
  return details;
}

function renderReflection(reflection, appendInline) {
  const overview = node('div', '', 'reflection-overview');
  overview.append(
    labeledText('h3', '为什么这样写', reflection.writing, appendInline),
    labeledText('h3', '解释有什么边界', reflection.limits, appendInline)
  );
  const debate = node('section', '', 'reflection-debate');
  const positions = node('div', '', 'reflection-positions');
  positions.append(...reflection.positions.map(position => renderPosition(position, appendInline)));
  debate.append(node('h3', '观点与论据'), positions);
  const prompt = labeledText('h3', '留给你的问题', reflection.prompt, appendInline, 'reflection-prompt');
  const judgment = node('div', '', 'reflection-judgment');
  judgment.append(
    labeledText('h3', '分歧在哪', reflection.disagreement, appendInline),
    labeledText('h3', '为何坚持', reflection.persistence, appendInline),
    labeledText('h3', '什么条件下成立', reflection.conditions, appendInline)
  );
  body.replaceChildren(node('p', reflection.question, 'reflection-question'), overview, debate, judgment, prompt, renderSources(reflection.sources));
}

export async function showReflection(bookId, appendInline) {
  panel.hidden = false;
  document.querySelector('#reflection-link').hidden = false;
  status.textContent = '正在读取思考内容…';
  try {
    const response = await fetch(new URL('./reflections/' + bookId + '.json', import.meta.url));
    if (!response.ok) throw new Error('Reflection unavailable');
    renderReflection(await response.json(), appendInline);
    status.hidden = true;
  } catch {
    status.textContent = '思考内容暂时无法读取。';
  }
  if (location.hash === '#reflection') panel.scrollIntoView();
}
