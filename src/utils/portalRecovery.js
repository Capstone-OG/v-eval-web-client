export function savePortalLocation(storage, user, role, tab, nodeId) {
  const uid = user?.userId || user?.id || user?.studentId;
  if (!uid) return;
  try {
    if (tab) storage.setItem(`veval_active_tab_${role}_${uid}`, tab);
    if (nodeId !== undefined) {
      if (nodeId) storage.setItem(`veval_plar_node_${uid}`, nodeId);
      else storage.removeItem(`veval_plar_node_${uid}`);
    }
  } catch {
    // Navigation remains usable when session storage is unavailable.
  }
}
