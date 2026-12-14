import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  GitBranch,
  Lock,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Target
} from 'lucide-react';
import { practiceService } from '../../../services/practiceService';
import { contentService } from '../../../services/contentService';
import paymentService from '../../../services/paymentService';
import { authService } from '../../../services/authService';
import { tokenStorage } from '../../../services/apiClient';
import { setTuitionPaid } from '../../../components/curriculum/curriculumAccess.js';
import PlarNodeStudioPanel from './PlarNodeStudioPanel';
import RoadmapDagSkillTree from './RoadmapDagSkillTree';
import { renderKatexHtml } from '../../../components/common/MathText';

function InlineMathText({ text = '' }) {
  const str = String(text || '');
  if (!str.includes('$') && !str.includes('\\(')) return str;
  return str.split(/(\$[^$]+\$|\\\([^)]+\\\))/g).map((part, i) => {
    if ((part.startsWith('$') && part.endsWith('$') && part.length > 2) || (part.startsWith('\\(') && part.endsWith('\\)'))) {
      const expr = part.startsWith('$') ? part.slice(1, -1) : part.slice(2, -2);
      const html = renderKatexHtml(expr, false);
      if (html) return <span key={i} className="inline-block align-baseline" dangerouslySetInnerHTML={{ __html: html }} />;
    }
    return <span key={i}>{part}</span>;
  });
}

const validateRoadmap = (value, studentId) => {
  if (!value?.roadmapId || value.studentId !== studentId || !Array.isArray(value.stages) || !Array.isArray(value.nodes)) {
    throw new Error('Máy chủ trả về lộ trình không hợp lệ.');
  }
  return value;
};

const getDefaultFutureExamDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 90);
  return d.toISOString().slice(0, 10);
};

const inferGradeFromText = (chapterName = '', lessonName = '', skillName = '') => {
  const text = `${chapterName} ${lessonName} ${skillName}`.toLowerCase();
  if (text.includes('lớp 10') || text.includes('lop 10') || text.includes('khối 10') || text.includes('- 10)')) return 10;
  if (text.includes('lớp 11') || text.includes('lop 11') || text.includes('khối 11') || text.includes('- 11)')) return 11;
  if (text.includes('lớp 12') || text.includes('lop 12') || text.includes('khối 12') || text.includes('- 12)')) return 12;
  return 0;
};

const isBoostedOrRemedialNode = (node) =>
  Boolean(node?.isPrescriptionBoost) ||
  ['PRESCRIPTION', 'REMEDIAL'].includes(String(node?.sourceType || '').toUpperCase());

const resolveAssessmentStatus = (node) => {
  if (String(node?.status || '').toUpperCase() === 'COMPLETED') return 'COMPLETED';
  if (isBoostedOrRemedialNode(node)) return 'WEAK';
  const raw = String(node?.assessmentStatus || '').toUpperCase();
  if (raw === 'WEAK' || raw === 'MASTERED' || raw === 'COMPLETED' || raw === 'UNASSESSED') {
    return raw;
  }
  const plt = Number(node?.masteryPlt || 0);
  if (plt >= 0.85) return 'COMPLETED';
  if (plt >= 0.7) return 'MASTERED';
  if (plt > 0) return 'WEAK';
  return 'UNASSESSED';
};

const classifyNodeZone = (node) => {
  if (node?._fsmStatus === 'COMPLETED') return 'COMPLETED';
  if (isBoostedOrRemedialNode(node) || node?._assessmentStatus === 'WEAK') return 'WEAK';
  if (node?._assessmentStatus === 'MASTERED') return 'MASTERED';
  return 'UNASSESSED';
};

const ZONE_SORT_ORDER = {
  WEAK: 0,
  UNASSESSED: 1,
  MASTERED: 2,
  COMPLETED: 3
};

const extractNumber = (text = '', prefix = 'Chương') => {
  const m = String(text).match(new RegExp(`${prefix}\\s*(\\d+)`, 'i'));
  return m ? Number(m[1]) : 999;
};

const PLAR_BADGE_MAP = {
  PREVIEW: { label: 'Preview', cls: 'bg-indigo-50 text-indigo-700' },
  LEARN: { label: 'Learn', cls: 'bg-blue-50 text-blue-700' },
  APPLY: { label: 'Apply', cls: 'bg-cyan-50 text-cyan-700' },
  REMEDIAL: { label: 'Cứu trợ', cls: 'bg-amber-50 text-amber-700' },
  REFLECT: { label: 'Reflect', cls: 'bg-emerald-50 text-emerald-700' },
  COMPLETED: { label: 'Xong', cls: 'bg-emerald-50 text-emerald-700' }
};

const cleanDisplaySkillName = (name = '') =>
  String(name).replace(/^(Dạng|Pattern)\s*\d+\s*[:.\-•]\s*/i, '').trim() || name;

const getSubjectAccent = (subject = '', domain = '') => {
  const t = `${subject} ${domain}`.toLowerCase();
  if (t.includes('ngữ văn') || t.includes('tiếng việt') || t.includes('tiếng anh') || t.includes('ngôn ngữ')) {
    return { bar: 'bg-amber-500', pill: 'bg-amber-50 text-amber-800 border-amber-200', fill: '#D97706' };
  }
  if (t.includes('vật lý') || t.includes('hóa học') || t.includes('sinh học') || t.includes('tự nhiên')) {
    return { bar: 'bg-teal-500', pill: 'bg-teal-50 text-teal-800 border-teal-200', fill: '#0D9488' };
  }
  if (t.includes('lịch sử') || t.includes('địa lý') || t.includes('kinh tế') || t.includes('pháp luật') || t.includes('xã hội')) {
    return { bar: 'bg-violet-500', pill: 'bg-violet-50 text-violet-800 border-violet-200', fill: '#7C3AED' };
  }
  return { bar: 'bg-blue-600', pill: 'bg-blue-50 text-blue-800 border-blue-200', fill: '#2563EB' };
};

const PLAR_MINI_STEPS = [
  { key: 'PREVIEW', label: 'Preview' },
  { key: 'LEARN', label: 'Learn' },
  { key: 'APPLY', label: 'Apply' },
  { key: 'REFLECT', label: 'Reflect' }
];

const getPlarStepIdx = (fsm, step) => {
  if (fsm === 'COMPLETED') return 4;
  const u = String(step || '').toUpperCase();
  if (u === 'COMPLETED') return 4;
  if (u === 'REFLECT') return 3;
  if (u === 'APPLY' || u === 'REMEDIAL') return 2;
  if (u === 'LEARN') return 1;
  if (u === 'PREVIEW') return 0;
  return fsm === 'IN_PROGRESS' ? 0 : -1;
};

function RoadmapLessonRow({ node, isSelected, onSelect }) {
  const fsm = node._fsmStatus || 'LOCKED';
  const isCompleted = fsm === 'COMPLETED';
  const isInProgress = fsm === 'IN_PROGRESS';
  const isLocked = fsm === 'LOCKED';
  const isUnassessed = node._assessmentStatus === 'UNASSESSED';
  const mastery = Math.round(Number(node.masteryPlt || 0) * 100);
  const plarIdx = getPlarStepIdx(fsm, node.currentPlarStep);

  return (
    <div
      className={`group px-4 py-3.5 transition-all border-t border-slate-100 first:border-t-0 ${
        isLocked
          ? 'bg-slate-100/75'
          : isInProgress
            ? 'bg-blue-50/55 ring-1 ring-inset ring-blue-200/80'
            : isCompleted
              ? 'bg-emerald-50/25 hover:bg-emerald-50/50'
              : 'bg-white hover:bg-slate-50/80'
      } ${isSelected && !isLocked ? 'ring-2 ring-inset ring-amber-300' : ''}`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Status Badge + Step & Title */}
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
              isCompleted
                ? 'bg-emerald-600 text-white shadow-2xs'
                : isInProgress
                  ? 'bg-blue-600 text-white shadow-sm ring-4 ring-blue-100'
                  : 'bg-slate-200 text-slate-500'
            }`}
          >
            {isCompleted ? <CheckCircle2 className="w-4.5 h-4.5" /> : isLocked ? <Lock className="w-4 h-4" /> : <Play className="w-4 h-4 fill-white" />}
          </span>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`text-[10px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-md ${
                isCompleted
                  ? 'bg-emerald-100 text-emerald-800'
                  : isInProgress
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200/90 text-slate-600'
              }`}>
                Chặng #{node.stepOrder}
              </span>
              {isInProgress && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-extrabold">
                  Đã mở · Đang học
                </span>
              )}
              {isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-extrabold">
                  {node.isPruned && !node.currentPlarStep ? '✓ Đã đạt chuẩn (≥85%)' : '✓ Đã hoàn thành P-L-A-R'}
                </span>
              )}
              {!isCompleted && node._assessmentStatus === 'MASTERED' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 text-teal-700 px-2 py-0.5 text-[10px] font-extrabold">
                  ★ Đã nắm vững (qua bài thi)
                </span>
              )}
              {isLocked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 text-slate-600 px-2 py-0.5 text-[10px] font-bold">
                  Đang khóa
                </span>
              )}
              {node._assessmentStatus === 'WEAK' && !isCompleted && (
                <span className="inline-flex items-center rounded-full bg-rose-50 border border-rose-200 text-rose-700 px-2 py-0.5 text-[10px] font-extrabold">
                  Ưu tiên
                </span>
              )}
              {isBoostedOrRemedialNode(node) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 text-amber-800 px-2 py-0.5 text-[10px] font-extrabold">
                  {String(node.sourceType || '').toUpperCase() === 'REMEDIAL'
                    ? 'Chặng bổ sung nền tảng'
                    : 'Toa bù điểm'}
                  {Number(node.reopenedCount || 0) > 0 ? ` · Ôn lại #${node.reopenedCount}` : ''}
                </span>
              )}
            </div>

            <div className={`text-sm font-extrabold leading-snug ${isLocked ? 'text-slate-500' : 'text-slate-900'}`}>
              <InlineMathText text={cleanDisplaySkillName(node.skillName)} />
            </div>

            {node.lessonName && (
              <div className="text-xs text-slate-500 truncate">
                <InlineMathText text={node.lessonName} />
              </div>
            )}
          </div>
        </div>

        {/* Right: Mini PLAR 4-step dots + BKT Bar + Action CTA */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-3.5 shrink-0 pl-12 md:pl-0">
          {/* Mini 4-step Preview · Learn · Apply · Reflect strip */}
          <div className="hidden sm:flex items-center gap-1" title="Tiến độ 4 bước: Preview · Learn · Apply · Reflect">
            {PLAR_MINI_STEPS.map((st, idx) => {
              const done = plarIdx > idx || isCompleted;
              const curr = !isCompleted && plarIdx === idx;
              return (
                <span
                  key={st.key}
                  className={`px-1.5 h-6 rounded-md text-[10px] font-bold flex items-center justify-center border ${
                    done
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                      : curr
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-slate-200 text-slate-400'
                  }`}
                >
                  {st.label}
                </span>
              );
            })}
          </div>

          {/* Mastery Mini Meter */}
          <div className="w-24 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-slate-400">Thành thạo</span>
              <span className={`tabular-nums font-black ${
                isUnassessed ? 'text-slate-400' : mastery >= 85 ? 'text-emerald-700' : mastery >= 70 ? 'text-teal-700' : 'text-rose-600'
              }`}>
                {(isLocked || (isUnassessed && !isCompleted)) ? '—' : `${mastery}%`}
              </span>
            </div>
            <div className="relative h-1.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${isLocked ? 0 : isCompleted ? Math.max(mastery, 85) : mastery}%`,
                  backgroundColor: isCompleted || mastery >= 85 ? '#059669' : mastery >= 70 ? '#0D9488' : mastery > 0 ? '#E11D48' : '#94A3B8'
                }}
              />
              <div className="absolute top-0 bottom-0 w-px bg-slate-700/60" style={{ left: '85%' }} />
            </div>
          </div>

          {/* Action CTA */}
          {isLocked ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200/80 px-3 py-2 text-xs font-bold text-slate-500 min-w-[110px] justify-center cursor-not-allowed">
              <Lock className="w-3.5 h-3.5" />
              <span>Đang khóa</span>
            </span>
          ) : isInProgress ? (
            <button
              type="button"
              onClick={() => onSelect(node.nodeId)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition-colors cursor-pointer min-w-[116px] justify-center"
            >
              <span>Vào học ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(node.nodeId)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-emerald-600 hover:text-white border border-emerald-300 px-3.5 py-2 text-xs font-extrabold text-emerald-700 transition-colors cursor-pointer min-w-[110px] justify-center"
            >
              <span>Xem lại</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ConnectedRoadmapPage({
  viewMode = 'map', // 'map' (Core Flow 2: Lộ trình cá nhân hóa) | 'study' (Core Flow 3: Luyện tập P-L-A-R)
  initialNodeId = null,
  initialQuickStudySkill = null,
  dagFocus = null,
  onOpenPlarNode,
  onOpenQuickStudySkill,
  onBackToRoadmap,
  onNavigateDiagnostic,
  onNavigateTuition,
  onOpenAiTutorWithContext
}) {
  const [roadmap, setRoadmap] = useState(null);
  const [history, setHistory] = useState([]);
  const [submissionId, setSubmissionId] = useState('');
  const [examDate, setExamDate] = useState(getDefaultFutureExamDate);
  const [hours, setHours] = useState('2');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Real Tuition Status from Backend
  const [isPaid, setIsPaid] = useState(false);

  const [workspaceMode, setWorkspaceMode] = useState(viewMode);
  const [mainTab, setMainTab] = useState('DAG'); // 'DAG' (Chính - Sơ đồ DAG) | 'LIST' (Ưu tiên & Danh sách lọc)
  const [zoneFilter, setZoneFilter] = useState('WEAK'); // WEAK | ALL | UNASSESSED | MASTERED | COMPLETED
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('ALL');
  const [selectedGradeFilter, setSelectedGradeFilter] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState(initialNodeId);
  const [quickStudySkill, setQuickStudySkill] = useState(initialQuickStudySkill);
  const [showRegenerateForm, setShowRegenerateForm] = useState(false);
  const [expandedChapters, setExpandedChapters] = useState({});
  const [visibleChapterCount, setVisibleChapterCount] = useState(10);

  useEffect(() => {
    setWorkspaceMode(viewMode);
    if (viewMode === 'map') {
      setQuickStudySkill(null);
    }
  }, [viewMode]);

  useEffect(() => {
    if (initialNodeId) {
      setSelectedNodeId(initialNodeId);
    }
  }, [initialNodeId]);

  useEffect(() => {
    setQuickStudySkill(initialQuickStudySkill || null);
  }, [initialQuickStudySkill]);

  useEffect(() => {
    if (dagFocus?.ts) {
      setWorkspaceMode('map');
      setMainTab('DAG');
    }
  }, [dagFocus?.ts]);

  const creatingRef = useRef(false);
  const user = tokenStorage.getUser();
  const studentId = user?.userId || user?.id || user?.studentId;

  const handleOpenNodeStudio = useCallback((nodeId) => {
    setSelectedNodeId(nodeId);
    if (onOpenPlarNode) {
      onOpenPlarNode(nodeId);
    } else {
      setWorkspaceMode('study');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [onOpenPlarNode]);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      if (!studentId || !tokenStorage.getAccessToken()) {
        throw new Error('Vui lòng đăng nhập bằng tài khoản học sinh.');
      }

      const [roadmapRes, attemptsRes, paymentStatusRes, studentProfileRes] = await Promise.all([
        practiceService.getMyRoadmap(studentId).catch((err) => {
          if (err?.status === 404) return null;
          throw err;
        }),
        practiceService.getDiagnosticHistory(studentId).catch(() => []),
        paymentService.getStudentTuitionStatus(studentId).catch(() => ({ isPaid: false })),
        authService.getStudentProfile().catch(() => null),
      ]);

      let current = roadmapRes ? validateRoadmap(roadmapRes, studentId) : null;
      const profileTargetScore = Number(studentProfileRes?.targetScore ?? 0);
      if (current) {
        const resolvedTarget =
          Number.isFinite(profileTargetScore) && profileTargetScore >= 300 && profileTargetScore <= 1200
            ? profileTargetScore
            : Number(current.targetScore) > 0
              ? Number(current.targetScore)
              : Number(user?.targetScore) > 0
                ? Number(user.targetScore)
                : 0;
        if (resolvedTarget > 0) {
          current = { ...current, targetScore: resolvedTarget };
        }
      }

      const enrichRoadmapNodes = async (targetRoadmap) => {
        if (
          !targetRoadmap?.nodes?.some(
            (n) => !n.skillName || n.skillName === 'Kỹ năng chuyên đề' || !n.chapterName || n.chapterName === 'Chuyên đề tổng hợp'
          )
        ) {
          return targetRoadmap;
        }
        try {
          const curriculumRes = await contentService.getCurriculum();
          const domains = Array.isArray(curriculumRes) ? curriculumRes : (curriculumRes?.domains || curriculumRes?.data || []);
          const skillLookup = new Map();
          domains.forEach((dom) => {
            const domName = dom.title || dom.name || '';
            (dom.chapters || []).forEach((ch) => {
              const chName = ch.name || '';
              const chGrade = inferGradeFromText(chName, '', domName);
              const subjMatch = chName.match(/\(([^–\-()]+)/);
              const inferredSubject = subjMatch ? subjMatch[1].trim() : domName;
              (ch.lessons || []).forEach((les) => {
                (les.patterns || []).forEach((pat) => {
                  const sid = String(pat.patternId || pat.skillId || pat.id || '').toLowerCase();
                  if (!sid) return;
                  skillLookup.set(sid, {
                    skillName: pat.name || '',
                    lessonName: les.name || '',
                    chapterName: chName,
                    subjectName: inferredSubject || domName,
                    domainName: domName,
                    gradeLevel: Number(pat.gradeLevel || chGrade || 0)
                  });
                });
              });
            });
            // Bổ sung cả danh sách dom.skills[] phòng trường hợp skillId không nằm trong chapters[].lessons[].patterns[]
            (dom.skills || []).forEach((sk) => {
              const sid = String(sk.skillId || sk.patternId || sk.id || '').toLowerCase();
              if (!sid || skillLookup.has(sid)) return;
              const chName = sk.chapterName || '';
              const lesName = sk.lessonName || '';
              const skGrade = Number(sk.gradeLevel || inferGradeFromText(chName, lesName, sk.name || domName) || 0);
              const subjMatch = chName.match(/\(([^–\-()]+)/);
              const inferredSubject = sk.subjectName || (subjMatch ? subjMatch[1].trim() : domName);
              skillLookup.set(sid, {
                skillName: sk.name || '',
                lessonName: lesName,
                chapterName: chName || domName || 'Chuyên đề tổng hợp',
                subjectName: inferredSubject || domName,
                domainName: domName,
                gradeLevel: skGrade
              });
            });
          });

          if (skillLookup.size > 0) {
            return {
              ...targetRoadmap,
              nodes: targetRoadmap.nodes.map((n) => {
                const meta = skillLookup.get(String(n.skillId || '').toLowerCase());
                if (!meta) return n;
                const needsSkill = !n.skillName || n.skillName === 'Kỹ năng chuyên đề';
                const needsChapter = !n.chapterName || n.chapterName === 'Chuyên đề tổng hợp';
                const needsSubject = !n.subjectName || n.subjectName === 'Lĩnh vực chung' || n.subjectName === 'Chuyên đề chung';
                return {
                  ...n,
                  skillName: needsSkill && meta.skillName ? meta.skillName : n.skillName,
                  lessonName: (!n.lessonName && meta.lessonName) ? meta.lessonName : n.lessonName,
                  chapterName: needsChapter && meta.chapterName ? meta.chapterName : n.chapterName,
                  subjectName: needsSubject && meta.subjectName ? meta.subjectName : n.subjectName,
                  domainName: (!n.domainName || n.domainName === 'Lĩnh vực chung') && meta.domainName ? meta.domainName : n.domainName,
                  gradeLevel: Number(n.gradeLevel || 0) || meta.gradeLevel
                };
              })
            };
          }
        } catch {
          // non-fatal fallback
        }
        return targetRoadmap;
      };

      // Tự động bù đắp tên dạng bài / chương / môn thật từ Content Curriculum nếu gRPC trả về nhãn mặc định "Kỹ năng chuyên đề"
      current = await enrichRoadmapNodes(current);

      setRoadmap(current);

      const serverPaid = Boolean(
        paymentStatusRes?.isPaid
        || (Array.isArray(paymentStatusRes?.payments) && paymentStatusRes.payments.some((p) => p.status === 'SUCCESS' || p.status === 'PAID'))
      );
      setIsPaid(serverPaid);
      setTuitionPaid(studentId, serverPaid);

      const completed = Array.isArray(attemptsRes)
        ? attemptsRes
            .filter((item) => item.status === 'COMPLETED' && item.studentId === studentId)
            .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
        : [];
      setHistory(completed);
      setSubmissionId(current?.diagnosticSubmissionId || completed[0]?.submissionId || '');

      if (current?.nodes?.length > 0) {
        const sortedNodes = [...current.nodes].sort((a, b) => a.stepOrder - b.stepOrder);
        setSelectedNodeId((prev) => {
          if (prev && sortedNodes.some((n) => n.nodeId === prev)) return prev;
          const firstActive = sortedNodes.find(
            (n) => n.status !== 'COMPLETED' && resolveAssessmentStatus(n) !== 'COMPLETED' && n.status !== 'SKIPPED_PRUNED'
          );
          return firstActive?.nodeId || sortedNodes[0].nodeId;
        });
      }

      if (studentProfileRes) {
        if (studentProfileRes?.examDate) setExamDate(studentProfileRes.examDate.slice(0, 10));
        if (studentProfileRes?.studyHoursDay) setHours(String(studentProfileRes.studyHoursDay));
      }
    } catch (err) {
      setError(err?.data?.detail || err?.message || 'Không thể tải lộ trình học tập.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const onSubmissionOrProfileUpdated = () => {
      load({ silent: true });
    };
    window.addEventListener('veval:submission-updated', onSubmissionOrProfileUpdated);
    return () => window.removeEventListener('veval:submission-updated', onSubmissionOrProfileUpdated);
  }, [load]);

  useEffect(() => {
    const onTuitionUpdated = (event) => {
      if (!event?.detail?.studentId || event.detail.studentId === studentId) {
        setIsPaid(Boolean(event?.detail?.paid));
      }
    };
    window.addEventListener('veval:tuition-paid', onTuitionUpdated);
    return () => window.removeEventListener('veval:tuition-paid', onTuitionUpdated);
  }, [studentId]);

  useEffect(() => {
    setVisibleChapterCount(10);
    setExpandedChapters({});
  }, [zoneFilter, selectedSubjectFilter, selectedGradeFilter, searchQuery]);

  const runGenerateRoadmap = async (targetSubmissionId) => {
    if (creatingRef.current) return;
    creatingRef.current = true;
    setCreating(true);
    setError('');
    try {
      const subId = targetSubmissionId || submissionId || history[0]?.submissionId;
      if (!subId || !history.some((item) => item.submissionId === subId)) {
        throw new Error('Chọn bài kiểm tra đầu vào đã nộp thành công.');
      }
      const resolvedDate = examDate && new Date(`${examDate}T23:59:59`) > new Date()
        ? examDate
        : getDefaultFutureExamDate();
      const resolvedHours = Number(hours) > 0 && Number(hours) <= 24 ? Number(hours) : 2;

      const result = await practiceService.generateRoadmap({
        studentId,
        diagnosticSubmissionId: subId,
        examDate: `${resolvedDate}T00:00:00`,
        studyHoursPerDay: resolvedHours
      });
      const validated = validateRoadmap(result, studentId);
      setRoadmap(validated);
      setShowRegenerateForm(false);
      const firstWeak = validated.nodes.find((n) => resolveAssessmentStatus(n) === 'WEAK');
      const firstActive = firstWeak || validated.nodes.find((n) => n.status === 'IN_PROGRESS') || validated.nodes[0];
      if (firstActive) {
        handleOpenNodeStudio(firstActive.nodeId);
      }
    } catch (err) {
      setError(err?.data?.detail || err?.message || 'Không thể khởi tạo lộ trình. Vui lòng thử lại.');
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  const generate = async (event) => {
    event.preventDefault();
    if (!examDate || new Date(`${examDate}T23:59:59`) <= new Date() || !(Number(hours) > 0 && Number(hours) <= 24)) {
      setError('Ngày thi phải ở tương lai và thời gian học từ trên 0 đến 24 giờ/ngày.');
      return;
    }
    await runGenerateRoadmap(submissionId);
  };

  const allNodes = useMemo(() => {
    const sorted = (roadmap?.nodes || [])
      .map((n) => ({
        ...n,
        _assessmentStatus: resolveAssessmentStatus(n),
        _gradeLevel: Number(n.gradeLevel || 0) || inferGradeFromText(n.chapterName, n.lessonName, n.skillName),
        _chapterNum: extractNumber(n.chapterName, 'Chương'),
        _lessonNum: extractNumber(n.lessonName, 'Bài')
      }))
      .sort((a, b) => a.stepOrder - b.stepOrder);

    // Áp dụng chặt cơ chế mở khóa tuần tự theo đúng thứ tự Chặng #1 -> #2 -> #3... (FSM):
    // - COMPLETED: đã hoàn thành (được mở để Xem lại)
    // - IN_PROGRESS: chặng đang học dở P-L-A-R (LEARN/APPLY/REFLECT/REMEDIAL) hoặc chặng chưa hoàn thành ĐẦU TIÊN theo stepOrder
    // - LOCKED: toàn bộ các chặng sau đều bị khóa cho tới khi hoàn thành đủ 4 bước P-L-A-R chặng hiện tại
    // Non-blocking approval: Học sinh luôn có thể học ngay chặng đầu tiên trừ khi lộ trình đã bị lưu trữ (ARCHIVED)
    const isRoadmapApproved = String(roadmap?.status || 'ACTIVE').toUpperCase() !== 'ARCHIVED';
    const ACTIVE_PLAR_STEPS = new Set(['LEARN', 'APPLY', 'REFLECT', 'REMEDIAL']);
    const firstActiveNode = isRoadmapApproved
      ? sorted.find(
          (n) =>
            !n.isPruned &&
            n.status !== 'COMPLETED' &&
            n._assessmentStatus !== 'COMPLETED' &&
            n._assessmentStatus !== 'MASTERED' &&
            n.status !== 'SKIPPED_PRUNED'
        )
      : null;

    return sorted
      .filter((n) => {
        const st = String(n.status || '').toUpperCase();
        // Chỉ ẩn những node bị Giảng viên cắt bỏ (SKIPPED_PRUNED hoặc isPruned nhưng chưa COMPLETED);
        // LUÔN GIỮ toàn bộ các bài học sinh đã hoàn thành / đạt chuẩn >= 85% (COMPLETED) để hiển thị trong DAG & bộ lọc Đã hoàn thành!
        if (st === 'SKIPPED_PRUNED') return false;
        if (n.isPruned && st !== 'COMPLETED' && n._assessmentStatus !== 'COMPLETED') return false;
        return true;
      })
      .map((n) => {
        if (!isRoadmapApproved) {
          return { ...n, _fsmStatus: 'LOCKED' };
        }
        const isDone = String(n.status || '').toUpperCase() === 'COMPLETED' || n._assessmentStatus === 'COMPLETED';
        const isMasteredOnly = !isDone && n._assessmentStatus === 'MASTERED';
        const hasOngoingPlar = !isDone && ACTIVE_PLAR_STEPS.has(String(n.currentPlarStep || '').toUpperCase());
        const isExplicitOpen =
          !isDone &&
          (String(n.status || '').toUpperCase() === 'IN_PROGRESS' ||
            String(n.status || '').toUpperCase() === 'UNLOCKED' ||
            isBoostedOrRemedialNode(n));
        const isCurrent = (firstActiveNode && n.nodeId === firstActiveNode.nodeId) || hasOngoingPlar || isExplicitOpen || isMasteredOnly;
        return {
          ...n,
          _fsmStatus: isDone ? 'COMPLETED' : isCurrent ? 'IN_PROGRESS' : 'LOCKED'
        };
      });
  }, [roadmap]);

  const activeFsmNode = useMemo(
    () => allNodes.find((n) => n._fsmStatus === 'IN_PROGRESS') || allNodes.find((n) => n._fsmStatus === 'COMPLETED') || allNodes[0] || null,
    [allNodes]
  );

  // Thống kê tổng quát toàn lộ trình (cho thanh tiến độ chung & huy hiệu tab Ưu tiên)
  const globalZoneCounts = useMemo(() => {
    let weak = 0;
    let mastered = 0;
    let unassessed = 0;
    let completed = 0;
    allNodes.forEach((n) => {
      const z = classifyNodeZone(n);
      if (z === 'COMPLETED') completed++;
      else if (z === 'WEAK') weak++;
      else if (z === 'MASTERED') mastered++;
      else unassessed++;
    });
    return { all: allNodes.length, completed, weak, mastered, ok: completed + mastered, unassessed };
  }, [allNodes]);

  // Thống kê khớp chính xác 100% với bộ lọc Môn + Khối lớp + Từ khóa hiện tại để số trên từng mục dropdown không bao giờ lệch với danh sách bên dưới
  const zoneCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let all = 0;
    let weak = 0;
    let mastered = 0;
    let unassessed = 0;
    let completed = 0;
    allNodes.forEach((n) => {
      if (selectedSubjectFilter !== 'ALL') {
        const subj = n.subjectName || n.domainName || 'Chuyên đề chung';
        if (subj !== selectedSubjectFilter) return;
      }
      if (selectedGradeFilter > 0 && n._gradeLevel !== selectedGradeFilter) return;
      if (q) {
        const hay = `${n.skillName || ''} ${n.chapterName || ''} ${n.lessonName || ''} ${n.subjectName || ''}`.toLowerCase();
        if (!hay.includes(q)) return;
      }
      all++;
      const z = classifyNodeZone(n);
      if (z === 'COMPLETED') completed++;
      else if (z === 'WEAK') weak++;
      else if (z === 'MASTERED') mastered++;
      else unassessed++;
    });
    return { all, completed, weak, mastered, ok: completed + mastered, unassessed };
  }, [allNodes, selectedSubjectFilter, selectedGradeFilter, searchQuery]);

  const matchesActiveZone = useCallback((n) => {
    if (zoneFilter === 'ALL') return true;
    return classifyNodeZone(n) === zoneFilter;
  }, [zoneFilter]);

  const availableSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map();
    allNodes.forEach((n) => {
      if (!matchesActiveZone(n)) return;
      if (selectedGradeFilter > 0 && n._gradeLevel !== selectedGradeFilter) return;
      if (q) {
        const hay = `${n.skillName || ''} ${n.chapterName || ''} ${n.lessonName || ''} ${n.subjectName || ''}`.toLowerCase();
        if (!hay.includes(q)) return;
      }
      const key = n.subjectName || n.domainName || 'Chuyên đề chung';
      map.set(key, (map.get(key) || 0) + 1);
    });
    if (selectedSubjectFilter !== 'ALL' && !map.has(selectedSubjectFilter)) {
      map.set(selectedSubjectFilter, 0);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
      .map(([name, count]) => ({ name, count }));
  }, [allNodes, matchesActiveZone, selectedGradeFilter, searchQuery, selectedSubjectFilter]);

  const availableGrades = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const counts = new Map();
    allNodes.forEach((n) => {
      if (!(n._gradeLevel >= 10 && n._gradeLevel <= 12)) return;
      if (mainTab !== 'DAG' && !matchesActiveZone(n)) return;
      if (mainTab !== 'DAG' && selectedSubjectFilter !== 'ALL') {
        const subj = n.subjectName || n.domainName || 'Chuyên đề chung';
        if (subj !== selectedSubjectFilter) return;
      }
      if (q) {
        const hay = `${n.skillName || ''} ${n.chapterName || ''} ${n.lessonName || ''} ${n.subjectName || ''}`.toLowerCase();
        if (!hay.includes(q)) return;
      }
      counts.set(n._gradeLevel, (counts.get(n._gradeLevel) || 0) + 1);
    });
    if (selectedGradeFilter >= 10 && selectedGradeFilter <= 12 && !counts.has(selectedGradeFilter)) {
      counts.set(selectedGradeFilter, 0);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([grade, count]) => ({ grade, count }));
  }, [allNodes, mainTab, matchesActiveZone, selectedSubjectFilter, searchQuery, selectedGradeFilter]);

  const filteredNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allNodes
      .filter((n) => {
        if (!matchesActiveZone(n)) return false;

        if (selectedSubjectFilter !== 'ALL') {
          const subj = n.subjectName || n.domainName || 'Chuyên đề chung';
          if (subj !== selectedSubjectFilter) return false;
        }

        if (selectedGradeFilter > 0 && n._gradeLevel !== selectedGradeFilter) return false;

        if (q) {
          const hay = `${n.skillName || ''} ${n.chapterName || ''} ${n.lessonName || ''} ${n.subjectName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const ap = isBoostedOrRemedialNode(a) ? 1 : 0;
        const bp = isBoostedOrRemedialNode(b) ? 1 : 0;
        if (ap !== bp) return bp - ap;
        return Number(a.stepOrder || 0) - Number(b.stepOrder || 0);
      });
  }, [allNodes, matchesActiveZone, selectedSubjectFilter, selectedGradeFilter, searchQuery]);

  // Group filtered nodes cleanly by Subject + Grade + Chapter to avoid dumping 337 flat cards
  const chapterGroups = useMemo(() => {
    const map = new Map();
    filteredNodes.forEach((n) => {
      const subject = n.subjectName || n.domainName || 'Chuyên đề chung';
      const chapter = n.chapterName || 'Chuyên đề tổng hợp';
      const grade = n._gradeLevel || 0;
      const key = `${subject}__${grade}__${chapter}`;
      if (!map.has(key)) {
        map.set(key, { key, subject, grade, chapter, nodes: [] });
      }
      map.get(key).nodes.push(n);
    });
    return Array.from(map.values());
  }, [filteredNodes]);

  const selectedNode = useMemo(
    () => allNodes.find((n) => n.nodeId === selectedNodeId) || allNodes[0] || null,
    [allNodes, selectedNodeId]
  );

  const toggleChapter = (key, defaultOpen) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [key]: prev[key] !== undefined ? !prev[key] : !defaultOpen
    }));
  };

  return (
    <div className="space-y-2.5 text-slate-900">
      {/* Keep compact top bar ONLY for Study / Curriculum modes; Map mode merges everything into ONE ultra-slim bar above the DAG */}
      {workspaceMode !== 'map' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => (onBackToRoadmap ? onBackToRoadmap() : setWorkspaceMode('map'))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-700 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              <span>← Lộ trình cá nhân hóa</span>
            </button>
            <span className="text-xs sm:text-sm font-black text-slate-900">
              {selectedNode ? `Luyện tập • Chặng #${selectedNode.stepOrder}` : 'Luyện tập theo lộ trình'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {roadmap && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-600">
                <span>Tiến độ: <strong className="text-emerald-600">{Math.round((globalZoneCounts.ok / Math.max(1, allNodes.length)) * 100)}%</strong> ({globalZoneCounts.ok}/{allNodes.length})</span>
                {Number(roadmap.targetScore) > 0 && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>Mục tiêu: <strong className="text-indigo-700">{roadmap.targetScore}</strong></span>
                  </>
                )}
              </span>
            )}
            <button
              type="button"
              onClick={load}
              disabled={loading}
              title="Làm mới dữ liệu"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 p-1.5 text-slate-600 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* APPROVAL WORKFLOW TRACKER BANNER (Học sinh không tự tạo lộ trình: Hệ thống tạo nháp -> Giảng viên duyệt -> Giám đốc phê duyệt) */}
      {!loading && workspaceMode !== 'curriculum' && roadmap && String(roadmap.status || '').toUpperCase() !== 'ACTIVE' && (
        <section className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50/90 via-white to-blue-50/50 p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-200 px-3 py-0.5 text-[11px] font-black uppercase text-amber-800">
                <Sparkles className="w-3 h-3" />
                {roadmap.status === 'PENDING_DIRECTOR_APPROVAL'
                  ? 'Bước 3/3 • Đang chờ Ban Giám đốc phê duyệt cuối cùng'
                  : 'Bước 2/3 • Bản nháp đang chờ Giảng viên rà soát & tinh chỉnh'}
              </span>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                Lộ trình cá nhân hóa của bạn đang trong quy trình kiểm duyệt học thuật
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Sau bài kiểm tra đầu vào 30 câu, hệ thống đã tự động sinh bản nháp lộ trình dựa trên năng lực của bạn. Giảng viên sẽ rà soát, thêm/bớt chặng phù hợp và trình Ban Giám đốc phê duyệt trước khi mở khóa lộ trình học.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <div className="text-xs font-black text-emerald-900">1. Thi đầu vào 30 câu</div>
                <div className="text-[11px] text-emerald-700">Đã sinh bản nháp tự động</div>
              </div>
            </div>
            <div className={`rounded-2xl border px-4 py-3 flex items-center gap-3 ${
              roadmap.status === 'PENDING_DIRECTOR_APPROVAL'
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-amber-300 bg-amber-50 ring-1 ring-amber-200'
            }`}>
              {roadmap.status === 'PENDING_DIRECTOR_APPROVAL' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <RefreshCw className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <div>
                <div className="text-xs font-black text-slate-900">2. Giảng viên tinh chỉnh</div>
                <div className="text-[11px] text-slate-600">
                  {roadmap.status === 'PENDING_DIRECTOR_APPROVAL' ? 'Đã duyệt & gửi lên Giám đốc' : 'Đang rà soát & điều chỉnh chặng'}
                </div>
              </div>
            </div>
            <div className={`rounded-2xl border px-4 py-3 flex items-center gap-3 ${
              roadmap.status === 'PENDING_DIRECTOR_APPROVAL'
                ? 'border-blue-300 bg-blue-50 ring-1 ring-blue-200'
                : 'border-slate-200 bg-slate-50/80 opacity-75'
            }`}>
              <Lock className={`w-4 h-4 shrink-0 ${roadmap.status === 'PENDING_DIRECTOR_APPROVAL' ? 'text-blue-600' : 'text-slate-400'}`} />
              <div>
                <div className="text-xs font-black text-slate-900">3. Giám đốc phê duyệt</div>
                <div className="text-[11px] text-slate-600">
                  {roadmap.status === 'PENDING_DIRECTOR_APPROVAL' ? 'Đang chờ duyệt kích hoạt ACTIVE' : 'Chờ bước 2 hoàn tất'}
                </div>
              </div>
            </div>
          </div>

          {roadmap.prunedReason && (
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700">
              <strong className="text-slate-900">Ghi chú chuyên môn: </strong>
              {roadmap.prunedReason}
            </div>
          )}
        </section>
      )}

      {/* COMPLETED DIAGNOSTIC BUT DRAFT NOT YET GENERATED */}
      {!loading && workspaceMode !== 'curriculum' && !roadmap && history.length > 0 && (
        <section className="rounded-3xl border border-blue-200 bg-blue-50/50 p-6 sm:p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            Bài thi đầu vào 30 câu của bạn đã được ghi nhận
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
            Hệ thống sẽ khởi tạo bản nháp lộ trình cá nhân hóa gửi Giảng viên rà soát và Ban Giám đốc phê duyệt. Học sinh không cần tự tạo lộ trình — bạn chỉ cần bấm làm mới sau ít phút hoặc liên hệ Giảng viên phụ trách.
          </p>
        </section>
      )}

      {/* TAB 3: CURRICULUM EXPLORER (SGK 9 MÔN) */}
      {workspaceMode === 'curriculum' && curriculum}

      {/* EMPTY STATE: NO DIAGNOSTIC YET */}
      {workspaceMode !== 'curriculum' && !loading && !roadmap && history.length === 0 && (
        <section className="student-sticky-note p-8 text-center space-y-4">
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-handwriting-bold text-xl font-bold text-[#3A352F]">Làm bài đánh giá đầu vào để mở lộ trình</h2>
            <p className="text-sm text-[#5C5449]">
              Hệ thống sẽ đo năng lực nhanh trên các môn ĐGNL và mở ngay bài học ưu tiên cho bạn.
            </p>
          </div>
          {onNavigateDiagnostic && (
            <button
              type="button"
              onClick={onNavigateDiagnostic}
              className="student-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-extrabold cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Bắt đầu đánh giá đầu vào</span>
            </button>
          )}
        </section>
      )}

      {/* LOADING STATE */}
      {workspaceMode !== 'curriculum' && loading && (
        <div role="status" className="student-paper py-14 text-center space-y-2 text-[#6E665B]">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#4F7562]" />
          <p className="text-sm font-bold">Đang tải không gian học tập…</p>
        </div>
      )}

      {/* CORE FLOW 3: FULL-WIDTH DEDICATED P-L-A-R PRACTICE STUDIO */}
      {workspaceMode === 'study' && !loading && roadmap && quickStudySkill && (() => {
        const matchedQuickNode =
          allNodes.find(
            (n) =>
              n.status !== 'SKIPPED_PRUNED' &&
              ((quickStudySkill.roadmapNodeId && String(n.nodeId) === String(quickStudySkill.roadmapNodeId)) ||
                (quickStudySkill.skillId && String(n.skillId).toLowerCase() === String(quickStudySkill.skillId).toLowerCase()))
          ) || null;
        const resolvedNode = matchedQuickNode || {
          nodeId: null,
          skillId: quickStudySkill.skillId,
          skillName: quickStudySkill.name,
          subjectName: quickStudySkill.subjectName,
          chapterName: quickStudySkill.chapterName,
          lessonName: quickStudySkill.lessonName,
          gradeLevel: quickStudySkill.gradeLevel || 0,
          masteryPlt: Number(quickStudySkill.masteryPlt || 0),
          status: quickStudySkill.status || 'IN_PROGRESS',
          stepOrder: quickStudySkill.stepOrder || 0
        };
        const matchedIdx = matchedQuickNode ? allNodes.findIndex((n) => n.nodeId === matchedQuickNode.nodeId) : -1;
        const resolvedNextNode =
          matchedIdx >= 0
            ? allNodes.slice(matchedIdx + 1).find((n) => n.status !== 'SKIPPED_PRUNED') || null
            : null;
        return (
          <PlarNodeStudioPanel
            node={resolvedNode}
            nextNode={resolvedNextNode}
            studentId={studentId}
            isPaid={isPaid}
            onBackToMap={() => {
              setQuickStudySkill(null);
              if (onBackToRoadmap) onBackToRoadmap();
              else setWorkspaceMode('map');
            }}
            onNavigateTuition={onNavigateTuition}
            onOpenAiTutorWithContext={onOpenAiTutorWithContext}
            onNodeCompleted={() => load({ silent: true })}
            onNodeEvaluated={() => load({ silent: true })}
            onSelectNextNode={(nextId) => {
              setQuickStudySkill(null);
              setSelectedNodeId(nextId);
              load({ silent: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSupplementarySkill={(sk) => {
              setQuickStudySkill(sk);
              load({ silent: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        );
      })()}

      {workspaceMode === 'study' && !loading && roadmap && !quickStudySkill && (selectedNode || activeFsmNode) && (() => {
        const currentStudyNode = selectedNode || activeFsmNode;
        const currentIdx = allNodes.findIndex((n) => n.nodeId === currentStudyNode.nodeId);
        const nextSequentialNode =
          (currentIdx >= 0
            ? allNodes.slice(currentIdx + 1).find((n) => n.status !== 'SKIPPED_PRUNED')
            : null)
          || allNodes.find((n) => n.nodeId !== currentStudyNode.nodeId && n._fsmStatus === 'IN_PROGRESS')
          || null;
        return (
          <PlarNodeStudioPanel
            node={currentStudyNode}
            nextNode={nextSequentialNode}
            studentId={studentId}
            isPaid={isPaid}
            onBackToMap={() => (onBackToRoadmap ? onBackToRoadmap() : setWorkspaceMode('map'))}
            onNavigateTuition={onNavigateTuition}
            onOpenAiTutorWithContext={onOpenAiTutorWithContext}
            onNodeCompleted={() => load({ silent: true })}
            onNodeEvaluated={() => load({ silent: true })}
            onSelectNextNode={(nextId) => {
              setSelectedNodeId(nextId);
              load({ silent: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSupplementarySkill={(sk) => {
              if (sk?.roadmapNodeId) {
                setSelectedNodeId(sk.roadmapNodeId);
              } else {
                setQuickStudySkill(sk);
              }
              load({ silent: true });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        );
      })()}

      {workspaceMode === 'map' && !loading && roadmap && quickStudySkill && (() => {
        const matchedQuickNode =
          allNodes.find(
            (n) =>
              n.status !== 'SKIPPED_PRUNED' &&
              ((quickStudySkill.roadmapNodeId && String(n.nodeId) === String(quickStudySkill.roadmapNodeId)) ||
                (quickStudySkill.skillId && String(n.skillId).toLowerCase() === String(quickStudySkill.skillId).toLowerCase()))
          ) || null;
        const resolvedNode = matchedQuickNode || {
          nodeId: null,
          skillId: quickStudySkill.skillId,
          skillName: quickStudySkill.name,
          subjectName: quickStudySkill.subjectName,
          chapterName: quickStudySkill.chapterName,
          lessonName: quickStudySkill.lessonName,
          gradeLevel: quickStudySkill.gradeLevel || 0,
          masteryPlt: Number(quickStudySkill.masteryPlt || 0),
          status: quickStudySkill.status || 'IN_PROGRESS',
          stepOrder: quickStudySkill.stepOrder || 0
        };
        return (
          <PlarNodeStudioPanel
            node={resolvedNode}
            nextNode={null}
            studentId={studentId}
            isPaid={isPaid}
            onBackToMap={() => setQuickStudySkill(null)}
            onNavigateTuition={onNavigateTuition}
            onOpenAiTutorWithContext={onOpenAiTutorWithContext}
            onNodeCompleted={() => load({ silent: true })}
            onNodeEvaluated={() => load({ silent: true })}
            onSelectNextNode={(nextId) => {
              setQuickStudySkill(null);
              handleOpenNodeStudio(nextId);
              load({ silent: true });
            }}
            onOpenSupplementarySkill={(sk) => {
              if (sk?.roadmapNodeId) {
                setQuickStudySkill(null);
                handleOpenNodeStudio(sk.roadmapNodeId);
              } else {
                setQuickStudySkill(sk);
              }
              load({ silent: true });
            }}
          />
        );
      })()}

      {workspaceMode === 'map' && !loading && roadmap && !quickStudySkill && (
        <div className="student-paper p-3.5 sm:p-4 space-y-3">
          {/* ONE Ultra-Slim Unified Top Bar (Tabs + Quick Study CTA + Progress + Filters) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b-2 border-dashed border-[#E0D8C8]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#FAF6E8] p-1 border-[1.5px] border-[#8A8174]">
                <button
                  type="button"
                  onClick={() => setMainTab('DAG')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-all whitespace-nowrap ${
                    mainTab === 'DAG'
                      ? 'bg-[#4F7562] text-[#FAF6EA] border-[1.5px] border-[#8A8174] shadow-[2px_2px_0_rgba(138,129,116,0.2)]'
                      : 'border-2 border-transparent text-[#4F483F] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <GitBranch className="w-3.5 h-3.5 shrink-0" />
                  <span>Sơ đồ lộ trình</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMainTab('LIST')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-all whitespace-nowrap ${
                    mainTab === 'LIST'
                      ? 'bg-[#FBF1B8] text-[#3A352F] border-[1.5px] border-[#8A8174] shadow-[2px_2px_0_rgba(138,129,116,0.2)]'
                      : 'border-2 border-transparent text-[#4F483F] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <span>Ưu tiên</span>
                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${mainTab === 'LIST' ? 'bg-[#5A534A] text-[#FBF1B8]' : 'bg-[#FFFFFF] border border-[#C0B6A4] text-[#3A352F]'}`}>
                    {globalZoneCounts.weak}
                  </span>
                </button>
              </div>

              {mainTab === 'LIST' && (
                <select
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                  aria-label="Lọc trạng thái lộ trình"
                  className="h-9 rounded-xl border-[1.5px] border-[#8A8174] bg-[#FFFFFF] px-2.5 text-xs font-bold text-[#3A352F] focus:outline-none cursor-pointer"
                >
                  <option value="WEAK">Ưu tiên &amp; Bù điểm ({zoneCounts.weak})</option>
                  <option value="ALL">Toàn bộ ({zoneCounts.all})</option>
                  <option value="MASTERED">Đã nắm vững — qua bài thi ({zoneCounts.mastered})</option>
                  <option value="COMPLETED">Đã hoàn thành ({zoneCounts.completed})</option>
                  <option value="UNASSESSED">Chưa đánh giá ({zoneCounts.unassessed})</option>
                </select>
              )}

              {activeFsmNode && String(roadmap?.status || 'ACTIVE').toUpperCase() !== 'ARCHIVED' && (
                <button
                  type="button"
                  onClick={() => handleOpenNodeStudio(activeFsmNode.nodeId)}
                  className="student-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Học tiếp #{activeFsmNode.stepOrder}</span>
                </button>
              )}
            </div>

            {/* Right Compact Controls: Progress Pill + Grade + Search + Refresh */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
              <span
                title={roadmap.teacherKickoffNote ? `Định hướng GV: ${roadmap.teacherKickoffNote}` : 'Tiến độ lộ trình cá nhân'}
                className="hidden lg:inline-flex items-center gap-1.5 rounded-xl bg-[#FAF6E8] border-[1.5px] border-[#8A8174] px-2.5 h-9 text-[11px] font-bold text-[#4F483F] tabular-nums"
              >
                {roadmap.isTeacherApproved && <CheckCircle2 className="w-3.5 h-3.5 text-[#4F7562] shrink-0" />}
                <span><strong className="font-bold text-[#357A5A] tabular-nums">{Math.round((globalZoneCounts.ok / Math.max(1, allNodes.length)) * 100)}%</strong> ({globalZoneCounts.ok}/{allNodes.length})</span>
                {Number(roadmap.targetScore) > 0 && (
                  <>
                    <span className="text-[#8C8272]">·</span>
                    <span>Đích <strong className="font-bold text-[#3A352F] tabular-nums">{roadmap.targetScore}</strong></span>
                  </>
                )}
              </span>

              {mainTab !== 'DAG' && (
                <select
                  value={selectedSubjectFilter}
                  onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                  aria-label="Lọc theo môn học"
                  className="h-9 rounded-xl border-[1.5px] border-[#8A8174] bg-[#FFFFFF] px-2.5 text-xs font-bold text-[#3A352F] focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Tất cả môn</option>
                  {availableSubjects.map((s) => (
                    <option key={s.name} value={s.name}>{s.name} ({s.count})</option>
                  ))}
                </select>
              )}

              {availableGrades.length > 0 && (
                <select
                  value={selectedGradeFilter}
                  onChange={(e) => setSelectedGradeFilter(Number(e.target.value))}
                  aria-label="Lọc theo khối lớp"
                  className="h-9 rounded-xl border-[1.5px] border-[#8A8174] bg-[#FFFFFF] px-2.5 text-xs font-bold text-[#3A352F] focus:outline-none cursor-pointer"
                >
                  <option value={0}>Lớp 10–12</option>
                  {availableGrades.map((g) => (
                    <option key={g.grade} value={g.grade}>
                      Lớp {g.grade}{mainTab !== 'DAG' ? ` (${g.count})` : ''}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative w-40 sm:w-44">
                <Search className="w-3.5 h-3.5 text-[#6E665B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm nhanh..."
                  className="h-9 w-full rounded-xl border-[1.5px] border-[#8A8174] bg-[#FFFFFF] pl-8 pr-6 text-xs font-medium text-[#3A352F] placeholder:text-[#7A7060] focus:bg-[#FFFDF5] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa từ khóa tìm kiếm"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6E665B] hover:text-[#3A352F] text-xs font-bold cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>

              {!isPaid && onNavigateTuition && (
                <button
                  type="button"
                  onClick={onNavigateTuition}
                  className="student-btn-yellow inline-flex items-center gap-1 px-2.5 h-9 text-xs font-extrabold cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Mở Khóa</span>
                </button>
              )}

              <button
                type="button"
                onClick={load}
                disabled={loading}
                title="Làm mới dữ liệu"
                className="student-btn-paper inline-flex items-center justify-center w-9 h-9 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#4F7562] ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Visual DAG Skill Tree Tab OR Compact Chapter Accordions */}
          {mainTab === 'DAG' ? (
            <RoadmapDagSkillTree
              nodes={allNodes}
              studentId={roadmap?.studentId}
              selectedNodeId={selectedNode?.nodeId}
              dagFocus={dagFocus}
              onSelectNode={handleOpenNodeStudio}
              onStudySkill={(sk) => {
                const matchedNode = allNodes.find(
                  (n) =>
                    n.status !== 'SKIPPED_PRUNED' &&
                    ((sk?.roadmapNodeId && String(n.nodeId) === String(sk.roadmapNodeId)) ||
                      (sk?.skillId && String(n.skillId).toLowerCase() === String(sk.skillId).toLowerCase()))
                );
                if (matchedNode?.nodeId) {
                  handleOpenNodeStudio(matchedNode.nodeId);
                  return;
                }
                if (onOpenQuickStudySkill) {
                  onOpenQuickStudySkill(sk);
                } else {
                  setQuickStudySkill(sk);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              searchQuery={searchQuery}
              selectedGradeFilter={selectedGradeFilter}
            />
          ) : chapterGroups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-10 px-4 text-center text-sm text-slate-500 space-y-2.5">
              <div>
                {zoneFilter === 'WEAK' && globalZoneCounts.weak === 0 && globalZoneCounts.all > 0 && !searchQuery && selectedSubjectFilter === 'ALL' && selectedGradeFilter === 0
                  ? 'Hiện không còn chuyên đề ưu tiên cần khắc phục.'
                  : 'Không có bài học nào khớp với tổ hợp bộ lọc hiện tại.'}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {(selectedSubjectFilter !== 'ALL' || selectedGradeFilter > 0 || searchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubjectFilter('ALL');
                      setSelectedGradeFilter(0);
                      setSearchQuery('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#9ECDB2] bg-white px-3.5 py-1.5 text-xs font-bold text-[#225C41] hover:bg-[#ECF6F0] cursor-pointer transition-colors"
                  >
                    Xóa lọc môn / khối lớp / từ khóa
                  </button>
                )}
                {zoneFilter !== 'ALL' && globalZoneCounts.all > 0 && (
                  <button
                    type="button"
                    onClick={() => setZoneFilter('ALL')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50 cursor-pointer transition-colors"
                  >
                    Xem toàn bộ ({globalZoneCounts.all})
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {chapterGroups.slice(0, visibleChapterCount).map((group, idx) => {
                const defaultOpen = idx < 2;
                const isOpen = expandedChapters[group.key] !== undefined ? expandedChapters[group.key] : defaultOpen;
                const doneCnt = group.nodes.filter((n) => n._fsmStatus === 'COMPLETED').length;
                const openCnt = group.nodes.filter((n) => n._fsmStatus === 'IN_PROGRESS').length;
                const pct = group.nodes.length > 0 ? Math.round((doneCnt * 100) / group.nodes.length) : 0;
                const accent = getSubjectAccent(group.subject, group.nodes[0]?.domainName);

                return (
                  <div key={group.key} className="student-paper-soft overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleChapter(group.key, defaultOpen)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 bg-[#FAF6E8] hover:bg-[#FDF8DF]/70 text-left transition-colors cursor-pointer relative"
                    >
                      <span className={`absolute left-0 top-0 bottom-0 w-1 ${accent.bar}`} />
                      <div className="flex items-center gap-2.5 min-w-0 pl-1">
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-extrabold shrink-0 ${accent.pill}`}>
                          {group.subject}{group.grade > 0 ? ` ${group.grade}` : ''}
                        </span>
                        <span className="text-sm font-extrabold text-slate-900 truncate">
                          {group.chapter}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {openCnt > 0 && (
                          <span className="hidden sm:inline-flex items-center rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-black">
                            {openCnt} đang mở
                          </span>
                        )}
                        <div className="hidden sm:flex items-center gap-2">
                          <div className="w-20 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: pct === 100 ? '#059669' : accent.fill }} />
                          </div>
                          <span className="text-[11px] font-extrabold text-slate-600 tabular-nums">
                            {doneCnt}/{group.nodes.length}
                          </span>
                        </div>
                        <span className="sm:hidden text-xs font-bold text-slate-500">
                          {doneCnt}/{group.nodes.length}
                        </span>
                      </div>
                    </button>

                    {isOpen && (
                      <div>
                        {group.nodes.map((node) => (
                          <RoadmapLessonRow
                            key={node.nodeId}
                            node={node}
                            isSelected={selectedNode?.nodeId === node.nodeId}
                            onSelect={handleOpenNodeStudio}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {chapterGroups.length > visibleChapterCount && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleChapterCount((c) => c + 12)}
                    className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-5 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Xem thêm chương ({chapterGroups.length - visibleChapterCount} chương còn lại)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
