import ConnectedRoadmapPage from './ConnectedRoadmapPage.jsx';

export default function StudentRoadmapWorkspace({
  viewMode = 'map',
  initialNodeId = null,
  dagFocus = null,
  onOpenPlarNode,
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
      dagFocus={dagFocus}
      onOpenPlarNode={onOpenPlarNode}
      onBackToRoadmap={onBackToRoadmap}
      onNavigateDiagnostic={onNavigateDiagnostic}
      onNavigateDashboard={onNavigateDashboard}
      onNavigateTuition={onNavigateTuition}
      onOpenAiTutorWithContext={onOpenAiTutorWithContext}
    />
  );
}
