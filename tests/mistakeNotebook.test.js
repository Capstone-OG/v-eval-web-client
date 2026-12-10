import test from 'node:test';
import assert from 'node:assert/strict';
import { carelessLabel, filterMistakes, groupMistakesBySubject, loadAllNotebookPages, mistakeTag, getDuePracticePatterns } from '../src/utils/mistakeNotebook.js';

test('concept filter matches the displayed fallback for missing or unrecognized causes', () => {
  const items = [null, undefined, '', '  ', 'UNKNOWN', ' missing_concept ', 'MISSING_CONCEPT', 'CARELESS', 'MISREAD_QUESTION']
    .map((cognitiveErrorTag, id) => ({ id, cognitiveErrorTag, isMastered: false }));
  const displayed = items.filter((item) => mistakeTag(item) === 'MISSING_CONCEPT');
  assert.deepEqual(filterMistakes(items, 'ALL', 'MISSING_CONCEPT'), displayed);
  assert.equal(displayed.length, 7);
  assert.equal(filterMistakes(items, 'MASTERED', 'MISSING_CONCEPT').length, 0);
  assert.equal(items[0].cognitiveErrorTag, null);
});

test('local filters combine mastery and cause without changing the source dataset', () => {
  const items = [
    { id: 1, isMastered: false, cognitiveErrorTag: 'CARELESS' },
    { id: 2, isMastered: true, cognitiveErrorTag: 'CARELESS' },
    { id: 3, isMastered: false, cognitiveErrorTag: 'MISREAD_QUESTION' },
    { id: 4, isMastered: false, cognitiveErrorTag: null },
  ];
  assert.deepEqual(filterMistakes(items, 'UNMASTERED', 'CARELESS').map((i) => i.id), [1]);
  assert.deepEqual(filterMistakes(items, 'MASTERED').map((i) => i.id), [2]);
  assert.deepEqual(filterMistakes(items, 'ALL', 'MISREAD_QUESTION').map((i) => i.id), [3]);
  assert.equal(filterMistakes(items).length, 4);
  assert.equal(items.length, 4);
});

test('history and geography use the general careless label while other subjects retain theirs', () => {
  for (const subject of ['Lịch sử', 'Địa lý', 'Địa lí', 'LỊCH SỬ', 'Lich su']) {
    assert.equal(carelessLabel(subject), 'Bất cẩn');
  }
  for (const subject of ['Toán', 'Vật lý', 'Hóa học', '']) {
    assert.equal(carelessLabel(subject), 'Tính ẩu');
  }
});

test('separate careless filters partition by subject and combine with mastery', () => {
  const items = [
    { id: 1, _subjectName: 'Lịch sử', cognitiveErrorTag: 'CARELESS', isMastered: false },
    { id: 2, _subjectName: 'Địa lý', cognitiveErrorTag: 'CARELESS', isMastered: true },
    { id: 3, _subjectName: 'Toán', cognitiveErrorTag: 'CARELESS', isMastered: false },
    { id: 4, _subjectName: 'Lịch sử', cognitiveErrorTag: 'MISSING_CONCEPT', isMastered: false },
  ];
  assert.deepEqual(filterMistakes(items, 'ALL', 'CARELESS_GENERAL').map((i) => i.id), [1, 2]);
  assert.deepEqual(filterMistakes(items, 'ALL', 'CARELESS_CALCULATION').map((i) => i.id), [3]);
  assert.deepEqual(filterMistakes(items, 'UNMASTERED', 'CARELESS_GENERAL').map((i) => i.id), [1]);
  assert.equal(items[0].cognitiveErrorTag, 'CARELESS');
});

test('groups subject metadata without guessing from question text', () => {
  const items = [
    { id: 1, _subjectName: ' Toán ' },
    { id: 2, _subjectName: 'Lịch sử' },
    { id: 3, _subjectName: 'toán' },
    { id: 4, _content: 'Toán' },
  ];
  const groups = groupMistakesBySubject(items);
  assert.deepEqual(groups.map((g) => [g.subject, g.items.map((i) => i.id)]), [
    ['Toán', [1, 3]], ['Lịch sử', [2]], ['Chưa xác định môn', [4]],
  ]);
});

test('loads beyond the first API page and preserves filters and totals', async () => {
  const requests = [];
  const data = Array.from({ length: 113 }, (_, id) => ({ id, isMastered: id < 10 }));
  const result = await loadAllNotebookPages(async (params) => {
    requests.push(params);
    return { items: data.slice((params.pageIndex - 1) * 50, params.pageIndex * 50), totalCount: data.length };
  }, { studentId: 'student', cognitiveErrorTag: 'CARELESS' });
  assert.deepEqual(result.items, data);
  assert.equal(result.masteredCount, 10);
  assert.equal(result.unmasteredCount, 103);
  assert.deepEqual(requests.map((r) => r.pageIndex), [1, 2, 3]);
  assert.ok(requests.every((r) => r.studentId === 'student' && r.cognitiveErrorTag === 'CARELESS'));
});

test('does not silently accept missing later pages', async () => {
  await assert.rejects(loadAllNotebookPages(async ({ pageIndex }) => ({
    items: pageIndex === 1 ? [{ id: 1 }] : [], totalCount: 2,
  }), {}), /Incomplete notebook/);
});


test('due practice selection keeps every notebook entry including due and mastered items', () => {
  const due = [{ mistakeNotebookId: 'due-a' }, { mistakeNotebookId: 'due-b' }];
  const groups = [{ code: 'DOM_MATH', patterns: [
    { key: 'mixed', items: [{ id: 'due-a' }, { id: 'later', isMastered: false }, { id: 'mastered', isMastered: true }], dueItems: [due[0]] },
    { key: 'due-only', items: [{ id: 'due-b' }], dueItems: [due[1]] },
    { key: 'later-only', items: [{ id: 'later-2' }], dueItems: [] },
  ] }];
  const original = structuredClone(groups);
  const practicePatterns = getDuePracticePatterns(groups);
  assert.deepEqual(practicePatterns.map(p => p.key), ['mixed', 'due-only']);
  assert.ok(practicePatterns.every(p => p.dueItems.length > 0));
  assert.deepEqual(groups, original);
  assert.deepEqual(groups[0].patterns.flatMap(p => p.items.map(i => i.id)), ['due-a', 'later', 'mastered', 'due-b', 'later-2']);
  assert.deepEqual(getDuePracticePatterns([]), []);
});
