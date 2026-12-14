/**
 * Pure analytics helpers for Academic Manager -> Class Detail Drawer.
 * Transforms real Backend data (ClassOverviewDto, ClassHeatmapResponseDto,
 * ClassSessionDetailDto[], ClassMicroGroupDto[]) without fabricating metrics.
 */

const DOMAIN_LABELS = {
  DOM_LANG: 'Sử dụng Ngôn ngữ',
  DOM_MATH: 'Toán & Tư duy Logic',
  DOM_NAT_SCI: 'Khoa học Tự nhiên',
  DOM_SOC_SCI: 'Khoa học Xã hội'
};

function normalizePltToPct(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  if (num <= 1 && num >= 0) return Math.round(num * 100);
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeStatusToken(status) {
  return String(status || '').trim().toUpperCase();
}

export function getRiskPriority(riskStatus) {
  const token = normalizeStatusToken(riskStatus);
  if (token === 'HIGH_RISK' || token === 'CRITICAL_RED') return 3;
  if (token === 'MEDIUM_RISK' || token === 'WARNING_AMBER') return 2;
  if (token === 'SAFE' || token === 'SAFE_GREEN') return 1;
  return 0;
}

export function getRiskMeta(riskStatus, hasSkillData = true) {
  if (!hasSkillData) {
    return {
      code: 'UNASSESSED',
      label: 'Chưa đánh giá',
      tone: 'bg-slate-100 text-slate-600 border-slate-300'
    };
  }
  const token = normalizeStatusToken(riskStatus);
  if (token === 'HIGH_RISK' || token === 'CRITICAL_RED') {
    return {
      code: 'HIGH_RISK',
      label: 'Nguy cơ cao',
      tone: 'bg-[#FCE3E1] text-[#8C1922] border-[#EEACA8]'
    };
  }
  if (token === 'MEDIUM_RISK' || token === 'WARNING_AMBER') {
    return {
      code: 'MEDIUM_RISK',
      label: 'Cần theo dõi',
      tone: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
    };
  }
  return {
    code: 'SAFE',
    label: 'Ổn định',
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  };
}

export function getSessionStatusMeta(status) {
  const token = normalizeStatusToken(status);
  if (token === 'COMPLETED') {
    return {
      code: 'COMPLETED',
      label: 'Đã hoàn thành',
      tone: 'bg-emerald-50 text-emerald-700 border-emerald-200'
    };
  }
  if (token === 'CANCELLED' || token === 'CANCELED') {
    return {
      code: 'CANCELLED',
      label: 'Đã hủy',
      tone: 'bg-[#FCE3E1] text-[#8C1922] border-[#EEACA8]'
    };
  }
  if (token === 'RESCHEDULED') {
    return {
      code: 'RESCHEDULED',
      label: 'Đã đổi lịch',
      tone: 'bg-amber-50 text-amber-800 border-amber-200'
    };
  }
  return {
    code: 'SCHEDULED',
    label: 'Sắp diễn ra',
    tone: 'bg-blue-50 text-blue-700 border-blue-200'
  };
}

export function buildClassDetailAnalytics({
  cls = null,
  heatmap = null,
  sessions = [],
  microGroups = [],
  studentsDirectory = [],
  conflicts = [],
  todayIso = null
} = {}) {
  const studentLookup = new Map();
  (Array.isArray(studentsDirectory) ? studentsDirectory : []).forEach((s) => {
    const id = String(s?.id || s?.userId || s?.studentId || '').trim().toLowerCase();
    if (id) studentLookup.set(id, s);
  });

  const rawRows = Array.isArray(heatmap?.rows) ? heatmap.rows : [];
  const students = rawRows
    .map((row) => {
      const id = String(row?.studentId || '').trim();
      const dir = studentLookup.get(id.toLowerCase()) || null;
      const cells = Array.isArray(row?.skillCells) ? row.skillCells : [];
      const hasSkillData = cells.length > 0;
      const avgMasteryPct = hasSkillData
        ? normalizePltToPct(
            cells.reduce((acc, c) => acc + Number(c?.plt ?? 0), 0) / cells.length
          )
        : null;
      const weakSkillCount = cells.filter((c) => Number(c?.plt ?? 1) < 0.5).length;
      const masteredSkillCount = cells.filter((c) => Number(c?.plt ?? 0) >= 0.75).length;
      const risk = getRiskMeta(row?.riskStatus, hasSkillData);

      return {
        studentId: id,
        studentName: row?.studentName || dir?.name || dir?.fullName || 'Học viên',
        email: dir?.email || '',
        hasSkillData,
        assessedSkillsCount: cells.length,
        avgMasteryPct,
        weakSkillCount,
        masteredSkillCount,
        riskCode: risk.code,
        riskLabel: risk.label,
        riskTone: risk.tone
      };
    })
    .sort((a, b) => {
      const riskDiff = getRiskPriority(b.riskCode) - getRiskPriority(a.riskCode);
      if (riskDiff !== 0) return riskDiff;
      const masteryA = a.avgMasteryPct ?? 101;
      const masteryB = b.avgMasteryPct ?? 101;
      if (masteryA !== masteryB) return masteryA - masteryB;
      return a.studentName.localeCompare(b.studentName, 'vi');
    });

  const riskCounts = {
    high: students.filter((s) => s.riskCode === 'HIGH_RISK').length,
    medium: students.filter((s) => s.riskCode === 'MEDIUM_RISK').length,
    safe: students.filter((s) => s.riskCode === 'SAFE').length,
    unassessed: students.filter((s) => s.riskCode === 'UNASSESSED').length
  };

  const assessedStudents = students.filter((s) => s.hasSkillData && s.avgMasteryPct !== null);
  const classAvgMasteryPct =
    assessedStudents.length > 0
      ? Math.round(
          assessedStudents.reduce((acc, s) => acc + s.avgMasteryPct, 0) / assessedStudents.length
        )
      : Number(cls?.progressPct || 0) > 0
        ? Math.round(Number(cls.progressPct))
        : null;

  const rawColumns = Array.isArray(heatmap?.columns) ? heatmap.columns : [];
  const weakSkills = [...rawColumns]
    .map((col) => {
      const avgPct = normalizePltToPct(col?.classAveragePlt) ?? 0;
      const alertToken = normalizeStatusToken(col?.alertStatus);
      return {
        skillId: col?.skillId || col?.skillName,
        skillName: col?.skillName || 'Kỹ năng chuyên đề',
        domainCode: col?.domainCode || '',
        domainLabel: DOMAIN_LABELS[col?.domainCode] || col?.domainCode || '',
        avgPct,
        alertStatus: alertToken || 'SAFE_GREEN',
        isBimodal: Boolean(col?.isBimodal)
      };
    })
    .sort((a, b) => {
      const pDiff = getRiskPriority(b.alertStatus) - getRiskPriority(a.alertStatus);
      if (pDiff !== 0) return pDiff;
      return a.avgPct - b.avgPct;
    })
    .slice(0, 6);

  const pedagogicalAlerts = (Array.isArray(heatmap?.pedagogicalAlerts) ? heatmap.pedagogicalAlerts : []).map(
    (alert) => ({
      skillId: alert?.skillId || alert?.skillName,
      skillName: alert?.skillName || 'Kỹ năng cần bổ trợ',
      domainLabel: DOMAIN_LABELS[alert?.domainCode] || alert?.domainCode || '',
      strugglingCount: Number(alert?.strugglingCount || 0),
      strugglingRatePct: Math.round(Number(alert?.strugglingRate || 0) * 100),
      avgPct: normalizePltToPct(alert?.averagePlt) ?? 0,
      alertLevel: normalizeStatusToken(alert?.alertLevel),
      suggestedAction: alert?.suggestedAction || ''
    })
  );

  // Domain breakdown: prefer cls.domainMasteries, fallback to aggregating heatmap columns by domainCode
  const rawDomainMasteries = Array.isArray(cls?.domainMasteries) ? cls.domainMasteries : [];
  let domainBreakdown = rawDomainMasteries
    .map((dm) => {
      const code = dm?.domainCode || '';
      const pct = normalizePltToPct(dm?.averagePlt);
      return {
        domainCode: code,
        label: dm?.domainName || DOMAIN_LABELS[code] || code || 'Tổng hợp',
        avgPct: pct ?? 0
      };
    })
    .filter((d) => d.domainCode || d.label);

  if (domainBreakdown.length === 0 && rawColumns.length > 0) {
    const grouped = new Map();
    rawColumns.forEach((col) => {
      const code = col?.domainCode || 'GENERAL';
      const entry = grouped.get(code) || { sum: 0, count: 0 };
      entry.sum += Number(col?.classAveragePlt || 0);
      entry.count += 1;
      grouped.set(code, entry);
    });
    domainBreakdown = Array.from(grouped.entries()).map(([code, stat]) => ({
      domainCode: code,
      label: DOMAIN_LABELS[code] || code,
      avgPct: normalizePltToPct(stat.sum / Math.max(1, stat.count)) ?? 0
    }));
  }

  const normalizedSessions = (Array.isArray(sessions) ? sessions : [])
    .map((s) => {
      const statusMeta = getSessionStatusMeta(s?.status);
      return {
        sessionId: s?.sessionId || `${s?.sessionDate}-${s?.sessionNo}`,
        sessionNo: Number(s?.sessionNo || 0),
        sessionDate: String(s?.sessionDate || '').slice(0, 10),
        dayOfWeekLabel: s?.dayOfWeekLabel || '',
        startTime: String(s?.startTime || '').slice(0, 5),
        endTime: String(s?.endTime || '').slice(0, 5),
        room: s?.room || '',
        topicTitle: s?.topicTitle || s?.skillName || '',
        isSubstituteTeacher: Boolean(s?.isSubstituteTeacher),
        statusCode: statusMeta.code,
        statusLabel: statusMeta.label,
        statusTone: statusMeta.tone
      };
    })
    .sort((a, b) => {
      if (a.sessionDate && b.sessionDate && a.sessionDate !== b.sessionDate) {
        return a.sessionDate.localeCompare(b.sessionDate);
      }
      return a.sessionNo - b.sessionNo;
    });

  const completedCount = normalizedSessions.filter((s) => s.statusCode === 'COMPLETED').length;
  const cancelledCount = normalizedSessions.filter((s) => s.statusCode === 'CANCELLED').length;
  const scheduledCount = normalizedSessions.filter(
    (s) => s.statusCode === 'SCHEDULED' || s.statusCode === 'RESCHEDULED'
  ).length;
  const substituteCount = normalizedSessions.filter((s) => s.isSubstituteTeacher).length;
  const totalSessions =
    normalizedSessions.length > 0
      ? normalizedSessions.length
      : Number(cls?.totalSessionsCount || 0);
  const completedSessions =
    normalizedSessions.length > 0
      ? completedCount
      : Number(cls?.completedSessionsCount || 0);
  const effectivePlanned = Math.max(0, totalSessions - cancelledCount);
  const completionPct =
    effectivePlanned > 0 ? Math.min(100, Math.round((completedSessions / effectivePlanned) * 100)) : 0;

  const todayKey =
    todayIso ||
    (() => {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    })();

  const nextSession =
    normalizedSessions.find(
      (s) =>
        (s.statusCode === 'SCHEDULED' || s.statusCode === 'RESCHEDULED') &&
        (!s.sessionDate || s.sessionDate >= todayKey)
    ) ||
    normalizedSessions.find((s) => s.statusCode === 'SCHEDULED' || s.statusCode === 'RESCHEDULED') ||
    null;

  const normalizedGroups = (Array.isArray(microGroups) ? microGroups : []).map((g) => ({
    groupId: g?.groupId || g?.groupName,
    groupName: g?.groupName || 'Nhóm học tập',
    focusArea: g?.focusArea || '',
    assignedWorksheetTitle: g?.assignedWorksheetTitle || '',
    recommendedWorksheetTitle: g?.recommendedWorksheetTitle || '',
    commonWeakSkillNames: Array.isArray(g?.commonWeakSkillNames) ? g.commonWeakSkillNames : [],
    remedialSchedule: g?.remedialSchedule || null,
    memberCount: Number(g?.memberCount ?? (Array.isArray(g?.members) ? g.members.length : 0)),
    members: (Array.isArray(g?.members) ? g.members : []).map((m) => ({
      studentId: m?.studentId || m?.groupMemberId,
      name: m?.name || 'Học viên',
      masteryPct: normalizePltToPct(m?.focusMastery ?? m?.mastery)
    }))
  }));

  const enrolledCount =
    students.length > 0 ? students.length : Number(cls?.studentCount ?? cls?.enrolledStudentsCount ?? 0);
  const maxCapacity = Math.max(1, Number(cls?.maxCapacity || 20));

  return {
    enrolledCount,
    maxCapacity,
    occupancyPct: Math.min(100, Math.round((enrolledCount / maxCapacity) * 100)),
    classAvgMasteryPct,
    students,
    riskCounts,
    weakSkills,
    pedagogicalAlerts,
    domainBreakdown,
    sessions: normalizedSessions,
    sessionStats: {
      total: totalSessions,
      completed: completedSessions,
      scheduled: scheduledCount,
      cancelled: cancelledCount,
      substituteCount,
      completionPct,
      nextSession
    },
    microGroups: normalizedGroups,
    conflicts: Array.isArray(conflicts) ? conflicts.filter(Boolean) : []
  };
}

