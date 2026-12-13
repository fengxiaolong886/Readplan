import * as cloud from '../cloud.js';
import { research, closeReadings, comparisons } from './research.js';
import { themes, nodes, relations } from './data.js';
import { forTheme, addQuestion, saveView, restoreArchive } from './model.js';

const $ = selector => document.querySelector(selector);
const storageKey = 'shumai-universe-v1';
const byId = new Map(nodes.map(node => [node.id, node]));
const classifications = { source: '书内论述的整理', inference: 'AI 辅助分析推断', pending: '待验证关联' };
const element = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
const button = (text, action) => {
  const control = element('button', text);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
};
const link = (text, href) => Object.assign(element('a', text), { href });
const wrap = (tag, content) => {
  const container = document.createElement(tag);
  container.append(content);
  return container;
};
const edgeTitle = edge => byId.get(edge.from).title + ' ↔ ' + byId.get(edge.to).title;

let theme = themes[0].id;
let selection = theme;
let currentEdge;
let graph;

function analysisSections(sections) {
  const body = document.createElement('div');
  body.className = 'universe-analysis';
  for (const [heading, text] of sections) {
    const section = wrap('section', element('h3', heading));
    section.append(element('p', text));
    body.append(section);
  }
  return body;
}

function readingDetails(node) {
  const reading = research[node.id] ?? closeReadings[node.id];
  const disclosure = wrap('details', element('summary', research[node.id] ? '专题研究导读' : '展开论证与写法'));
  disclosure.className = 'universe-reading';
  disclosure.open = Boolean(research[node.id]);
  disclosure.append(element('p', 'AI 辅助解读 · 材料与范围见下方关联'),
    analysisSections(reading.sections));
  const readings = reading.edges.map(id => relations.find(edge => edge.id === id));
  const sources = document.createElement('ul');
  for (const edge of readings) {
    sources.append(wrap('li', button(edge.type + ' · ' + edgeTitle(edge), () => showRelation(edge.id))));
  }
  sources.className = 'relation-list';
  const evidenceLinks = wrap('details', element('summary', '查看本解读的关联与来源'));
  evidenceLinks.append(sources);
  disclosure.append(evidenceLinks);
  return disclosure;
}

function renderDetail() {
  const node = byId.get(selection);
  const detail = $('#detail');
  if (!currentEdge) {
    detail.replaceChildren(element('span', node.type), element('h2', node.title));
    if (node.author) detail.append(element('p', node.author + ' · AI 辅助概述'));
    detail.append(element('p', node.summary));
    if (node.bookId) detail.append(link('打开书页与导读', './library.html?book=' + node.bookId));
    detail.append(readingDetails(node));
    return;
  }
  const edge = currentEdge;
  const tag = element('p', classifications[edge.status] + ' · ' + edge.type);
  tag.className = 'evidence-status';
  detail.replaceChildren(tag, element('h2', edgeTitle(edge)), element('p', edge.reason),
    element('p', '证据边界：' + edge.limit));
  const sources = document.createElement('ul');
  sources.className = 'universe-detail-source';
  for (const evidence of edge.evidence) {
    const row = wrap('li', link(evidence.label, evidence.url));
    row.append(element('p', evidence.kind + ' · Level ' + evidence.level + ' · ' + evidence.location),
      link('打开书脉导读', './library.html?book=' + evidence.book));
    sources.append(row);
  }
  detail.append(element('h3', '资料出处'), sources,
    element('p', 'AI 辅助辨析'), analysisSections(comparisons[edge.id]));
}

function showRelation(id) {
  const { edges } = forTheme(theme);
  const index = edges.findIndex(edge => edge.id === id);
  if (index < 0) return;
  currentEdge = edges[index];
  graph?.setReadingFocus({ nodeIds: [currentEdge.from, currentEdge.to], edgeIndices: [index] });
  renderDetail();
}

function showNode(id, move = true) {
  selection = id;
  currentEdge = undefined;
  graph?.clearReadingFocus();
  graph?.select(id, move);
  renderDetail();
  renderNodes();
  renderRelations();
}

function renderNodes() {
  const query = $('#node-search').value.trim().normalize('NFKC').toLowerCase();
  const matches = forTheme(theme).nodes.filter(node =>
    [node.title, node.author, node.type].some(text => text?.normalize('NFKC').toLowerCase().includes(query)));
  const rows = matches.map(node => {
    const control = button(node.title, () => showNode(node.id));
    control.setAttribute('aria-pressed', String(node.id === selection));
    return wrap('li', control);
  });
  $('#node-list').replaceChildren(...(rows.length ? rows : [element('li', '没有匹配的节点。')]));
}

function renderRelations() {
  const { edges } = forTheme(theme);
  const nearby = edges.filter(edge => edge.from === selection || edge.to === selection);
  const others = edges.filter(edge => !nearby.includes(edge));
  $('#relation-list').replaceChildren(...[...nearby, ...others].map(edge => wrap('li',
    button(edge.type + ' · ' + edgeTitle(edge), () => showRelation(edge.id)))));
}

function setTheme(id) {
  theme = id;
  $('#node-search').value = '';
  for (const control of $('#topics').children) control.setAttribute('aria-pressed', String(control.dataset.theme === id));
  const { nodes: selected, edges } = forTheme(theme);
  const count = selected.length - 1;
  graph?.setSpec({
    spatial: true,
    nodes: selected.map(node => {
      const center = node.id === id;
      const index = selected.filter(candidate => candidate.id !== id).indexOf(node);
      const angle = index / count * Math.PI * 2 + .25;
      return { ...node, label: node.type, kind: center ? 'root' : node.type === '书籍' ? 'chapter' : 'group',
        pos: center ? [0, 0, 4] : [Math.cos(angle) * 8, Math.sin(angle) * 4.5, index % 2 ? -2 : -6] };
    }),
    edges: edges.map(edge => ({ ...edge, verified: edge.status === 'source' })),
  }, id);
  graph?.reset(true);
  showNode(id, false);
}

for (const item of themes) {
  const control = button(item.title, () => setTheme(item.id));
  control.dataset.theme = item.id;
  $('#topics').append(control);
}
$('#node-search').addEventListener('input', renderNodes);
for (const [selector, action] of [['#zoom-in', () => graph?.zoom(.82)], ['#zoom-out', () => graph?.zoom(1.22)], ['#reset-view', () => graph?.reset()]]) {
  $(selector).addEventListener('click', action);
}
setTheme(theme);
try {
  const { BookGraph } = await import('../cosmos-graph.js');
  graph = new BookGraph($('#graph'), $('#graph-labels'), showNode, showRelation);
  setTheme(theme);
} catch {
  $('#graph-loading').textContent = '此设备无法显示三维图谱，可以继续使用节点和关系列表。';
  for (const control of document.querySelectorAll('.map-controls button')) control.disabled = true;
}

let questions = [];
const questionPicker = $('#saved-question');
const evidencePicker = $('#evidence');
const message = text => { $('#archive-status').textContent = text; };
try {
  const stored = cloud.connected ? JSON.stringify({version:1,questions:cloud.archive()}) : localStorage.getItem(storageKey);
  if (stored) questions = restoreArchive(JSON.parse(stored));
} catch { message('未能读取浏览器中的档案。可以使用备份恢复。'); }

function drawHistory() {
  const question = questions.find(item => item.id === questionPicker.value);
  const latest = question?.versions.at(-1);
  $('#view').value = latest?.text ?? '';
  evidencePicker.value = latest?.evidence[0] ?? '';
  $('#history').replaceChildren(...[...(question?.versions ?? [])].reverse().map(entry => {
    const item = wrap('li', element('time', new Date(entry.date).toLocaleString('zh-CN')));
    item.append(element('p', entry.text));
    for (const id of entry.evidence) {
      const edge = relations.find(relation => relation.id === id);
      item.append(button('查看证据 · ' + edgeTitle(edge), () => {
        setTheme(byId.get(edge.from).themes.find(topic => byId.get(edge.to).themes.includes(topic)));
        showRelation(id);
        $('#detail').scrollIntoView({ block: 'nearest' });
      }));
    }
    return item;
  }));
}

function drawQuestions(id) {
  $('#view-form').hidden = questions.length === 0;
  questionPicker.replaceChildren(...questions.map(question => new Option(question.title, question.id)));
  if (id) questionPicker.value = id;
  drawHistory();
}

function saveArchive(next, id, confirmation) {
  if (cloud.connected) cloud.saveQuestions(next);
  else localStorage.setItem(storageKey, JSON.stringify({ version: 1, questions: next }));
  questions = next;
  drawQuestions(id);
  message(confirmation);
}

evidencePicker.append(new Option('暂不关联', ''), ...relations.map(edge => new Option(edgeTitle(edge), edge.id)));
questionPicker.addEventListener('change', drawHistory);
$('#question-form').addEventListener('submit', event => {
  event.preventDefault();
  try {
    const id = crypto.randomUUID();
    saveArchive(addQuestion(questions, $('#question').value, id), id, '问题已保存。');
    event.currentTarget.reset();
  } catch (error) { message(error.message); }
});
$('#view-form').addEventListener('submit', event => {
  event.preventDefault();
  try {
    const id = questionPicker.value;
    const evidence = evidencePicker.value ? [evidencePicker.value] : [];
    saveArchive(saveView(questions, id, $('#view').value, evidence, new Date().toISOString()), id, '已保存新的观点版本。');
  } catch (error) { message(error.message); }
});
$('#export').addEventListener('click', () => {
  const file = new Blob([JSON.stringify({ version: 1, questions, graph: { themes, nodes, relations } }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  Object.assign(link('导出', url), { download: 'shumai-universe.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$('#import').addEventListener('change', async event => {
  const control = event.currentTarget;
  const file = control.files[0];
  if (!file) return;
  try {
    const incoming = restoreArchive(JSON.parse(await file.text()));
    let merged = [...questions];
    for (const question of incoming) {
      const existing = merged.find(item => item.title === question.title);
      if (!existing) {
        const id = merged.some(item => item.id === question.id) ? crypto.randomUUID() : question.id;
        merged.push({ ...question, id });
        continue;
      }
      const revisions = new Map([...existing.versions, ...question.versions].map(entry => [JSON.stringify(entry), entry]));
      const versions = [...revisions.values()].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
      merged = merged.map(item => item.id === existing.id ? { ...item, versions } : item);
    }
    saveArchive(merged, questionPicker.value, '已合并备份，原有记录仍保留。');
  } catch (error) { message('导入失败：' + error.message); }
  finally { control.value = ''; }
});
drawQuestions();

if (cloud.connected) {
  document.querySelector('.research-panel header p').textContent = '每次保存都会新增一版，并自动同步到私人仓库。';
  window.addEventListener('shumai-pulled', () => {
    const updated = cloud.archive();
    if (JSON.stringify(updated) === JSON.stringify(questions)) return;
    const selected = questions.find(q => q.id === questionPicker.value);
    const draft = $('#view').value;
    const evidence = evidencePicker.value;
    const editing = draft !== (selected?.versions.at(-1)?.text ?? '') ||
      evidence !== (selected?.versions.at(-1)?.evidence[0] ?? '');
    questions = updated;
    drawQuestions(questions.find(q => q.title === selected?.title)?.id);
    if (editing) {
      $('#view').value = draft;
      evidencePicker.value = evidence;
      message('已合并其他设备的观点，保留当前草稿。');
    }
  });
}

$('#question').disabled=false;
$('#question-form button').disabled=false;
