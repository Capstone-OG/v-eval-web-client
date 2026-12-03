import test from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../src/services/apiClient.js';
import contentService from '../src/services/contentService.js';
import {
  buildTextbookTargetKey,
  resolveRevisionSourceId,
  normalizeNullableGuid,
  indexRevisionsByTarget,
  resolveEffectiveRevisionContent,
  getRevisionStatusMeta
} from '../src/utils/textbookRevisions.js';

test('buildTextbookTargetKey normalizes whitespace and case matching BE TextbookRevisionMapper', () => {
  const key1 = buildTextbookTargetKey(
    '  Chương 1: Vật lí   nhiệt ',
    'Bài 1: Sự chuyển thể',
    'Dạng 1: Mô hình động học phân tử  '
  );
  const key2 = buildTextbookTargetKey(
    'chương 1: vật lí nhiệt',
    'bài 1: sự chuyển thể',
    'dạng 1: mô hình động học phân tử'
  );
  assert.equal(key1, key2);
  assert.equal(key1, 'chương 1: vật lí nhiệt||bài 1: sự chuyển thể||dạng 1: mô hình động học phân tử');
  assert.equal(buildTextbookTargetKey('', '', '', 'CUSTOM||KEY'), 'custom||key');
});

test('resolveRevisionSourceId falls back deterministically to file key when sourceId is missing', () => {
  assert.equal(resolveRevisionSourceId('src-123', 'SGK.pdf'), 'src-123');
  assert.equal(resolveRevisionSourceId('', 'SGK Vat Li 12.pdf'), 'file:sgk vat li 12.pdf');
  assert.equal(resolveRevisionSourceId('', ''), 'default');
});

test('normalizeNullableGuid rejects empty string and accepts valid UUID only', () => {
  assert.equal(normalizeNullableGuid(''), null);
  assert.equal(normalizeNullableGuid('not-a-guid'), null);
  const valid = '11111111-2222-4333-8444-555555555555';
  assert.equal(normalizeNullableGuid(valid), valid);
});

test('teacher unapproved draft or pending review never leaks into official textbook content', () => {
  const res = resolveEffectiveRevisionContent({
    baseTheory: 'Noi dung SGK goc chuan GDPT 2018',
    baseMethod: 'Phuong phap chuan goc',
    activeRevision: null,
    myDraftRevision: {
      status: 'PENDING_REVIEW',
      proposedTheory: 'Noi dung nhap co chu Test',
      proposedMethod: 'Phuong phap nhap Test'
    },
    previewMyDraft: false
  });

  assert.equal(res.theoryContent, 'Noi dung SGK goc chuan GDPT 2018');
  assert.equal(res.methodContent, 'Phuong phap chuan goc');
  assert.equal(res.officialTheory, 'Noi dung SGK goc chuan GDPT 2018');
  assert.equal(res.isShowingDraftPreview, false);
  assert.equal(res.draftStatus, 'PENDING_REVIEW');
});

test('teacher can preview their own draft explicitly without changing official text', () => {
  const res = resolveEffectiveRevisionContent({
    baseTheory: 'Noi dung goc',
    baseMethod: 'PP goc',
    activeRevision: {
      status: 'APPROVED',
      isActive: true,
      versionNumber: 1,
      proposedTheory: 'Ban v1 da duyet',
      proposedMethod: 'PP v1 da duyet'
    },
    myDraftRevision: {
      status: 'DRAFT',
      proposedTheory: 'Ban nhap v2 cua giao vien',
      proposedMethod: 'PP nhap v2'
    },
    previewMyDraft: true
  });

  assert.equal(res.theoryContent, 'Ban nhap v2 cua giao vien');
  assert.equal(res.officialTheory, 'Ban v1 da duyet');
  assert.equal(res.activeVersionNumber, 1);
  assert.equal(res.isShowingDraftPreview, true);
});

test('archived or rejected revisions are ignored as active official overlay', () => {
  const archivedRes = resolveEffectiveRevisionContent({
    baseTheory: 'Ban goc',
    baseMethod: 'PP goc',
    activeRevision: {
      status: 'ARCHIVED',
      isActive: false,
      versionNumber: 1,
      proposedTheory: 'Ban v1 cu'
    }
  });
  assert.equal(archivedRes.theoryContent, 'Ban goc');
  assert.equal(archivedRes.activeVersionNumber, 0);
  assert.equal(getRevisionStatusMeta('ARCHIVED').label, 'Bản cũ đã lưu trữ');
});

test('indexRevisionsByTarget keeps the newest revision per targetKey', () => {
  const map = indexRevisionsByTarget([
    {
      revisionId: 'r1',
      targetKey: 'k1',
      updatedAt: '2026-12-03T10:00:00Z',
      status: 'ARCHIVED'
    },
    {
      revisionId: 'r2',
      targetKey: 'k1',
      updatedAt: '2026-12-03T12:00:00Z',
      status: 'APPROVED'
    }
  ]);
  assert.equal(map.get('k1')?.revisionId, 'r2');
});

test('contentService revision endpoints hit exact backend routes', async () => {
  const origGet = apiClient.get;
  const origPost = apiClient.post;
  const calls = [];

  apiClient.get = async (url, config) => {
    calls.push({ method: 'GET', url, config });
    return { data: [] };
  };
  apiClient.post = async (url, body) => {
    calls.push({ method: 'POST', url, body });
    return { data: { ok: true } };
  };

  try {
    await contentService.getActiveTextbookRevisions('src-1');
    await contentService.getMyTextbookDrafts('src-1');
    await contentService.getTextbookRevisionQueue('src-1', 'PENDING_REVIEW');
    await contentService.getTextbookRevisionHistory('src-1', 'c1||l1||p1');
    await contentService.saveTextbookDraft({ sourceId: 'src-1', proposedTheory: 'abc' });
    await contentService.submitTextbookRevision('rev-1', 'Fix formula');
    await contentService.reviewTextbookRevision('rev-1', { decision: 'APPROVED' });
    await contentService.rollbackTextbookRevision('rev-1', { useOriginalSnapshot: true });

    assert.equal(calls.length, 8);
    assert.deepEqual(calls[0], { method: 'GET', url: '/api/content/textbook-revisions/active', config: { params: { sourceId: 'src-1' } } });
    assert.deepEqual(calls[1], { method: 'GET', url: '/api/content/textbook-revisions/my-drafts', config: { params: { sourceId: 'src-1' } } });
    assert.deepEqual(calls[2], { method: 'GET', url: '/api/content/textbook-revisions/queue', config: { params: { status: 'PENDING_REVIEW', sourceId: 'src-1' } } });
    assert.deepEqual(calls[3], { method: 'GET', url: '/api/content/textbook-revisions/history', config: { params: { sourceId: 'src-1', targetKey: 'c1||l1||p1' } } });
    assert.equal(calls[4].url, '/api/content/textbook-revisions/draft');
    assert.equal(calls[5].url, '/api/content/textbook-revisions/rev-1/submit');
    assert.equal(calls[6].url, '/api/content/textbook-revisions/rev-1/review');
    assert.equal(calls[7].url, '/api/content/textbook-revisions/rev-1/rollback');
  } finally {
    apiClient.get = origGet;
    apiClient.post = origPost;
  }
});

