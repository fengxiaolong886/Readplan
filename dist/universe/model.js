import { nodes, relations } from './data.js';

export function forTheme(theme) {
  const selected = nodes.filter(node => node.themes.includes(theme));
  const ids = new Set(selected.map(node => node.id));
  return { nodes: selected, edges: relations.filter(edge => ids.has(edge.from) && ids.has(edge.to)) };
}

function requireText(value, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error('请输入有效文字。');
  return value.trim();
}

export function addQuestion(questions, title, id) {
  const text = requireText(title, 160);
  if (questions.some(question => question.title === text)) throw new Error('已经记录过这个问题。');
  return [...questions, { id, title: text, versions: [] }];
}

export function saveView(questions, id, text, evidence, date) {
  const view = requireText(text, 4000);
  if (!questions.some(question => question.id === id) ||
      !Array.isArray(evidence) || evidence.some(key => !relations.some(edge => edge.id === key)) ||
      typeof date !== 'string' || !Number.isFinite(Date.parse(date))) throw new Error('问题、关联证据或日期无效。');
  return questions.map(question => question.id === id
    ? { ...question, versions: [...question.versions, { text: view, evidence: [...new Set(evidence)], date }] }
    : question);
}

export function restoreArchive(data) {
  if (data?.version !== 1 || !Array.isArray(data.questions)) throw new Error('无法识别思想档案格式。');
  return data.questions.reduce((questions, question) => {
    if (typeof question?.id !== 'string' || !/^[a-z0-9-]{1,80}$/.test(question.id) ||
        !Array.isArray(question.versions) || questions.some(item => item.id === question.id)) throw new Error('档案包含无效问题。');
    return question.versions.reduce((next, entry) => saveView(next, question.id, entry?.text, entry?.evidence, entry?.date),
      addQuestion(questions, question.title, question.id));
  }, []);
}
