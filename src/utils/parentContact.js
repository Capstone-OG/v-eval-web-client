export function linkedParentContact(parent) {
  const relation = parent?.parentRelation || parent?.relationship || '';
  return {
    parentRelation: ['father', 'mother', 'guardian'].includes(relation) ? relation : '',
    parentName: parent?.fullName || '',
    parentPhone: parent?.phone || '',
    parentEmail: parent?.email || ''
  };
}

