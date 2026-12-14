import { lazy } from 'react';

const loaders = {
  student: () => import('./student/index.js'),
  parent: () => import('./parent/index.js'),
  teacher: () => import('./teacher/index.js'),
  manager: () => import('./manager/index.js'),
  director: () => import('./director/index.js'),
  admin: () => import('./admin/index.js'),
};

const exportsByRole = {
  student: ["AccountSettingsPage","HeroBanner","DiagnosticOnboardingCard","MetricsGrid","StudentParentLinkCard","LearningAnalyticsView","StudentScheduleView","DiagnosticAssessmentPage","StudentHistoryPage","StudentExamOutcomeCard","StudentRoadmapWorkspace","StudentMockExamPage","StudentFoundationKnowledgeView","TuitionPaymentView","MockAssessmentPage","ScorePredictionPanel","MistakeNotebookSM2View","StudentWorksheetsSection"],
  parent: ["AccountSettingsPage","ParentDashboardView","ParentChildResultsView","ParentEarlyWarningsAndTeacherView","TuitionPaymentView","SubmissionHistoryView","CurriculumExplorerView","StudentScheduleView"],
  teacher: ["AccountSettingsPage","TeacherDashboardView","TeacherPortalView","TeacherScheduleView","TeacherSubmissionHistoryView","RoadmapApprovalStudioView","AiTutorModerationView","TextbookStandardView","ExamBankView","CurriculumExplorerView"],
  manager: ["AccountSettingsPage","AcademicManagerDashboardView","RoadmapApprovalStudioView","AiTutorModerationView","PostExamOutcomeReportPanel"],
  director: ["AccountSettingsPage","CampusManagerDashboardView","PostExamOutcomeReportPanel","DirectorCurriculumDagView","CurriculumExplorerView","TextbookStandardView","TextbookIngestView","TextbookStudioView","ExamBankView","ExamIngestView","ExamStudioView","AiTutorModerationView","RoadmapApprovalStudioView","TeacherDashboardView","TeacherSubmissionHistoryView","AccountProvisioningView"],
  admin: ["AccountSettingsPage","AdminWorkspace","CampusManagerDashboardView","AccountProvisioningView","PostExamOutcomeReportPanel"],
};

export const ROLE_PAGES = Object.fromEntries(
  Object.entries(exportsByRole).map(([role, names]) => [
    role,
    Object.fromEntries(names.map((name) => [
      name,
      lazy(() => loaders[role]().then((pages) => {
        if (!pages[name]) throw new Error(`Missing page export: ${role}/${name}`);
        return { default: pages[name] };
      })),
    ])),
  ]),
);
