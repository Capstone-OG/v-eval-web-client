export const NOTEBOOK_BATCH_SIZE = 6;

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
