import React, { useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Chip,
  Dialog,
  DialogContent,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowUpRight,
  Atom,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Compass,
  Globe,
  Layers,
  Target,
  X,
} from 'lucide-react';
import {
  groupDiagnosticSkills,
  resolveDiagnosticDomain,
  DIAGNOSTIC_DOMAINS,
} from '../../../utils/diagnosticDomains.js';
import { resolveSkillDisplayMetrics } from '../../../utils/diagnosticDisplay.js';

const GUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRawGuid(val) {
  return typeof val === 'string' && GUID_REGEX.test(val.trim());
}

function resolveDomainLabel(sp) {
  return (
    DIAGNOSTIC_DOMAINS.find((d) => d.code === resolveDiagnosticDomain(sp))?.name ||
    'Chưa xác định miền'
  );
}

const DOMAIN_STYLE_MAP = {
  DOM_LANG: {
    icon: BookOpen,
    accent: '#2563eb',
    accentDark: '#1d4ed8',
    softBg: 'rgba(37, 99, 235, 0.1)',
    headerBg: 'linear-gradient(90deg, rgba(37, 99, 235, 0.14) 0%, rgba(239, 246, 255, 0.9) 100%)',
    border: 'rgba(37, 99, 235, 0.35)',
    sectionBorder: 'rgba(37, 99, 235, 0.28)',
  },
  DOM_MATH: {
    icon: Calculator,
    accent: '#7c3aed',
    accentDark: '#6d28d9',
    softBg: 'rgba(124, 58, 237, 0.1)',
    headerBg: 'linear-gradient(90deg, rgba(124, 58, 237, 0.14) 0%, rgba(245, 243, 255, 0.9) 100%)',
    border: 'rgba(124, 58, 237, 0.35)',
    sectionBorder: 'rgba(124, 58, 237, 0.28)',
  },
  DOM_NAT_SCI: {
    icon: Atom,
    accent: '#059669',
    accentDark: '#047857',
    softBg: 'rgba(5, 150, 105, 0.1)',
    headerBg: 'linear-gradient(90deg, rgba(5, 150, 105, 0.14) 0%, rgba(236, 253, 245, 0.9) 100%)',
    border: 'rgba(5, 150, 105, 0.35)',
    sectionBorder: 'rgba(5, 150, 105, 0.28)',
  },
  DOM_SOC_SCI: {
    icon: Globe,
    accent: '#d97706',
    accentDark: '#b45309',
    softBg: 'rgba(217, 119, 6, 0.1)',
    headerBg: 'linear-gradient(90deg, rgba(217, 119, 6, 0.14) 0%, rgba(255, 251, 235, 0.9) 100%)',
    border: 'rgba(217, 119, 6, 0.35)',
    sectionBorder: 'rgba(217, 119, 6, 0.28)',
  },
  UNKNOWN: {
    icon: Layers,
    accent: '#475569',
    accentDark: '#334155',
    softBg: 'rgba(100, 116, 139, 0.1)',
    headerBg: 'linear-gradient(90deg, rgba(100, 116, 139, 0.14) 0%, rgba(248, 250, 252, 0.95) 100%)',
    border: 'rgba(100, 116, 139, 0.35)',
    sectionBorder: 'rgba(148, 163, 184, 0.4)',
  },
};

function getMasteryLevel(pct) {
  if (pct >= 75) {
    return {
      key: 'strong',
      label: 'Vững kiến thức',
      barColor: '#10b981',
      textColor: '#047857',
      pillBg: 'rgba(16, 185, 129, 0.12)',
      pillBorder: 'rgba(16, 185, 129, 0.35)',
      rowBg: '#ffffff',
      trackBg: 'rgba(16, 185, 129, 0.16)',
    };
  }
  if (pct >= 55) {
    return {
      key: 'fair',
      label: 'Khá ổn',
      barColor: '#3b82f6',
      textColor: '#1d4ed8',
      pillBg: 'rgba(59, 130, 246, 0.12)',
      pillBorder: 'rgba(59, 130, 246, 0.35)',
      rowBg: '#ffffff',
      trackBg: 'rgba(59, 130, 246, 0.16)',
    };
  }
  return {
    key: 'weak',
    label: 'Cần ôn ưu tiên',
    barColor: '#f59e0b',
    textColor: '#b45309',
    pillBg: 'rgba(245, 158, 11, 0.14)',
    pillBorder: 'rgba(245, 158, 11, 0.4)',
    rowBg: 'rgba(255, 251, 235, 0.6)',
    trackBg: 'rgba(245, 158, 11, 0.18)',
  };
}

function deduplicateSkills(list) {
  const map = new Map();
  for (const sp of list) {
    const rawName = (sp.skill_name || sp.skillName || '').trim();
    const key = `${resolveDiagnosticDomain(sp)}:${sp.subject_name || sp.subjectName || ''}:${sp.skill_id || sp.skillId || rawName.toLowerCase()}`;
    const val = Number(sp.p_l0 ?? sp.pL0 ?? 0.5);
    const totalQ = Number(sp.total_questions ?? sp.totalQuestions ?? 0);
    const correctQ = Number(sp.correct_count ?? sp.correctCount ?? 0);
    const acc = sp.accuracy_pct ?? sp.accuracyPercentage;
    const parsedAcc = acc == null ? null : Number(acc);

    if (!map.has(key)) {
      map.set(key, {
        item: sp,
        sum: val,
        count: 1,
        totalQ,
        correctQ,
        accSum: Number.isFinite(parsedAcc) ? parsedAcc : 0,
        accCount: Number.isFinite(parsedAcc) ? 1 : 0,
      });
    } else {
      const entry = map.get(key);
      entry.sum += val;
      entry.count += 1;
      entry.totalQ += totalQ;
      entry.correctQ += correctQ;
      if (Number.isFinite(parsedAcc)) {
        entry.accSum += parsedAcc;
        entry.accCount += 1;
      }
    }
  }
  return Array.from(map.values()).map(({ item, sum, count, totalQ, correctQ, accSum, accCount }) => {
    if (count === 1) return item;
    const avgPL0 = sum / count;
    const resolvedAcc =
      totalQ > 0
        ? Math.round((correctQ / totalQ) * 10000) / 100
        : accCount > 0
          ? Math.round((accSum / accCount) * 100) / 100
          : undefined;
    return {
      ...item,
      p_l0: avgPL0,
      pL0: avgPL0,
      total_questions: totalQ,
      totalQuestions: totalQ,
      correct_count: correctQ,
      correctCount: correctQ,
      ...(resolvedAcc !== undefined
        ? { accuracy_pct: resolvedAcc, accuracyPercentage: resolvedAcc }
        : {}),
    };
  });
}

function DomainSummaryCard({ group, index, isActive, onOpen }) {
  const style = DOMAIN_STYLE_MAP[group.code] || DOMAIN_STYLE_MAP.UNKNOWN;
  const Icon = style.icon;
  const hasSkills = group.skills.length > 0;
  const weakCount = useMemo(
    () => group.skills.filter((sp) => resolveSkillDisplayMetrics(sp).pct < 55).length,
    [group.skills]
  );
  const accuracyLevel = group.accuracy !== null ? getMasteryLevel(group.accuracy) : null;
  const partLabel = group.code === 'UNKNOWN' ? 'Khác' : `Phần ${index + 1}`;

  return (
    <Box
      component="button"
      type="button"
      onClick={() => onOpen(group.code)}
      sx={{
        textAlign: 'left',
        width: '100%',
        minWidth: 0,
        p: 2,
        borderRadius: 3,
        border: '3px solid',
        borderColor: isActive ? style.accent : style.border,
        borderTop: `4px solid ${style.accent}`,
        bgcolor: isActive ? style.activeBg : '#ffffff',
        boxShadow: isActive
          ? '0 14px 28px -6px rgba(0, 0, 0, 0.18), 0 4px 12px -2px rgba(0, 0, 0, 0.08)'
          : '0 10px 24px -6px rgba(0, 0, 0, 0.13), 0 4px 10px -2px rgba(0, 0, 0, 0.06)',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 1.35,
        transition: 'all 0.18s ease',
        '&:hover': {
          borderColor: style.accent,
          transform: 'translateY(-2px)',
          boxShadow: '0 16px 32px -6px rgba(0, 0, 0, 0.18), 0 6px 14px -2px rgba(0, 0, 0, 0.09)',
        },
        '&:focus-visible': {
          outline: `2px solid ${style.accent}`,
          outlineOffset: '2px',
        },
      }}
    >
      {/* Card Top Row */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: 2,
              bgcolor: hasSkills ? style.accent : style.softBg,
              color: hasSkills ? '#ffffff' : style.accent,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: hasSkills ? '0 5px 12px -4px rgba(0, 0, 0, 0.22)' : 'none',
            }}
          >
            <Icon size={17} />
          </Box>
          <Typography
            component="span"
            sx={{
              fontSize: '0.68rem',
              fontWeight: 900,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              color: style.accentDark,
              bgcolor: style.softBg,
              px: 0.85,
              py: 0.25,
              borderRadius: 1.25,
            }}
          >
            {partLabel}
          </Typography>
        </Box>

        {hasSkills ? (
          group.accuracy !== null ? (
            <Typography
              sx={{
                fontSize: '1.15rem',
                fontWeight: 900,
                color: accuracyLevel?.textColor || style.accent,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {group.accuracy}%
            </Typography>
          ) : (
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              {group.skills.length} dạng
            </Typography>
          )
        ) : (
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.68rem',
              fontWeight: 700,
              color: 'text.secondary',
              bgcolor: 'rgba(148, 163, 184, 0.14)',
              px: 0.9,
              py: 0.25,
              borderRadius: 1.5,
            }}
          >
            0 dạng
          </Typography>
        )}
      </Box>

      {/* Domain Name */}
      <Typography
        variant="subtitle2"
        title={group.name}
        sx={{
          fontWeight: 800,
          fontSize: '0.88rem',
          lineHeight: 1.38,
          color: '#0f172a',
          minHeight: '2.76em',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {group.name}
      </Typography>

      {/* Progress & Stats */}
      <Box sx={{ width: '100%' }}>
        <Box
          sx={{
            height: 5,
            width: '100%',
            borderRadius: 3,
            bgcolor: 'rgba(226, 232, 240, 0.85)',
            overflow: 'hidden',
            mb: 1,
          }}
        >
          {hasSkills && group.accuracy !== null && (
            <Box
              sx={{
                height: '100%',
                width: `${Math.min(100, Math.max(4, group.accuracy))}%`,
                borderRadius: 3,
                bgcolor: accuracyLevel?.barColor || style.accent,
                transition: 'width 0.3s ease',
              }}
            />
          )}
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 0.75,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.73rem',
              fontWeight: 700,
              color: '#475569',
              whiteSpace: 'nowrap',
            }}
          >
            {hasSkills
              ? group.accuracy !== null
                ? `${group.correctCount}/${group.totalQuestions} câu đúng`
                : `${group.skills.length} dạng bài`
              : 'Chưa đo trong đề này'}
          </Typography>

          {weakCount > 0 && (
            <Typography
              variant="caption"
              sx={{
                fontSize: '0.68rem',
                fontWeight: 800,
                color: '#b45309',
                bgcolor: 'rgba(245, 158, 11, 0.15)',
                px: 0.8,
                py: 0.15,
                borderRadius: 1,
                whiteSpace: 'nowrap',
              }}
            >
              {weakCount} cần ôn
            </Typography>
          )}
        </Box>

        <Typography
          variant="caption"
          noWrap
          title={group.returnedSubjects.join(', ') || group.subjects.join(', ')}
          sx={{
            display: 'block',
            mt: 0.4,
            fontSize: '0.71rem',
            color: 'text.secondary',
          }}
        >
          {hasSkills
            ? group.returnedSubjects.join(', ') || 'Chưa có thông tin môn'
            : group.subjects.join(', ')}
        </Typography>

        {/* Footer CTA */}
        <Box
          sx={{
            mt: 1.25,
            pt: 1,
            borderTop: '1px solid rgba(226, 232, 240, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: hasSkills ? style.accentDark : '#64748b',
          }}
        >
          <Typography sx={{ fontSize: '0.73rem', fontWeight: 800 }}>
            {hasSkills ? `Xem ${group.skills.length} dạng bài` : 'Xem thông tin phần này'}
          </Typography>
          <ArrowUpRight size={15} />
        </Box>
      </Box>
    </Box>
  );
}

function SkillRow({ sp, showSubject = false }) {
  const { pct, hasCounts, totalQuestions, correctCount, isMeasured } =
    resolveSkillDisplayMetrics(sp);
  const level = getMasteryLevel(pct);
  const skillName = sp.skill_name || sp.skillName || 'Dạng bài trọng tâm';
  const subjectLabel = sp.subject_name || sp.subjectName || resolveDomainLabel(sp);

  const countText = hasCounts
    ? `${correctCount}/${totalQuestions} câu đúng`
    : isMeasured
      ? 'Đo trực tiếp từ bài thi'
      : 'Ước lượng năng lực';

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        justifyContent: 'space-between',
        gap: { xs: 1, sm: 1.5 },
        px: 1.5,
        py: 1.15,
        minWidth: 0,
        borderRadius: 2.5,
        border: '3px solid',
        borderColor: pct < 55 ? 'rgba(245, 158, 11, 0.5)' : 'rgba(203, 213, 225, 0.95)',
        bgcolor: level.rowBg,
        boxShadow: '0 6px 16px -6px rgba(0, 0, 0, 0.11), 0 2px 6px -2px rgba(0, 0, 0, 0.06)',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
        '&:hover': {
          borderColor: pct < 55 ? 'rgba(245, 158, 11, 0.75)' : 'rgba(148, 163, 184, 0.85)',
          boxShadow: '0 10px 22px -6px rgba(0, 0, 0, 0.16)',
        },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'stretch', gap: 1.25, minWidth: 0, flex: 1 }}>
        <Box
          sx={{
            width: 3.5,
            borderRadius: 4,
            bgcolor: level.barColor,
            flexShrink: 0,
          }}
        />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            title={skillName}
            sx={{
              fontSize: '0.84rem',
              fontWeight: 700,
              color: 'text.primary',
              lineHeight: 1.35,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              wordBreak: 'break-word',
            }}
          >
            {skillName}
          </Typography>
          <Typography
            variant="caption"
            sx={{ color: 'text.secondary', fontSize: '0.72rem', display: 'block', mt: 0.2 }}
            noWrap
          >
            {showSubject ? `${subjectLabel} · ${countText}` : countText}
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: { xs: 'space-between', sm: 'flex-end' },
          gap: 1.15,
          flexShrink: 0,
          pl: { xs: 1.75, sm: 0 },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9 }}>
          <Box
            sx={{
              width: 48,
              height: 5,
              borderRadius: 3,
              bgcolor: level.trackBg,
              overflow: 'hidden',
            }}
          >
            <Box
              sx={{
                height: '100%',
                width: `${Math.min(100, Math.max(4, pct))}%`,
                borderRadius: 3,
                bgcolor: level.barColor,
              }}
            />
          </Box>
          <Typography
            sx={{
              minWidth: 34,
              textAlign: 'right',
              fontSize: '0.78rem',
              fontWeight: 800,
              color: level.textColor,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {pct}%
          </Typography>
        </Box>

        <Box
          component="span"
          sx={{
            px: 1,
            py: 0.3,
            borderRadius: 1.5,
            fontSize: '0.68rem',
            fontWeight: 700,
            color: level.textColor,
            bgcolor: level.pillBg,
            whiteSpace: 'nowrap',
          }}
        >
          {level.label}
        </Box>
      </Box>
    </Box>
  );
}

function groupAndSortBySubject(skills, fallbackLabel) {
  const bySubject = new Map();
  for (const sp of skills) {
    const subject = (sp.subject_name || sp.subjectName || '').trim() || fallbackLabel;
    if (!bySubject.has(subject)) bySubject.set(subject, []);
    bySubject.get(subject).push(sp);
  }
  return Array.from(bySubject.entries()).map(([subject, items]) => {
    const sorted = [...items].sort((a, b) => {
      const pctA = resolveSkillDisplayMetrics(a).pct;
      const pctB = resolveSkillDisplayMetrics(b).pct;
      if (pctA !== pctB) return pctA - pctB;
      return String(a.skill_name || a.skillName || '').localeCompare(
        String(b.skill_name || b.skillName || ''),
        'vi'
      );
    });
    return { subject, items: sorted };
  });
}

function DomainDetailModal({
  open,
  onClose,
  domainGroups,
  activeCode,
}) {
  const [statusFilter, setStatusFilter] = useState('ALL');

  const activeIndex = domainGroups.findIndex((g) => g.code === activeCode);
  const group = activeIndex >= 0 ? domainGroups[activeIndex] : null;

  const filterCounts = useMemo(() => {
    if (!group) return { total: 0, weak: 0, fair: 0, strong: 0 };
    let weak = 0;
    let fair = 0;
    let strong = 0;
    for (const sp of group.skills) {
      const key = getMasteryLevel(resolveSkillDisplayMetrics(sp).pct).key;
      if (key === 'weak') weak += 1;
      else if (key === 'fair') fair += 1;
      else strong += 1;
    }
    return { total: group.skills.length, weak, fair, strong };
  }, [group]);

  const filteredSkills = useMemo(() => {
    if (!group) return [];
    if (statusFilter === 'ALL') return group.skills;
    return group.skills.filter(
      (sp) => getMasteryLevel(resolveSkillDisplayMetrics(sp).pct).key === statusFilter
    );
  }, [group, statusFilter]);

  const subjectGroups = useMemo(
    () => (group ? groupAndSortBySubject(filteredSkills, group.name) : []),
    [filteredSkills, group]
  );

  if (!group) return null;

  const style = DOMAIN_STYLE_MAP[group.code] || DOMAIN_STYLE_MAP.UNKNOWN;
  const Icon = style.icon;
  const partLabel = group.code === 'UNKNOWN' ? 'Miền khác' : `Phần ${activeIndex + 1}`;
  const isEmptyDomain = group.skills.length === 0;
  const accLevel = group.accuracy !== null ? getMasteryLevel(group.accuracy) : null;
  const showSubjectSubheaders = subjectGroups.length > 1;

  const filterOptions = [
    { key: 'ALL', label: `Tất cả (${filterCounts.total})`, dot: null },
    ...(filterCounts.weak > 0
      ? [{ key: 'weak', label: `Cần ôn ưu tiên (${filterCounts.weak})`, dot: '#f59e0b' }]
      : []),
    ...(filterCounts.fair > 0
      ? [{ key: 'fair', label: `Khá ổn (${filterCounts.fair})`, dot: '#3b82f6' }]
      : []),
    ...(filterCounts.strong > 0
      ? [{ key: 'strong', label: `Vững kiến thức (${filterCounts.strong})`, dot: '#10b981' }]
      : []),
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      scroll="paper"
      slotProps={{
        backdrop: {
          sx: {
            backdropFilter: 'blur(4px)',
            backgroundColor: 'rgba(15, 23, 42, 0.45)',
          },
        },
        paper: {
          sx: {
            borderRadius: 4,
            overflow: 'hidden',
            border: '1px solid',
            borderColor: style.sectionBorder,
            boxShadow: '0 24px 60px -15px rgba(15, 23, 42, 0.3)',
            height: 'min(88dvh, calc(100dvh - 64px))',
            maxHeight: 'calc(100dvh - 64px)',
          },
        },
      }}
    >
      {/* Modal Prominent Domain Header */}
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          flexShrink: 0,
          background: style.headerBg,
          borderBottom: `1px solid ${style.sectionBorder}`,
          borderLeft: `6px solid ${style.accent}`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: 2.5,
                bgcolor: style.accent,
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: `0 8px 16px -6px ${style.accent}`,
              }}
            >
              <Icon size={20} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, flexWrap: 'wrap' }}>
                <Box
                  component="span"
                  sx={{
                    fontSize: '0.68rem',
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                    color: '#ffffff',
                    bgcolor: style.accent,
                    px: 0.9,
                    py: 0.2,
                    borderRadius: 1,
                  }}
                >
                  {partLabel}
                </Box>
                <Typography
                  sx={{
                    fontWeight: 900,
                    fontSize: { xs: '1rem', sm: '1.12rem' },
                    color: '#0f172a',
                    lineHeight: 1.3,
                  }}
                >
                  {group.name}
                </Typography>
                <Box
                  component="span"
                  sx={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: style.accentDark,
                    bgcolor: '#ffffff',
                    border: '1px solid',
                    borderColor: style.sectionBorder,
                    px: 1,
                    py: 0.2,
                    borderRadius: 99,
                  }}
                >
                  {group.skills.length} dạng bài
                </Box>
              </Box>

              <Typography variant="caption" sx={{ color: '#475569', fontWeight: 600, display: 'block', mt: 0.35 }}>
                {isEmptyDomain
                  ? `Các môn thuộc miền: ${group.subjects.join(', ')}`
                  : `Môn trong bài: ${group.returnedSubjects.join(', ') || 'Chưa có thông tin môn'}`}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexShrink: 0 }}>
            {group.accuracy !== null && (
              <Box
                sx={{
                  display: { xs: 'none', sm: 'flex' },
                  alignItems: 'center',
                  gap: 0.75,
                  px: 1.35,
                  py: 0.55,
                  borderRadius: 2,
                  bgcolor: '#ffffff',
                  border: '1px solid',
                  borderColor: accLevel?.pillBorder || style.sectionBorder,
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#334155', fontSize: '0.75rem' }}>
                  {group.correctCount}/{group.totalQuestions} câu đúng
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 900,
                    fontSize: '0.84rem',
                    color: accLevel?.textColor || style.accentDark,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  · {group.accuracy}%
                </Typography>
              </Box>
            )}
            <IconButton
              aria-label="Đóng cửa sổ chi tiết"
              onClick={onClose}
              size="small"
              sx={{
                bgcolor: 'rgba(255, 255, 255, 0.9)',
                border: '1px solid',
                borderColor: style.sectionBorder,
                color: '#334155',
                '&:hover': { bgcolor: '#ffffff', color: '#0f172a' },
              }}
            >
              <X size={18} />
            </IconButton>
          </Box>
        </Box>

      </Box>

      {/* Mastery Filter Bar inside Modal */}
      {!isEmptyDomain && (
        <Box
          sx={{
            px: { xs: 2, sm: 3 },
            py: 1.25,
            flexShrink: 0,
            bgcolor: 'rgba(248, 250, 252, 0.95)',
            borderBottom: '1px solid rgba(226, 232, 240, 0.85)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
            {filterOptions.map((opt) => {
              const active = statusFilter === opt.key;
              return (
                <Box
                  key={opt.key}
                  component="button"
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.key)}
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.65,
                    px: 1.2,
                    py: 0.5,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: active ? style.accent : 'rgba(203, 213, 225, 0.85)',
                    bgcolor: active ? style.accent : '#ffffff',
                    color: active ? '#ffffff' : 'text.secondary',
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.14s ease',
                    '&:hover': {
                      borderColor: style.accent,
                      color: active ? '#ffffff' : 'text.primary',
                    },
                  }}
                >
                  {opt.dot && (
                    <Box
                      component="span"
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        bgcolor: active ? '#ffffff' : opt.dot,
                      }}
                    />
                  )}
                  <span>{opt.label}</span>
                </Box>
              );
            })}
          </Box>

          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.72rem' }}>
            Hiển thị {filteredSkills.length}/{group.skills.length} dạng bài
          </Typography>
        </Box>
      )}

      {/* Modal Scrollable Skill Grid */}
      <DialogContent sx={{ p: { xs: 2, sm: 3 }, bgcolor: '#ffffff', flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {isEmptyDomain ? (
          <Box
            sx={{
              p: 3,
              borderRadius: 3,
              border: '1px dashed rgba(148, 163, 184, 0.5)',
              bgcolor: 'rgba(248, 250, 252, 0.8)',
              textAlign: 'center',
            }}
          >
            <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
              Đề thi hiện tại chưa có câu hỏi đo trực tiếp các dạng bài thuộc miền{' '}
              <strong>{group.name}</strong>.
            </Typography>
          </Box>
        ) : (
          <Stack spacing={2.25}>
            {subjectGroups.map(({ subject, items }) => (
              <Box key={subject}>
                {showSubjectSubheaders && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.1 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 800,
                        fontSize: '0.75rem',
                        color: style.accentDark,
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                      }}
                    >
                      {subject} ({items.length})
                    </Typography>
                    <Box sx={{ flex: 1, height: '1px', bgcolor: 'rgba(226, 232, 240, 0.9)' }} />
                  </Box>
                )}
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: 'minmax(0, 1fr)',
                      md: 'repeat(2, minmax(0, 1fr))',
                    },
                    gap: 1.2,
                  }}
                >
                  {items.map((sp, idx) => (
                    <SkillRow
                      key={`${sp.skill_id || sp.skillId || idx}:${idx}`}
                      sp={sp}
                      showSubject={!showSubjectSubheaders}
                    />
                  ))}
                </Box>
              </Box>
            ))}
          </Stack>
        )}
      </DialogContent>

      {/* Modal Footer */}
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          py: 1.35,
          bgcolor: 'rgba(248, 250, 252, 0.95)',
          borderTop: '1px solid rgba(226, 232, 240, 0.85)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Các dạng cần ôn ưu tiên được tự động xếp lên đầu theo từng môn học.
        </Typography>
        <Box
          component="button"
          type="button"
          onClick={onClose}
          sx={{
            px: 2,
            py: 0.7,
            borderRadius: 2,
            border: '1px solid rgba(203, 213, 225, 0.9)',
            bgcolor: '#ffffff',
            color: '#0f172a',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: 'pointer',
            '&:hover': { bgcolor: 'rgba(241, 245, 249, 0.9)' },
          }}
        >
          Đóng
        </Box>
      </Box>
    </Dialog>
  );
}

/**
 * Shared MUI skill breakdown component used identically in both
 * Immediate Diagnostic Result and Diagnostic History Detail.
 * - Shows a spacious 4-domain overview grid at the top; clicking any domain card opens a focused detail modal
 * - Keeps the main page clean and breathable without rendering 20+ inline skill rows at once
 * - Moves valid inferred items into a collapsible Accordion at the bottom
 */
export default function DiagnosticSkillOverviewCard({ skillPriors = [] }) {
  const [modalDomainCode, setModalDomainCode] = useState(null);

  const { measuredSkills, inferredSkills } = useMemo(() => {
    const measured = [];
    const inferred = [];
    for (const sp of Array.isArray(skillPriors) ? skillPriors : []) {
      const name = sp.skill_name || sp.skillName || '';
      if (!name || isRawGuid(name)) continue; // Never render raw GUIDs to students
      if ((sp.source || 'measured') === 'measured') {
        measured.push(sp);
      } else {
        inferred.push(sp);
      }
    }
    return {
      measuredSkills: deduplicateSkills(measured),
      inferredSkills: deduplicateSkills(inferred),
    };
  }, [skillPriors]);

  const domainGroups = useMemo(() => groupDiagnosticSkills(measuredSkills), [measuredSkills]);

  if (measuredSkills.length === 0 && inferredSkills.length === 0) return null;

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 4,
        border: '3px solid rgba(148, 163, 184, 0.65)',
        boxShadow:
          '0 18px 40px -10px rgba(0, 0, 0, 0.16), 0 6px 16px -4px rgba(0, 0, 0, 0.08)',
        width: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Prominent Section Header Banner */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 1.5,
          px: { xs: 2.5, sm: 3.5 },
          py: { xs: 2, sm: 2.5 },
          borderBottom: '1px solid #f1f5f9',
        }}
      >
        <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: '12px',
              bgcolor: '#eef2ff',
              border: '1px solid rgba(199, 210, 254, 0.85)',
              color: '#4f46e5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Target size={20} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.15, flexWrap: 'wrap' }}>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 900,
                  fontSize: { xs: '1.125rem', sm: '1.25rem' },
                  letterSpacing: '-0.025em',
                  color: '#0f172a',
                  lineHeight: 1.25,
                }}
              >
                Đánh giá chi tiết các dạng bài trong đề
              </Typography>
              <Typography
                component="span"
                sx={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#4338ca',
                  bgcolor: '#eef2ff',
                  border: '1px solid rgba(199, 210, 254, 0.85)',
                  px: 1.25,
                  py: 0.25,
                  borderRadius: 99,
                }}
              >
                {measuredSkills.length} dạng bài · {domainGroups.length} phần
              </Typography>
            </Box>
            <Typography
              variant="body2"
              sx={{
                color: '#64748b',
                fontWeight: 500,
                fontSize: { xs: '0.75rem', sm: '0.8125rem' },
                display: 'block',
                mt: 0.35,
              }}
            >
              Bấm vào từng phần bên dưới để mở popup xem chi tiết từng dạng bài — đồng bộ giữa Kết quả thi và Lịch sử làm bài.
            </Typography>
          </Box>
        </Stack>
        <Chip
          icon={<CheckCircle2 size={15} />}
          label="Đo trực tiếp từ bài thi"
          color="primary"
          variant="outlined"
          sx={{ flexShrink: 0, fontWeight: 800, bgcolor: '#ffffff', height: 30 }}
        />
      </Box>

      <Box sx={{ p: { xs: 2.5, sm: 3.5 } }}>

      {/* Spacious 4-Domain Card Strip */}
      {measuredSkills.length > 0 && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg:
                domainGroups.length >= 5
                  ? 'repeat(5, minmax(0, 1fr))'
                  : 'repeat(4, minmax(0, 1fr))',
            },
            gap: 2,
          }}
        >
          {domainGroups.map((group, index) => (
            <DomainSummaryCard
              key={group.code}
              group={group}
              index={index}
              isActive={modalDomainCode === group.code}
              onOpen={(code) => setModalDomainCode(code)}
            />
          ))}
        </Box>
      )}

      {/* Popup Modal for Selected Domain */}
      <DomainDetailModal
        open={Boolean(modalDomainCode)}
        onClose={() => setModalDomainCode(null)}
        domainGroups={domainGroups}
        activeCode={modalDomainCode}
      />

      {inferredSkills.length > 0 && (
        <Accordion
          disableGutters
          elevation={0}
          sx={{
            mt: 2.5,
            border: '3px solid',
            borderColor: 'rgba(203, 213, 225, 0.95)',
            borderRadius: '12px !important',
            boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.11)',
            '&:before': { display: 'none' },
          }}
        >
          <AccordionSummary expandIcon={<ChevronDown size={18} />}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Compass size={16} color="#4f46e5" />
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                Các dạng bài liên quan hệ thống ước lượng thêm ({inferredSkills.length} dạng bài)
              </Typography>
            </Stack>
          </AccordionSummary>
          <AccordionDetails>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1.5 }}>
              Dựa trên kết quả các mảng kiến thức bạn vừa làm, hệ thống ước lượng sơ bộ cho những dạng bài cùng chuyên đề để sắp xếp lộ trình học phù hợp.
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr)',
                  md: 'repeat(2, minmax(0, 1fr))',
                },
                gap: 1.15,
                maxHeight: 360,
                overflowY: 'auto',
                pr: 0.5,
              }}
            >
              {inferredSkills.slice(0, 60).map((sp, idx) => (
                <SkillRow key={sp.skill_id || sp.skillId || idx} sp={sp} showSubject />
              ))}
            </Box>
          </AccordionDetails>
        </Accordion>
      )}
      </Box>
    </Paper>
  );
}
