export function merge(base, incoming) {
  for (const state of [base, incoming]) {
    if (state?.version !== 1 || !state.fields || !Array.isArray(state.questions)) throw Error('无法识别同步数据，已暂停写入');
  }
  const fields = { ...base.fields };
  for (const [key, entry] of Object.entries(incoming.fields)) {
    if (entry.at > (fields[key]?.at ?? -1)) fields[key] = entry;
  }
  const questions = structuredClone(base.questions);
  for (const question of incoming.questions) {
    const previous = questions.find(item => item.title === question.title);
    if (!previous) {
      const copy = structuredClone(question);
      if (questions.some(item => item.id === copy.id)) copy.id = crypto.randomUUID();
      questions.push(copy);
      continue;
    }
    const unique = new Map([...previous.versions, ...question.versions].map(item => [JSON.stringify(item), item]));
    previous.versions = [...unique.values()].sort((a,b) => Date.parse(a.date)-Date.parse(b.date));
  }
  return {version:1, fields, questions};
}

export function applyShelf(shelf, state) {
  const result = { topics:shelf.topics, read:[], wishlist:[] };
  const seen = new Set();
  function append(book, status) {
    if (seen.has(book.id)) return;
    seen.add(book.id);
    const destination = state.fields['status:'+book.id]?.value ?? status;
    const rating = state.fields['rating:'+book.id];
    result[destination].push(rating ? {...book,rating:rating.value} : book);
  }
  for (const status of ['read','wishlist']) for (const book of shelf[status]) append(book,status);
  for (const [key,entry] of Object.entries(state.fields)) {
    if (key.startsWith('book:')) append(entry.value,'wishlist');
  }
  return result;
}
