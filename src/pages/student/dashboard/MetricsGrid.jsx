import StudentSummaryCards from './StudentSummaryCards';

export default function MetricsGrid({
  studentDashboard,
  currentUser = null,
  onOpenRadar,
  onOpenDAG,
  onOpenZPD,
  onOpenAnalytics
}) {
  return (
    <StudentSummaryCards
      data={studentDashboard || {}}
      currentUser={currentUser}
      onOpenRadar={onOpenRadar}
      onOpenDAG={onOpenDAG}
      onOpenZPD={onOpenZPD}
      onOpenAnalytics={onOpenAnalytics}
    />
  );
}
