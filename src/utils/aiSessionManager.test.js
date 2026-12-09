import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAiTranscriptMessage,
  formatReportReason,
  normalizeTutorOptionLetter
} from './aiSessionManager.js';

test('normalizeTutorOptionLetter filters out NONE and Vietnamese placeholders', () => {
  assert.equal(normalizeTutorOptionLetter('NONE'), '');
  assert.equal(normalizeTutorOptionLetter('none', 'B'), 'B');
  assert.equal(normalizeTutorOptionLetter('Chưa chọn'), '');
  assert.equal(normalizeTutorOptionLetter('Chưa xác định', 'A'), 'A');
  assert.equal(normalizeTutorOptionLetter(' c '), 'C');
});

test('formatAiTranscriptMessage hides NONE option and preserves student query', () => {
  const noneWithQuery = {
    role: 'student',
    option: 'NONE',
    option_text: null,
    query: 'vậy chỉ em hướng đi đi'
  };
  assert.equal(formatAiTranscriptMessage(noneWithQuery), 'vậy chỉ em hướng đi đi');

  const realChoiceWithQuery = {
    role: 'student',
    option: 'B',
    option_text: '720',
    query: 'Vì sao dùng chỉnh hợp lại sai?'
  };
  assert.equal(
    formatAiTranscriptMessage(realChoiceWithQuery),
    'Em chọn phương án B: 720\nVì sao dùng chỉnh hợp lại sai?'
  );

  assert.equal(
    formatAiTranscriptMessage({ role: 'tutor', text: 'Thử đếm số cách chọn 3 điểm nhé.' }),
    'Thử đếm số cách chọn 3 điểm nhé.'
  );
});

test('formatReportReason localizes enum reason codes and removes dangling colons', () => {
  assert.equal(
    formatReportReason('confusing_guidance:'),
    'Gợi ý khó hiểu hoặc không bám sát đề bài'
  );
  assert.equal(
    formatReportReason('hallucination: Sai công thức tổ hợp'),
    'AI cung cấp thông tin sai lệch / Ảo giác kiến thức: Sai công thức tổ hợp'
  );
  assert.equal(
    formatReportReason('revealed_direct_answer'),
    'AI vô tình tiết lộ đáp án trực tiếp (Mất tính gợi mở)'
  );
  assert.equal(formatReportReason('', 'Mặc định'), 'Mặc định');
});

