import PaginationBar from './TeacherRoadmapPagination.jsx';
﻿import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import MathText from '../../../components/common/MathText.jsx';

const PAGE_SIZE = 8;
const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

export default function TeacherAddRoadmapMilestonesModal({ skills, loading, error, onRetry, onClose, onConfirm }) {
  const dialogRef = useRef(null);
  const listRef = useRef(null);
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState('ALL');
  const [selected, setSelected] = useState(() => new Set());
  const [page, setPage] = useState(1);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    dialog.querySelector('input')?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);
  const domains = useMemo(() => [...new Set(skills.map((skill) => skill.domainName).filter(Boolean))], [skills]);
  const filtered = useMemo(() => {
    const query = normalize(search.trim());
    return skills.filter((skill) => (domain === 'ALL' || skill.domainName === domain)
      && (!query || normalize([skill.skillName, skill.chapterName, skill.lessonName, skill.domainName].join(' ')).includes(query)));
  }, [skills, domain, search]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [currentPage, search, domain]);
  const field = 'h-11 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 outline-none focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-100';
  return <dialog ref={dialogRef} aria-labelledby="teacher-add-milestones-title" aria-describedby="teacher-add-milestones-description"
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === dialogRef.current) { const rect = dialogRef.current.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose(); } }}
    className="fixed inset-0 m-auto h-[min(90dvh,860px)] max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-hidden rounded-2xl bg-white p-0 text-slate-950 shadow-[0_24px_80px_-16px_rgba(15,23,42,0.35)] backdrop:bg-slate-950/45">
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-5 py-5 sm:px-6">
        <div><h2 id="teacher-add-milestones-title" className="text-xl font-extrabold">Thêm chặng học</h2>
          <p id="teacher-add-milestones-description" className="mt-1.5 text-sm text-slate-600">Chọn kỹ năng từ khung chương trình để bổ sung vào lộ trình.</p></div>
        <button type="button" onClick={onClose} aria-label="Đóng cửa sổ thêm chặng" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"><X size={20} /></button>
      </header>
      <div className="shrink-0 space-y-3 border-b border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative min-w-0 flex-1"><span className="sr-only">Tìm chặng học</span><Search size={17} className="pointer-events-none absolute left-3.5 top-3.5 text-slate-500" />
            <input autoFocus value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Tìm kỹ năng, chương hoặc bài học…" className={`${field} w-full pl-10 pr-10`} />
            {search && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => { setSearch(''); setPage(1); }} className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><X size={16} /></button>}
          </label>
          <label className="sm:w-48"><span className="sr-only">Lọc theo miền kiến thức</span><select value={domain} onChange={(event) => { setDomain(event.target.value); setPage(1); }} className={`${field} w-full px-3`}><option value="ALL">Tất cả các miền</option>{domains.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        </div>
        <p className="text-xs text-slate-600" aria-live="polite">{loading ? 'Đang tải khung chương trình…' : `${filtered.length} chặng có thể thêm · Đã chọn ${selected.size}`}</p>
      </div>
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable] px-5 sm:px-6">
        {loading ? <div role="status" className="space-y-5 py-6">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />)}<span className="sr-only">Đang tải chặng học</span></div>
          : error ? <div role="alert" className="py-10 text-center"><p className="text-sm text-rose-800">{error}</p><button type="button" onClick={onRetry} className="mt-4 rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-blue-700">Tải lại danh sách</button></div>
          : visible.length === 0 ? <div className="py-14 text-center"><p className="font-semibold">{skills.length ? 'Không tìm thấy chặng phù hợp' : 'Không còn chặng mới để thêm'}</p><p className="mt-2 text-sm text-slate-600">{skills.length ? 'Thử từ khóa khác hoặc chọn tất cả các miền.' : 'Các kỹ năng trong khung chương trình đã có trong lộ trình hoặc đang chờ lưu.'}</p></div>
          : <div className="divide-y divide-slate-200">{visible.map((skill) => {
            const checked = selected.has(skill.skillId);
            return <label key={skill.skillId} className={`flex cursor-pointer items-start gap-3 px-2 py-4 transition-colors hover:bg-slate-50 ${checked ? 'bg-blue-50/70' : ''}`}>
              <input type="checkbox" checked={checked} onChange={() => setSelected((previous) => { const next = new Set(previous); if (next.has(skill.skillId)) next.delete(skill.skillId); else next.add(skill.skillId); return next; })} className="mt-1 h-4 w-4 shrink-0 accent-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" />
              <div className="min-w-0 flex-1"><div className="text-sm font-semibold leading-6"><MathText text={skill.skillName} /></div><p className={`mt-1 text-xs leading-5 ${checked ? 'text-blue-800' : 'text-slate-600'}`}>{[skill.domainName, skill.chapterName, skill.lessonName].filter(Boolean).join(' · ')}</p></div>
              {checked && <Check size={18} aria-hidden="true" className="mt-1 shrink-0 text-blue-700" />}
            </label>;
          })}</div>}
      </div>
      {!loading && !error && <PaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        startIdx={(currentPage - 1) * PAGE_SIZE}
        endIdx={Math.min(currentPage * PAGE_SIZE, filtered.length)}
        totalItems={filtered.length}
        unitLabel="chặng"
        onChange={setPage}
        ariaLabel="Phân trang chặng có thể thêm"
      />}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
        <p className="max-w-xs text-xs leading-5 text-slate-600">Chặng được thêm vào bản đang sửa. Bấm “Lưu nháp” hoặc gửi duyệt để lưu thay đổi.</p>
        <div className="flex items-center gap-2"><button type="button" onClick={onClose} className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600">Hủy</button>
          <button type="button" disabled={loading || Boolean(error) || selected.size === 0} onClick={() => onConfirm([...selected])} className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"><Plus size={17} /> Thêm{selected.size > 0 ? ` ${selected.size}` : ''} chặng</button></div>
      </footer>
    </div>
  </dialog>;
}
