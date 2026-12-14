const ROLE_SUB_TABS = {
  student: ['mock', 'adaptive-practice', 'foundation-knowledge', 'mistake-notebook', 'quiz-practice', 'live'],
  parent: ['history', 'roadmap', 'schedule'],
  teacher: ['teacher_heatmap', 'proctoring', 'analytics', 'textbook-ingest', 'textbook-studio', 'exam-ingest', 'exam-studio'],
  manager: ['training_reports'],
  director: ['history', 'roadmap_approval', 'training_reports'],
  admin: [],
};

export function resolvePortalTab(role, tab, menu = []) {
  if (!Object.hasOwn(ROLE_SUB_TABS, role)) return 'dashboard';
  if (tab === 'settings' || menu.some((entry) => entry.id === tab) || ROLE_SUB_TABS[role].includes(tab)) return tab;
  return 'dashboard';
}
