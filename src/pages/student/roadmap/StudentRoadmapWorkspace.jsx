import ConnectedRoadmapPage from './ConnectedRoadmapPage';

export default function StudentRoadmapWorkspace({
  viewMode = 'map',
  initialNodeId = null,
  initialQuickStudySkill = null,
  dagFocus = null,
  onOpenPlarNode,
  onOpenQuickStudySkill,
  onBackToRoadmap,
  onNavigateDiagnostic,
  onNavigateDashboard,
  onNavigateTuition,
  onOpenAiTutorWithContext
}) {
  return (
    <ConnectedRoadmapPage
      viewMode={viewMode}
      initialNodeId={initialNodeId}
      initialQuickStudySkill={initialQuickStudySkill}
      dagFocus={dagFocus}
      onOpenPlarNode={onOpenPlarNode}
      onOpenQuickStudySkill={onOpenQuickStudySkill}
      onBackToRoadmap={onBackToRoadmap}
      onNavigateDiagnostic={onNavigateDiagnostic}
      onNavigateDashboard={onNavigateDashboard}
      onNavigateTuition={onNavigateTuition}
      onOpenAiTutorWithContext={onOpenAiTutorWithContext}
    />
  );
}
