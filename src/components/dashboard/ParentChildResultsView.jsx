import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart3,
  Brain,
  CheckCircle2,
  Lock,
  Target,
  ChevronDown,
  ChevronRight,
  Award,
  Layers,
  History
} from 'lucide-react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip
} from 'recharts';
import practiceService from '../../services/practiceService';
import SubmissionHistoryView from '../diagnostic/SubmissionHistoryView';
import { buildParentRadarChartItems, buildParentRoadmapStages } from '../../utils/parentChildResults';

export default function ParentChildResultsView({
  currentUser,
  activeChild,
  activeChildId,
  childrenList = [],
  onSelectChildId,
  onNavigateTab
}) {
  const [activeSubTab, setActiveSubTab] = useState('radar'); // 'radar' | 'roadmap' | 'history'
  const [studentDash, setStudentDash] = useState(null);
  const [childRoadmap, setChildRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedStageKey, setExpandedStageKey] = useState(null);

  // Tải dữ liệu tiến độ và năng lực của con theo activeChildId
  useEffect(() => {
    if (!activeChildId) {
      setLoading(false);
      return;
    }
    let isMounted = true;
    setLoading(true);
    Promise.all([
      practiceService.getStudentDashboard(activeChildId).catch((err) => {
        console.warn('[ParentChildResultsView] getStudentDashboard error:', err?.message);
        return null;
      }),
      practiceService.getMyRoadmap(activeChildId).catch(() => null)
    ])
      .then(([dash, roadmap]) => {
        if (isMounted) {
          setStudentDash(dash);
          setChildRoadmap(roadmap);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeChildId]);

  // Chuẩn hóa dữ liệu Radar từ StudentDashboard (nhãn ngắn cho đỉnh Radar + tên đầy đủ cho tooltip & chi tiết)
  const radarData = useMemo(() => buildParentRadarChartItems(studentDash), [studentDash]);

  // Lộ trình kỹ năng thật của con từ GetMyRoadmap kèm danh sách kỹ năng con (Read-Only)
  const roadmapStages = useMemo(
    () => buildParentRoadmapStages(childRoadmap, studentDash),
    [childRoadmap, studentDash]
  );

  const avgMasteryPct = useMemo(() => {
    if (radarData.length === 0) return null;
    const sum = radarData.reduce((acc, d) => acc + d.current, 0);
    return Math.round(sum / radarData.length);
  }, [radarData]);

  const { totalCompletedSkills, totalRoadmapSkills } = useMemo(
    () =>
      roadmapStages.reduce(
        (acc, st) => ({
          totalCompletedSkills: acc.totalCompletedSkills + st.completedSkills,
          totalRoadmapSkills: acc.totalRoadmapSkills + st.totalSkills
        }),
        { totalCompletedSkills: 0, totalRoadmapSkills: 0 }
      ),
    [roadmapStages]
  );

  const childName = activeChild?.studentName || activeChild?.fullName || 'Học sinh';

  return (
    <div className="space-y-4 animate-fade">
      {/* Header Điều Hướng Con & Chỉ Số Tóm Tắt Nhanh */}
      <div className="bg-white rounded-2xl px-4 py-3.5 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold text-blue-600 uppercase tracking-wider">
                Góc Nhìn Học Tập Của Con
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500 font-medium">Chỉ xem kết quả</span>
            </div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Tiến Độ &amp; Kết Quả: <span className="text-blue-700">{childName}</span>
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {avgMasteryPct !== null && (
            <span className="px-2.5 py-1 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 text-xs font-bold">
              TB {radarData.length} miền: {avgMasteryPct}%
            </span>
          )}
          {totalRoadmapSkills > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs font-bold">
              Lộ trình: {totalCompletedSkills}/{totalRoadmapSkills} kỹ năng
            </span>
          )}

          {/* Chuyển đổi con khi phụ huynh có nhiều con */}
          {childrenList.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200/80">
              <span className="text-xs font-bold text-slate-500 pl-2">Chọn con:</span>
              {childrenList.map((c) => {
                const isSelected = c.studentId === activeChildId;
                return (
                  <button
                    key={c.studentId}
                    onClick={() => onSelectChildId?.(c.studentId)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200/70'
                    }`}
                  >
                    {c.studentName}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 3 Tabs Điều Hướng Chính */}
      <div className="flex border-b border-slate-200/80 gap-2 sm:gap-4 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveSubTab('radar')}
          className={`flex items-center gap-2 pb-2.5 px-3 text-sm font-extrabold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeSubTab === 'radar'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Brain className="w-4 h-4" />
          <span>Năng Lực 4 Môn Thi (Radar)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('roadmap')}
          className={`flex items-center gap-2 pb-2.5 px-3 text-sm font-extrabold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeSubTab === 'roadmap'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Tiến Độ Lộ Trình Cá Nhân</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('history')}
          className={`flex items-center gap-2 pb-2.5 px-3 text-sm font-extrabold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeSubTab === 'history'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Lịch Sử Thi Thử &amp; Kiểm Tra</span>
        </button>
      </div>

      {/* TAB 1: NĂNG LỰC 4 MÔN THI (RADAR CHART) */}
      {activeSubTab === 'radar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade">
          {/* Cột Trái 7 Phần: Biểu Đồ Radar */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Target className="w-5 h-5 text-indigo-600" />
                  <span>Bản Đồ Năng Lực 4 Lĩnh Vực ĐGNL</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đối chiếu mức độ làm chủ kiến thức hiện tại của con với ngưỡng điểm mục tiêu cần đạt.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-blue-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Hiện tại
                </span>
                <span className="flex items-center gap-1.5 text-amber-500">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Mục tiêu
                </span>
              </div>
            </div>

            <div className="w-full h-[380px] sm:h-[425px] my-auto">
              {radarData.length === 0 ? (
                <div className="h-full rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-xs text-slate-500 font-semibold">
                  {loading ? 'Đang tải bản đồ năng lực thực tế...' : 'Chưa có dữ liệu năng lực 4 miền từ bài khảo sát.'}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart
                    cx="50%"
                    cy="50%"
                    outerRadius="82%"
                    margin={{ top: 18, right: 32, bottom: 18, left: 32 }}
                    data={radarData}
                  >
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis
                      dataKey="shortLabel"
                      tick={{ fill: '#334155', fontSize: 12.5, fontWeight: 700 }}
                    />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <Radar
                      name="Hiện tại"
                      dataKey="current"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      fill="#3b82f6"
                      fillOpacity={0.45}
                    />
                    <Radar
                      name="Mục tiêu"
                      dataKey="target"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fill="#fbbf24"
                      fillOpacity={0.2}
                      strokeDasharray="4 4"
                    />
                    <Tooltip
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                      formatter={(value) => [`${value}% độ làm chủ`, '']}
                      contentStyle={{ borderRadius: '1rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Cột Phải 5 Phần: Nhận Định 4 Lĩnh Vực Kèm Vạch Mục Tiêu */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-3.5 h-full">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <span>Chi Tiết Từng Lĩnh Vực</span>
                </h3>
                <span className="text-[11px] font-semibold text-slate-400">Vạch đen = Mục tiêu</span>
              </div>

              <div className="space-y-3">
                {radarData.map((d) => {
                  const isPriority = d.highlightRole === 'PRIORITY';
                  const isStrongest = d.highlightRole === 'STRONGEST';

                  return (
                    <div
                      key={d.domainCode || d.fullName}
                      className={`p-3.5 rounded-2xl border space-y-2 ${
                        isPriority
                          ? 'bg-amber-50/45 border-amber-200/90'
                          : 'bg-slate-50 border-slate-200/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-slate-800">
                        <span className="truncate">{d.fullName}</span>
                        <span className="shrink-0 text-blue-700">
                          {d.current}% <span className="text-slate-400 font-normal">/ {d.target}%</span>
                        </span>
                      </div>

                      <div className="relative w-full bg-slate-200/80 h-2.5 rounded-full overflow-visible">
                        {!d.isExceeded && d.gap > 0 && (
                          <div
                            className="absolute top-0 h-full bg-amber-200/75 rounded-r-full"
                            style={{ left: `${d.current}%`, width: `${d.gap}%` }}
                            title={`Khoảng hụt: ${d.gap}%`}
                          />
                        )}
                        <div
                          className={`relative h-full rounded-full transition-all duration-500 ${
                            d.isExceeded
                              ? 'bg-emerald-500'
                              : isPriority
                                ? 'bg-amber-500'
                                : 'bg-blue-600'
                          }`}
                          style={{ width: `${d.current}%` }}
                        />
                        <div
                          className="absolute -top-0.5 w-0.5 h-3.5 bg-slate-700/80 rounded-full"
                          style={{ left: `calc(${d.target}% - 1px)` }}
                          title={`Ngưỡng mục tiêu: ${d.target}%`}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium">
                          {d.isExceeded ? 'Đạt và vượt chỉ tiêu' : `Cần tăng thêm ${d.gap}%`}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            d.isExceeded
                              ? 'bg-emerald-100 text-emerald-700'
                              : isPriority
                                ? 'bg-amber-100 text-amber-800'
                                : isStrongest
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'text-amber-600'
                          }`}
                        >
                          {d.isExceeded
                            ? 'Vững vàng'
                            : isPriority
                              ? 'Ưu tiên bù'
                              : isStrongest
                                ? 'Khá nhất'
                                : 'Cần ôn thêm'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TIẾN ĐỘ LỘ TRÌNH CÁ NHÂN (CHẾ ĐỘ CHỈ XEM - READ ONLY) */}
      {activeSubTab === 'roadmap' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5 animate-fade">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                <span>
                  Lộ Trình Học Tập Cá Nhân Hóa ({roadmapStages.length} Miền Năng Lực)
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Bấm vào từng miền năng lực để xem chi tiết các kỹ năng con đang học và mức độ làm chủ.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-extrabold border border-blue-200 shrink-0">
              Quyền phụ huynh: Chỉ theo dõi
            </span>
          </div>

          <div className="space-y-3.5">
            {roadmapStages.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500 font-semibold">
                {loading ? 'Đang tải lộ trình học tập thực tế của con...' : 'Học sinh hiện chưa khởi tạo lộ trình học tập cá nhân hóa.'}
              </div>
            ) : roadmapStages.map((stage) => {
              const isCompleted = stage.status === 'COMPLETED';
              const isInProgress = stage.status === 'IN_PROGRESS';
              const isLocked = stage.status === 'LOCKED';
              const stageKey = stage.domainCode || String(stage.stageNumber);
              const hasSkills = Array.isArray(stage.skills) && stage.skills.length > 0;
              const isExpanded = expandedStageKey === stageKey;

              return (
                <div
                  key={stageKey}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isInProgress
                      ? 'bg-blue-50/40 border-blue-200 ring-2 ring-blue-500/10'
                      : isCompleted
                        ? 'bg-emerald-50/30 border-emerald-200'
                        : 'bg-slate-50/60 border-slate-200 text-slate-500'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => hasSkills && setExpandedStageKey((prev) => (prev === stageKey ? null : stageKey))}
                    className={`w-full text-left p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      hasSkills ? 'cursor-pointer hover:bg-white/40 transition-colors' : 'cursor-default'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-black text-sm ${
                          isCompleted
                            ? 'bg-emerald-500 text-white'
                            : isInProgress
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : isLocked ? <Lock className="w-4 h-4" /> : stage.stageNumber}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                            {stage.title}
                          </h3>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              isCompleted
                                ? 'bg-emerald-100 text-emerald-800'
                                : isInProgress
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {isCompleted ? 'Đã hoàn thành' : isInProgress ? 'Đang thực hiện' : 'Chưa mở khóa'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                          {stage.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                      <div className="text-right">
                        <span className="text-xs font-extrabold text-slate-700">
                          {stage.completedSkills} / {stage.totalSkills} kỹ năng ({stage.progress}%)
                        </span>
                        <div className="w-28 bg-slate-200 h-2 rounded-full mt-1.5 overflow-hidden ml-auto">
                          <div
                            className={`h-full rounded-full ${
                              isCompleted ? 'bg-emerald-500' : 'bg-blue-600'
                            }`}
                            style={{ width: `${stage.progress}%` }}
                          />
                        </div>
                      </div>
                      {hasSkills && (
                        <span className="w-7 h-7 rounded-lg bg-white/80 border border-slate-200 flex items-center justify-center text-slate-500">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </span>
                      )}
                    </div>
                  </button>

                  {hasSkills && isExpanded && (
                    <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-slate-200/70 bg-white/70 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {stage.skills.map((skill) => {
                        const skillDone = skill.status === 'COMPLETED';
                        const skillActive = skill.status === 'IN_PROGRESS' || skill.status === 'UNLOCKED';
                        return (
                          <div
                            key={skill.nodeId}
                            className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800 truncate">{skill.skillName}</p>
                              {skill.subjectName && (
                                <p className="text-[11px] text-slate-400 truncate">{skill.subjectName}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-extrabold text-slate-700">{skill.masteryPct}%</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  skillDone
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : skillActive
                                      ? 'bg-blue-100 text-blue-700'
                                      : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {skillDone ? 'Đã đạt' : skillActive ? 'Đang học' : 'Chưa mở'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: LỊCH SỬ THI THỬ & KIỂM TRA (GIÁM SÁT CHI TIẾT) */}
      {activeSubTab === 'history' && (
        <div className="animate-fade">
          <SubmissionHistoryView
            key={`history_parent_${activeChildId || 'default'}`}
            isParent={true}
            readOnly={true}
            studentId={activeChildId}
            studentName={childName}
            childrenList={childrenList}
            onSelectChildId={onSelectChildId}
          />
        </div>
      )}
    </div>
  );
}
