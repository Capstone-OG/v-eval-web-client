import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  Users,
  CheckCircle2,
  FileText,
  Trash2,
  Flame,
  Target,
  ArrowLeftRight,
  ChevronDown
} from 'lucide-react';
import { practiceService } from '../../services/practiceService';
import { toast } from '../../context/ToastContext';
import {
  getOfflineSessionPlan,
  saveOfflineSessionPlan,
  buildMicroGroupsFromStudents,
  generateDefaultSessionPlan,
  hasMatchingRoster
} from '../../utils/offlineSessionStore';

export default function OfflineSessionPreparationModal({
  isOpen,
  onClose,
  session,
  onSaveSuccess
}) {
  const [activeTab, setActiveTab] = useState('part1'); // 'part1' | 'part2'
  const [plan, setPlan] = useState(null);
  const [heatmapData, setHeatmapData] = useState(null);
  const [loadingHeatmap, setLoadingHeatmap] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openMoveMenuKey, setOpenMoveMenuKey] = useState(null);

  useEffect(() => {
    if (!openMoveMenuKey) return undefined;
    const handleOutsideClick = (event) => {
      if (!event.target.closest?.('[data-move-menu]')) {
        setOpenMoveMenuKey(null);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpenMoveMenuKey(null);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openMoveMenuKey]);

  // Load kế hoạch buổi học đồng bộ 100% danh sách học sinh thật từ Backend
  useEffect(() => {
    if (!isOpen || !session) return;

    const sessionId = session.sessionId || session.id;
    const classId = session.classId;

    const loadSessionData = async () => {
      setLoadingHeatmap(true);
      try {
        // Tải đồng thời ma trận nhiệt (heatmap) và dữ liệu chuyên cần để lấy danh sách học sinh thật
        const [hmRes, attRes] = await Promise.allSettled([
          classId ? practiceService.getClassHeatmap(classId) : Promise.resolve(null),
          sessionId ? practiceService.getSessionAttendances(sessionId) : Promise.resolve(null)
        ]);

        const hm = hmRes.status === 'fulfilled' ? hmRes.value : null;
        const attData = attRes.status === 'fulfilled' ? attRes.value : null;

        setHeatmapData(hm);

        // Xây dựng danh sách họ tên thật của học sinh từ dữ liệu lớp học
        const rows = hm?.rows || [];
        const attRecords = attData?.records || attData?.Records || [];
        const nameMap = new Map();
        rows.forEach((r) => {
          if (r.studentId && r.studentName) nameMap.set(r.studentId, r.studentName);
        });

        // Đếm họ tên trùng lặp trong lớp để đánh dấu mã định danh phân biệt
        const nameCountMap = new Map();
        rows.forEach((r) => {
          const n = (r.studentName || '').trim();
          if (n) nameCountMap.set(n, (nameCountMap.get(n) || 0) + 1);
        });
        attRecords.forEach((a) => {
          const n = (a.studentName || nameMap.get(a.studentId) || '').trim();
          if (n) nameCountMap.set(n, (nameCountMap.get(n) || 0) + 1);
        });

        const formatStudentDisplayName = (rawName, studentId) => {
          const trimmed = (rawName || '').trim();
          if (!trimmed) return studentId ? `Học sinh #${String(studentId).slice(-4).toUpperCase()}` : 'Học sinh';
          if ((nameCountMap.get(trimmed) || 0) > 1 && studentId) {
            return `${trimmed} (#${String(studentId).slice(-4).toUpperCase()})`;
          }
          return trimmed;
        };

        let realStudents = [];
        if (rows.length > 0) {
          realStudents = rows.map((r) => ({
            id: r.studentId,
            name: formatStudentDisplayName(r.studentName, r.studentId),
            currentScore: r.overallMastery != null ? `${Math.round(r.overallMastery * 100)}%` : '0%'
          }));
        } else if (attRecords.length > 0) {
          realStudents = attRecords.map((r) => ({
            id: r.studentId,
            name: formatStudentDisplayName(r.studentName || nameMap.get(r.studentId), r.studentId),
            currentScore: '0%'
          }));
        }

        // Đọc kế hoạch hiện có (kiểm tra đối soát đúng học sinh của lớp)
        let currentPlan = getOfflineSessionPlan(sessionId, null);

        if (!currentPlan || !hasMatchingRoster(currentPlan, realStudents)) {
          // Tạo kế hoạch mới bám sát 100% học sinh thật của lớp
          currentPlan = generateDefaultSessionPlan(session, realStudents, hm?.columns || []);
          saveOfflineSessionPlan(sessionId, currentPlan);
        } else if (
          realStudents.length > 0 &&
          (!currentPlan.part2?.microGroups || currentPlan.part2.microGroups.length === 0)
        ) {
          // Cập nhật phân nhóm bàn học bằng học sinh thật nếu trước đó chưa có
          currentPlan = {
            ...currentPlan,
            part2: {
              ...currentPlan.part2,
              microGroups: buildMicroGroupsFromStudents(realStudents, hm?.columns || [])
            }
          };
          saveOfflineSessionPlan(sessionId, currentPlan);
        }

        setPlan(currentPlan);
      } catch (err) {
        console.warn('[OfflineSessionPrep] Error loading session data:', err.message);
        setPlan(getOfflineSessionPlan(sessionId, session));
      } finally {
        setLoadingHeatmap(false);
      }
    };

    loadSessionData();
  }, [isOpen, session]);

  if (!isOpen || !session) return null;

  if (!plan) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <div className="text-xs font-bold text-slate-800">Đang nạp dữ liệu lớp học...</div>
          <div className="text-[11px] text-slate-500">Đồng bộ danh sách học sinh và điểm yếu</div>
        </div>
      </div>
    );
  }

  // Thêm dạng bài vào danh sách chữa bài chung
  const handleAddTopic = (col) => {
    const skillName = col.skillName || col.SkillName || col.name || col.title || 'Kỹ năng';
    const exists = plan.part1.focusTopics.some((t) => t.skillName === skillName);
    if (exists) {
      toast.info('Dạng bài này đã có trong danh sách chữa bài.');
      return;
    }

    const rawPlt = col.classAveragePlt ?? col.ClassAveragePlt ?? col.averagePlt ?? col.AveragePlt ?? col.plt;
    const masteryPct = rawPlt != null
      ? (rawPlt <= 1 ? Math.round(rawPlt * 100) : Math.round(rawPlt))
      : 50;
    const errorRatePct = Math.max(0, Math.min(100, 100 - masteryPct));

    const newTopic = {
      id: col.skillId || col.SkillId || `TOPIC-${Date.now()}`,
      skillName,
      errorRatePct
    };

    setPlan({
      ...plan,
      part1: {
        ...plan.part1,
        focusTopics: [...plan.part1.focusTopics, newTopic]
      }
    });
    toast.success(`Đã thêm "${skillName}" vào danh sách chữa bài.`);
  };

  // Xóa dạng bài khỏi danh sách
  const handleRemoveTopic = (topicId) => {
    setPlan({
      ...plan,
      part1: {
        ...plan.part1,
        focusTopics: plan.part1.focusTopics.filter((t) => t.id !== topicId)
      }
    });
  };

  // Giảng viên chủ động đổi bàn cho học sinh trong kế hoạch buổi học
  const handleMoveStudentInPlan = (studentId, fromGroupId, toGroupId) => {
    if (!plan?.part2?.microGroups) return;
    const fromGroup = plan.part2.microGroups.find((g) => g.groupId === fromGroupId);
    const toGroup = plan.part2.microGroups.find((g) => g.groupId === toGroupId);
    if (!fromGroup || !toGroup) return;

    const studentToMove = (fromGroup.students || []).find((s) => s.id === studentId);
    if (!studentToMove) return;

    const updatedGroups = plan.part2.microGroups.map((g) => {
      if (g.groupId === fromGroupId) {
        const nextStudents = (g.students || []).filter((s) => s.id !== studentId);
        return { ...g, students: nextStudents, studentCount: nextStudents.length };
      }
      if (g.groupId === toGroupId) {
        const nextStudents = [...(g.students || []), studentToMove];
        return { ...g, students: nextStudents, studentCount: nextStudents.length };
      }
      return g;
    });

    setPlan({
      ...plan,
      part2: {
        ...plan.part2,
        microGroups: updatedGroups
      }
    });

    toast.success(`Đã chuyển ${studentToMove.name} sang ${toGroup.tableName}!`);
  };

  // Lưu kế hoạch buổi học
  const handleSave = () => {
    setSaving(true);
    try {
      const sessionId = session.sessionId || session.id;
      const saved = saveOfflineSessionPlan(sessionId, plan);
      if (saved) {
        toast.success('Đã lưu nội dung buổi học thành công!');
        if (onSaveSuccess) onSaveSuccess(saved);
        onClose();
      } else {
        toast.error('Có lỗi xảy ra khi lưu.');
      }
    } catch (err) {
      toast.error(err.message || 'Lỗi lưu kế hoạch buổi học');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-[840px] w-full h-[760px] max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Header Tinh Gọn */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4 bg-white">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Chuẩn Bị Buổi Học — Buổi số {session.sessionNo}
            </h2>
            <p className="text-[13px] text-slate-500 font-medium mt-0.5">
              {session.className} • Phòng {session.room || 'P.301'} • Ngày {session.sessionDate}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2 Tabs chuyển đổi rõ nét, dễ nhìn */}
        <div className="px-6 py-3 border-b border-slate-200 bg-slate-50/70 shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 rounded-xl bg-slate-200/70 border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('part1')}
              className={`py-2.5 px-4 rounded-lg font-extrabold text-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
                activeTab === 'part1'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white/80 hover:text-slate-950'
              }`}
            >
              <BookOpen className={`w-4 h-4 shrink-0 ${activeTab === 'part1' ? 'text-white' : 'text-blue-600'}`} />
              <span>1. Chữa bài chung cả lớp</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  activeTab === 'part1'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                {plan.part1.focusTopics.length} dạng
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('part2')}
              className={`py-2.5 px-4 rounded-lg font-extrabold text-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
                activeTab === 'part2'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white/80 hover:text-slate-950'
              }`}
            >
              <Users className={`w-4 h-4 shrink-0 ${activeTab === 'part2' ? 'text-white' : 'text-blue-600'}`} />
              <span>2. Nhóm học tập tại bàn</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                  activeTab === 'part2'
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                {plan.part2.microGroups.length} bàn
              </span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: CHỮA BÀI CHUNG CẢ LỚP */}
          {activeTab === 'part1' && (
            <div className="space-y-6">
              {/* Gợi ý dạng bài học sinh hay làm sai */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Flame className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>Các kỹ năng học sinh làm sai nhiều nhất:</span>
                  </div>
                  <span className="text-xs font-medium text-slate-500">Bấm để thêm vào danh sách chữa bài</span>
                </div>

                {loadingHeatmap ? (
                  <div className="text-sm text-slate-400 italic py-2">Đang tải dữ liệu của lớp...</div>
                ) : heatmapData?.columns && heatmapData.columns.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(() => {
                      const sortedCols = (heatmapData.columns || [])
                        .slice()
                        .sort((a, b) => {
                          const pltA = a.classAveragePlt ?? a.ClassAveragePlt ?? a.averagePlt ?? 0.5;
                          const pltB = b.classAveragePlt ?? b.ClassAveragePlt ?? b.averagePlt ?? 0.5;
                          return pltA - pltB;
                        })
                        .slice(0, 6);

                      return sortedCols.map((col) => {
                        const skillName = col.skillName || col.SkillName || col.name || col.title || 'Kỹ năng';
                        const colId = col.skillId || col.SkillId || col.id || skillName;
                        const rawPlt = col.classAveragePlt ?? col.ClassAveragePlt ?? col.averagePlt ?? col.AveragePlt ?? col.plt;
                        const masteryPct = rawPlt != null
                          ? (rawPlt <= 1 ? Math.round(rawPlt * 100) : Math.round(rawPlt))
                          : 50;
                        const errorRatePct = Math.max(0, Math.min(100, 100 - masteryPct));
                        const isAdded = plan.part1.focusTopics.some((t) => t.skillName === skillName);

                        return (
                          <div
                            key={colId}
                            className="p-3 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-all flex items-center justify-between gap-3 shadow-2xs"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="text-[13px] font-bold text-slate-900 line-clamp-2 leading-snug" title={skillName}>
                                {skillName}
                              </div>
                              <div className="text-xs font-semibold text-rose-600">
                                Làm sai: {errorRatePct}%
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={isAdded}
                              onClick={() => handleAddTopic(col)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all shrink-0 ${
                                isAdded
                                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 cursor-pointer'
                              }`}
                            >
                              {isAdded ? 'Đã chọn' : '+ Thêm'}
                            </button>
                          </div>
                        );
                      });
                    })()}
                  </div>
                ) : null}
              </div>

              {/* Danh sách dạng bài đã chọn */}
              <div className="space-y-3 pt-1">
                <div className="text-sm font-extrabold text-slate-900 flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Dạng bài chữa trên lớp ({plan.part1.focusTopics.length} chuyên đề):</span>
                  </span>
                </div>

                <div className="space-y-2">
                  {plan.part1.focusTopics.map((topic, idx) => (
                    <div
                      key={topic.id}
                      className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 hover:border-slate-300 transition-all"
                    >
                      <div className="text-[13px] font-bold text-slate-900 leading-snug">
                        <span className="text-blue-600 font-black mr-1.5">#{idx + 1}.</span>
                        <span>{topic.skillName}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveTopic(topic.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                        title="Xóa dạng bài này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dặn dò học sinh */}
              <div className="space-y-2 pt-1">
                <label className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Dặn dò học sinh chuẩn bị trước:</span>
                </label>
                <textarea
                  rows={2}
                  value={plan.part1.preClassPreparationNote}
                  onChange={(e) =>
                    setPlan({
                      ...plan,
                      part1: { ...plan.part1, preClassPreparationNote: e.target.value }
                    })
                  }
                  placeholder="Nhập dặn dò học sinh xem lại bài trước buổi học..."
                  className="w-full p-3 rounded-xl border border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 text-[13px] font-medium text-slate-800 leading-relaxed transition-all resize-none"
                />
              </div>
            </div>
          )}

          {/* TAB 2: NHÓM HỌC TẬP TẠI BÀN */}
          {activeTab === 'part2' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {plan.part2.microGroups.map((group) => (
                  <div
                    key={group.groupId}
                    className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 text-[13px] font-black border border-blue-200/70">
                        {group.tableName}
                      </span>
                      <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{group.studentCount} bạn</span>
                      </span>
                    </div>

                    <div className="text-[13px] text-slate-700 leading-snug">
                      <span className="font-semibold text-slate-500">Trọng tâm: </span>
                      <span className="font-bold text-slate-900">{group.focusWeakness}</span>
                    </div>

                    {/* Danh sách học sinh */}
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 divide-y divide-slate-200/70">
                      {group.students.map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between text-xs font-semibold text-slate-800 py-1.5 first:pt-0.5 last:pb-0.5"
                        >
                          <span className="truncate max-w-[165px] sm:max-w-[195px]" title={st.name}>{st.name}</span>
                          <div className="flex items-center gap-2 shrink-0 ml-1">
                            <span className="text-slate-500 font-medium">Đạt: {st.currentScore}</span>
                            {plan.part2.microGroups.length > 1 && (() => {
                              const menuKey = `${group.groupId}-${st.id}`;
                              const isMenuOpen = openMoveMenuKey === menuKey;
                              const otherGroups = plan.part2.microGroups.filter(
                                (other) => other.groupId !== group.groupId
                              );
                              return (
                                <div className="relative" data-move-menu="true">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenMoveMenuKey((prev) => (prev === menuKey ? null : menuKey))
                                    }
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                                      isMenuOpen
                                        ? 'border-blue-400 text-blue-700 ring-2 ring-blue-100'
                                        : 'border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-700'
                                    }`}
                                    title="Chuyển học sinh này sang bàn khác"
                                  >
                                    <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />
                                    <ChevronDown
                                      className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                                        isMenuOpen ? 'rotate-180 text-blue-600' : ''
                                      }`}
                                    />
                                  </button>

                                  {isMenuOpen && (
                                    <div className="absolute right-0 top-full mt-1.5 z-30 min-w-[136px] bg-white rounded-xl border border-slate-200 shadow-lg p-1 space-y-0.5">
                                      {otherGroups.map((other) => (
                                        <button
                                          key={other.groupId}
                                          type="button"
                                          onClick={() => {
                                            setOpenMoveMenuKey(null);
                                            handleMoveStudentInPlan(st.id, group.groupId, other.groupId);
                                          }}
                                          className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap"
                                        >
                                          Sang {other.tableName}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Phiếu bài tập */}
                    <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 text-xs flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span className="font-bold text-slate-800 truncate">
                          {group.worksheet.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-blue-700 font-extrabold shrink-0">
                        {group.worksheet.questionCount} câu
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-700 hover:bg-slate-200 font-bold text-[13px] transition-colors cursor-pointer"
          >
            Hủy
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-[13px] shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu nội dung buổi học'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
