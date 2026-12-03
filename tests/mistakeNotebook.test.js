import test from 'node:test';
import assert from 'node:assert/strict';
import { groupMistakesBySubject, loadAllNotebookPages } from '../src/utils/mistakeNotebook.js';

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
