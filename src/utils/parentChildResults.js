const RADAR_SHORT_LABELS = {
  DOM_LANG: 'Sử dụng Ngôn ngữ',
  DOM_MATH: 'Toán & Logic',
  DOM_NAT_SCI: 'Khoa học Tự nhiên',
  DOM_SOC_SCI: 'Khoa học Xã hội'
};

/**
 * Normalize StudentDashboard radarCompetency items for clean Radar vertices (no clipping) and right-hand breakdown tags.
 */
export function buildParentRadarChartItems(studentDash = null) {
  const breakdown = studentDash?.radarCompetency || studentDash?.domainBreakdown || [];
  if (!Array.isArray(breakdown) || breakdown.length === 0) return [];

  const items = breakdown.map((item, idx) => {
    const code = item.domainCode || item.domainId || `DOM_${idx}`;
    const fullName = item.domainName || item.domain || 'Lĩnh vực';
    const shortLabel =
      RADAR_SHORT_LABELS[code] ||
      fullName
        .replace(/^Giải quyết vấn đề\s*[-–]\s*/i, '')
        .split('(')[0]
        .trim();

    const current = Math.min(100, Math.max(0, Math.round(Number(item.studentScore ?? item.mastery ?? item.score ?? 0))));
    const target = Math.min(100, Math.max(10, Math.round(Number(item.targetScore || 80))));
    const gap = Math.max(0, target - current);

    return {
      domainCode: code,
      fullName,
      shortLabel,
      current,
      target,
      gap,
      isExceeded: current >= target,
      fullMark: 100,
      highlightRole: null
    };
  });

  if (items.length > 1) {
    const maxItem = [...items].sort((a, b) => b.current - a.current)[0];
    const worstGapItem = [...items]
      .filter((i) => !i.isExceeded)
      .sort((a, b) => b.gap - a.gap || a.current - b.current)[0];

    items.forEach((item) => {
      if (worstGapItem && item.domainCode === worstGapItem.domainCode) {
        item.highlightRole = 'PRIORITY';
      } else if (maxItem && item.domainCode === maxItem.domainCode && maxItem.current > 0) {
        item.highlightRole = 'STRONGEST';
      }
    });
  }

  return items;
}

/**
 * Transform GetMyRoadmap stages + nested Skill nodes into read-only expandable stages for parents.
 */
export function buildParentRoadmapStages(childRoadmap = null, studentDash = null) {
  const rawStages = childRoadmap?.stages || studentDash?.roadmapStages || [];
  if (!Array.isArray(rawStages) || rawStages.length === 0) return [];

  return rawStages.map((st, idx) => {
    const rawNodes = Array.isArray(st.nodes) ? st.nodes : [];
    const activeNodes = rawNodes.filter((n) => !n.isPruned);

    const completedSkills = Number(
      st.completedNodes ??
        st.completedSkills ??
        (activeNodes.length > 0 ? activeNodes.filter((n) => n.status === 'COMPLETED').length : 0)
    );
    const totalSkills = Number(
      st.totalNodes ?? st.totalSkills ?? activeNodes.length
    );
    const progress = totalSkills > 0 ? Math.min(100, Math.round((completedSkills / totalSkills) * 100)) : 0;

    let status = st.status;
    if (!status) {
      if (totalSkills > 0 && completedSkills >= totalSkills) status = 'COMPLETED';
      else if (
        completedSkills > 0 ||
        activeNodes.some((n) => n.status === 'IN_PROGRESS' || n.status === 'UNLOCKED') ||
        idx === 0
      ) {
        status = 'IN_PROGRESS';
      } else {
        status = 'LOCKED';
      }
    }

    const skills = activeNodes.map((n, nIdx) => ({
      nodeId: n.nodeId || n.skillId || `node-${idx}-${nIdx}`,
      skillName: n.skillName || n.lessonName || n.title || `Chuyên đề ${nIdx + 1}`,
      subjectName: n.subjectName || '',
      status: n.status || 'LOCKED',
      masteryPct: Math.min(100, Math.max(0, Math.round(Number(n.masteryPlt ?? n.masteryScore ?? 0) * 100)))
    }));

    return {
      stageNumber: idx + 1,
      domainCode: st.domainCode || `STAGE_${idx + 1}`,
      title: st.domainName || st.title || `Chặng ${idx + 1}`,
      description:
        st.description ||
        `${completedSkills}/${totalSkills} kỹ năng đã hoàn thành trong lĩnh vực này.`,
      status,
      completedSkills,
      totalSkills,
      progress,
      skills
    };
  });
}

