export const NOTEBOOK_BATCH_SIZE = 6;

export function mistakeTag(item) {
  const tag = String(item.cognitiveErrorTag || '').trim().toUpperCase();
  return ['CARELESS', 'MISREAD_QUESTION', 'MISSING_CONCEPT'].includes(tag) ? tag : 'MISSING_CONCEPT';
}

export function carelessLabel(subject = '') {
  const name = subject.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  return /\blich su\b|\bdia ly\b|\bdia li\b/.test(name) ? 'Bất cẩn' : 'Tính ẩu';
}

export function filterMistakes(items, mastery = 'ALL', tag = 'ALL') {
  return items.filter((item) =>
    (mastery === 'ALL' || (mastery === 'MASTERED' ? item.isMastered : !item.isMastered)) &&
    (tag === 'ALL' ||
      (tag === 'CARELESS_GENERAL' || tag === 'CARELESS_CALCULATION'
        ? mistakeTag(item) === 'CARELESS' &&
          carelessLabel(item._subjectName) === (tag === 'CARELESS_GENERAL' ? 'Bất cẩn' : 'Tính ẩu')
        : mistakeTag(item) === tag)));
}

export function groupMistakesBySubject(items) {
  const groups = new Map();
  for (const item of items) {
    const subject = item._subjectName?.trim() || 'Chưa xác định môn';
    const key = subject.normalize('NFC').toLocaleLowerCase('vi-VN');
    if (!groups.has(key)) groups.set(key, { key, subject, items: [] });
    groups.get(key).items.push(item);
  }
  return [...groups.values()];
}

// Follow the API total instead of silently stopping at the first 50 entries.
export async function loadAllNotebookPages(fetchPage, filters) {
  const first = await fetchPage({ ...filters, pageIndex: 1, pageSize: 50 });
  const items = [...(first.items || [])];
  let pageIndex = 2;
  while (items.length < first.totalCount) {
    const page = await fetchPage({ ...filters, pageIndex, pageSize: 50 });
    if (!page.items?.length) throw new Error('Incomplete notebook response');
    items.push(...page.items);
    pageIndex += 1;
  }
  return {
    ...first,
    items,
    masteredCount: items.filter((item) => item.isMastered).length,
    unmasteredCount: items.filter((item) => !item.isMastered).length,
  };
}
