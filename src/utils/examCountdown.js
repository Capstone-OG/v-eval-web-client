// Resolves upcoming exam countdown strictly from real Backend records (AcademicTerms, Course/Profile dates).

export function formatExamDate(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function computeDaysLeft(targetDate, now = new Date()) {
  if (!targetDate) return null;
  const target = targetDate instanceof Date ? targetDate : new Date(targetDate);
  if (Number.isNaN(target.getTime())) return null;
  const diff = target.getTime() - now.getTime();
  return Math.ceil(diff / 86400000);
}

/**
 * Resolves the upcoming term/exam milestone from real DB sources only.
 * Returns null if no real date exists in DB (never fabricates hardcoded exam dates).
 */
export function resolveUpcomingExam(
  terms = [],
  studentDash = null,
  user = null,
  now = new Date()
) {
  // 1. Explicit target exam date set on student profile/dashboard
  const explicitDate = studentDash?.targetExamDate || studentDash?.examDate || user?.examDate;
  if (explicitDate) {
    const d = new Date(explicitDate);
    if (!Number.isNaN(d.getTime()) && d.getTime() >= now.getTime() - 86400000) {
      return {
        name: studentDash?.targetExamName || 'Kỳ thi Mục tiêu',
        date: d,
        formattedDate: formatExamDate(d),
        daysLeft: computeDaysLeft(d, now),
        type: 'custom',
        round: 1,
        description: 'Ngày thi do bạn / học sinh tự thiết lập theo kế hoạch học tập cá nhân.',
      };
    }
  }

  // 2. Active or upcoming Academic Term from Backend CSDL
  if (Array.isArray(terms) && terms.length > 0) {
    const upcomingTerms = terms
      .map((t) => ({
        ...t,
        targetDate: new Date(t.endDate || t.startDate),
      }))
      .filter((t) => !Number.isNaN(t.targetDate.getTime()) && t.targetDate >= now)
      .sort((a, b) => a.targetDate - b.targetDate);

    if (upcomingTerms.length > 0) {
      const t = upcomingTerms[0];
      return {
        name: t.name || t.code || 'Học kỳ Khảo thí',
        date: t.targetDate,
        formattedDate: formatExamDate(t.targetDate),
        daysLeft: computeDaysLeft(t.targetDate, now),
        type: 'academic_term',
        termCode: t.code,
        academicYear: t.academicYear,
        description: `Học kỳ ${t.academicYear || `${now.getFullYear()}-${now.getFullYear() + 1}`} - Hệ thống tổ chức lớp học và kiểm định năng lực.`,
      };
    }
  }

  // 3. Enrolled course end date from real Outcome / Dashboard context
  const courseEndDate = studentDash?.activeCourseEndDate;
  if (courseEndDate) {
    const d = new Date(courseEndDate);
    if (!Number.isNaN(d.getTime()) && d.getTime() >= now.getTime() - 86400000) {
      return {
        name: 'Đợt thi kết thúc khóa',
        date: d,
        formattedDate: formatExamDate(d),
        daysLeft: computeDaysLeft(d, now),
        type: 'course_end',
        round: 1,
        description: 'Mốc kết thúc khóa luyện thi ĐGNL hiện tại.',
      };
    }
  }

  return null;
}

