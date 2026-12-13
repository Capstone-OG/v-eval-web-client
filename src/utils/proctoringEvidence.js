const FLAGGED_STATUSES = new Set(['FLAGGED_FOR_REVIEW', 'FLAGGED', 'UNDER_REVIEW']);

export function getMockSubmissionTime(record) {
  if (String(record?.status || '').toUpperCase() === 'IN_PROGRESS') return null;
  return record?.submittedAt || record?.completedAt || null;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Determine whether a mock exam submission requires proctoring attention.
 * Matches Backend BE threshold (>= 3 tab departures, integrity flags, or face-absent snapshots).
 */
export function isProctoringFlagged(record) {
  if (!record || typeof record !== 'object') return false;
  const verdict = String(record.mentorVerdict || '').toUpperCase();
  if (verdict === 'APPROVED' || verdict === 'DISQUALIFIED'
    || String(record.status || '').toUpperCase() === 'DISQUALIFIED') return false;
  const tabCount = Number(record.tabDepartureCount ?? record.tabDepartures ?? 0);
  const integrity = String(record.integrityStatus || '').toUpperCase();
  const status = String(record.status || record.proctoringStatus || '').toUpperCase();
  const snapshots = Array.isArray(record.snapshots)
    ? record.snapshots
    : Array.isArray(record.visualAuditTrail)
      ? record.visualAuditTrail
      : [];
  const hasFaceMissing = snapshots.some((snap) => snap && snap.faceDetected === false);

  return tabCount >= 3
    || FLAGGED_STATUSES.has(integrity)
    || FLAGGED_STATUSES.has(status)
    || hasFaceMissing;
}

/**
 * Normalize backend/local mock submission summaries into one consistent structure for Teacher UI.
 */
export function normalizeTeacherMockSubmission(item, { studentNameMap, examTitleMap } = {}) {
  const id = item?.submissionId || item?.id || '';
  const studentKey = item?.studentId ? String(item.studentId).toLowerCase() : '';
  const examKey = item?.examId ? String(item.examId).toLowerCase() : '';

  const resolvedStudentName =
    item?.studentName
    || studentNameMap?.get?.(studentKey)
    || '';

  const resolvedExamTitle =
    item?.examTitle
    || item?.title
    || examTitleMap?.get?.(examKey)
    || 'Đề thi thử V-ACT 120 câu';

  const score =
    item?.totalScore ?? item?.score ?? item?.rawScore ?? null;

  const submittedAt = getMockSubmissionTime(item);

  const snapshotsCount =
    item?.snapshotsCount
    ?? (Array.isArray(item?.snapshots) ? item.snapshots.length : undefined)
    ?? 0;

  return {
    ...item,
    id,
    submissionId: id,
    title: resolvedExamTitle,
    examTitle: resolvedExamTitle,
    examType: item?.examType || 'MOCK_EXAM',
    studentName: resolvedStudentName,
    score,
    totalScore: score,
    maxScore: item?.maxScore ?? 1200,
    completedAt: submittedAt,
    submittedAt,
    snapshotsCount,
    tabDepartureCount: Number(item?.tabDepartureCount ?? 0),
    integrityStatus: item?.integrityStatus || 'NORMAL',
    proctoringStatus: isProctoringFlagged(item) ? 'FLAGGED' : (item?.status || 'COMPLETED'),
  };
}

export function sanitizeFilePart(value, fallback = 'hoc-sinh') {
  const cleaned = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return cleaned || fallback;
}

export function formatSnapshotFilename(snap, index, studentName = '') {
  const order = String(index + 1).padStart(2, '0');
  const who = sanitizeFilePart(studentName, 'thi-sinh');
  const stamp = snap?.capturedAt
    ? new Date(snap.capturedAt).toISOString().replace(/[:.]/g, '-').slice(0, 19)
    : 'snapshot';
  const faceTag = snap?.faceDetected === false ? 'vang-mat' : 'co-mat';
  return `${order}_${who}_${stamp}_${faceTag}.jpg`;
}

export function dataUrlToUint8Array(dataUrl) {
  const str = String(dataUrl || '');
  const commaIdx = str.indexOf(',');
  if (commaIdx === -1 || !str.startsWith('data:')) {
    return null;
  }
  const meta = str.slice(0, commaIdx);
  const body = str.slice(commaIdx + 1);
  if (meta.includes(';base64')) {
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new TextEncoder().encode(decodeURIComponent(body));
}

async function resolveSnapshotBytes(snapshotUrl) {
  const inlineBytes = dataUrlToUint8Array(snapshotUrl);
  if (inlineBytes) return inlineBytes;
  if (!snapshotUrl || typeof fetch !== 'function') return null;

  const response = await fetch(snapshotUrl);
  if (!response.ok) return null;
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Build a minimal RFC-compliant Store (uncompressed, method 0) ZIP archive from `{ name, data: Uint8Array }[]`.
 */
export function buildZipArchive(entries = []) {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  entries.forEach((entry) => {
    const nameBytes = encoder.encode(String(entry.name || 'file.bin'));
    const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data || 0);
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Store
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + data.length;
  });

  const centralSize = centralChunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of localChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  out.set(eocd, pos);
  return out;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadSnapshotImage(snap, index, studentName = '') {
  const bytes = await resolveSnapshotBytes(snap?.snapshotUrl);
  const filename = formatSnapshotFilename(snap, index, studentName);
  if (bytes) {
    triggerBlobDownload(new Blob([bytes], { type: 'image/jpeg' }), filename);
    return true;
  }
  return false;
}

export async function downloadProctoringEvidenceZip({ detail, snapshots = [], studentName = '', examTitle = '' }) {
  const entries = [];
  for (let i = 0; i < snapshots.length; i++) {
    const snap = snapshots[i];
    const bytes = await resolveSnapshotBytes(snap?.snapshotUrl);
    if (bytes) {
      entries.push({
        name: `snapshots/${formatSnapshotFilename(snap, i, studentName)}`,
        data: bytes
      });
    }
  }

  const manifest = {
    exportedAt: new Date().toISOString(),
    submissionId: detail?.submissionId || detail?.id || null,
    studentId: detail?.studentId || null,
    studentName: studentName || detail?.studentName || '',
    examTitle: examTitle || detail?.examTitle || 'Đề thi thử V-ACT',
    status: detail?.status || '',
    integrityStatus: detail?.integrityStatus || '',
    tabDepartureCount: Number(detail?.tabDepartureCount ?? 0),
    mentorVerdict: detail?.mentorVerdict || '',
    mentorNotes: detail?.mentorNotes || '',
    totalScore: detail?.totalScore ?? detail?.score ?? null,
    totalCorrect: detail?.totalCorrect ?? null,
    totalQuestions: detail?.totalQuestions ?? null,
    snapshots: snapshots.map((s, idx) => ({
      order: idx + 1,
      id: s.id,
      capturedAt: s.capturedAt,
      faceDetected: s.faceDetected !== false,
      fileName: formatSnapshotFilename(s, idx, studentName)
    }))
  };

  entries.push({
    name: 'bien-ban-giam-sat.json',
    data: new TextEncoder().encode(JSON.stringify(manifest, null, 2))
  });

  const zipBytes = buildZipArchive(entries);
  const shortId = sanitizeFilePart(String(detail?.submissionId || detail?.id || 'mock').slice(-8), 'mock');
  const who = sanitizeFilePart(studentName || detail?.studentName, 'thi-sinh');
  triggerBlobDownload(new Blob([zipBytes], { type: 'application/zip' }), `minh-chung_${who}_${shortId}.zip`);
  return entries.length;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function openPrintableProctoringReport({ detail, snapshots = [], studentName = '', examTitle = '' }) {
  if (typeof window === 'undefined') return false;
  const popup = window.open('', '_blank', 'width=960,height=780');
  if (!popup) return false;

  const resolvedStudent = studentName || detail?.studentName || detail?.studentId || 'Thí sinh';
  const resolvedExam = examTitle || detail?.examTitle || 'Đề thi thử V-ACT 120 câu';
  const score = detail?.score ?? detail?.totalScore;
  const tabDepartures = Number(detail?.tabDepartureCount ?? 0);

  const cardsHtml = snapshots.length === 0
    ? '<p style="color:#64748b;font-style:italic;">Chưa ghi nhận ảnh chụp webcam nào trong phiên thi này.</p>'
    : `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;">
        ${snapshots.map((snap, idx) => `
          <div style="border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;break-inside:avoid;">
            <img src="${escapeHtml(snap.snapshotUrl || '')}" alt="Snapshot ${idx + 1}" style="width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#0f172a;" />
            <div style="padding:8px;font-size:11px;display:flex;justify-content:space-between;background:#f8fafc;">
              <strong>Ảnh #${idx + 1}</strong>
              <span>${snap.capturedAt ? escapeHtml(new Date(snap.capturedAt).toLocaleString('vi-VN')) : '—'}</span>
            </div>
            <div style="padding:0 8px 8px;font-size:11px;background:#f8fafc;color:${snap.faceDetected !== false ? '#047857' : '#be123c'};font-weight:700;">
              ${snap.faceDetected !== false ? 'Khuôn mặt hợp lệ' : 'Cảnh báo: Vắng mặt / Che camera'}
            </div>
          </div>
        `).join('')}
      </div>`;

  popup.document.write(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Biên bản Giám sát Thi thử - ${escapeHtml(resolvedStudent)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; padding: 28px; line-height: 1.5; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 20px; margin: 16px 0 22px; padding: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; font-size: 13px; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <h1>BIÊN BẢN TRÍCH XUẤT MINH CHỨNG GIÁM SÁT THI THỬ V-ACT</h1>
  <div style="font-size:12px;color:#475569;">Xuất lúc: ${escapeHtml(new Date().toLocaleString('vi-VN'))}</div>
  <div class="meta">
    <div><strong>Thí sinh:</strong> ${escapeHtml(resolvedStudent)}</div>
    <div><strong>Đề thi:</strong> ${escapeHtml(resolvedExam)}</div>
    <div><strong>Mã bài nộp:</strong> <code>${escapeHtml(detail?.submissionId || detail?.id || '—')}</code></div>
    <div><strong>Điểm số:</strong> ${score != null ? `${escapeHtml(score)} / 1200` : '—'} (${escapeHtml(detail?.totalCorrect ?? 0)}/${escapeHtml(detail?.totalQuestions ?? 120)} câu)</div>
    <div><strong>Số lần rời màn hình:</strong> ${tabDepartures} lần</div>
    <div><strong>Trạng thái / Thẩm định:</strong> ${escapeHtml(detail?.status || '—')} · ${escapeHtml(detail?.integrityStatus || 'NORMAL')} ${detail?.mentorVerdict ? `(${escapeHtml(detail.mentorVerdict)})` : ''}</div>
    ${detail?.mentorNotes ? `<div style="grid-column:span 2;"><strong>Ghi chú giáo viên:</strong> ${escapeHtml(detail.mentorNotes)}</div>` : ''}
  </div>
  <h2 style="font-size:15px;margin:0 0 12px;">Chuỗi ảnh chụp webcam (${snapshots.length} ảnh)</h2>
  ${cardsHtml}
  <script>window.addEventListener('load', () => { setTimeout(() => window.print(), 250); });</script>
</body>
</html>`);
  popup.document.close();
  return true;
}

