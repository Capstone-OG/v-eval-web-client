import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClassDetailAnalytics,
  getRiskMeta,
  getSessionStatusMeta
} from '../src/utils/managerClassDetail.js';

test('buildClassDetailAnalytics sorts students by risk and separates unassessed students cleanly', () => {
  const analytics = buildClassDetailAnalytics({
    cls: {
      classId: 'cls-1',
      name: 'Khoa học Tự nhiên – Cơ bản 01',
      maxCapacity: 20,
      studentCount: 3,
      domainMasteries: [
        { domainCode: 'DOM_NAT_SCI', domainName: 'Khoa học Tự nhiên', averagePlt: 0.48 }
      ]
    },
    heatmap: {
      rows: [
        {
          studentId: 'stu-safe',
          studentName: 'Trần An',
          riskStatus: 'SAFE',
          skillCells: [{ skillId: 'sk1', plt: 0.84 }, { skillId: 'sk2', plt: 0.78 }]
        },
        {
          studentId: 'stu-unassessed',
          studentName: 'Lê Mới',
          riskStatus: 'SAFE',
          thetaScore: 0.5,
          skillCells: []
        },
        {
          studentId: 'stu-risk',
          studentName: 'Nguyễn Bảo',
          riskStatus: 'HIGH_RISK',
          skillCells: [{ skillId: 'sk1', plt: 0.25 }, { skillId: 'sk2', plt: 0.35 }]
        }
      ],
      columns: [
        { skillId: 'sk1', skillName: 'Động lực học', domainCode: 'DOM_NAT_SCI', classAveragePlt: 0.42, alertStatus: 'CRITICAL_RED', isBimodal: true },
        { skillId: 'sk2', skillName: 'Hóa hữu cơ', domainCode: 'DOM_NAT_SCI', classAveragePlt: 0.65, alertStatus: 'SAFE_GREEN', isBimodal: false }
      ],
      pedagogicalAlerts: [
        { skillId: 'sk1', skillName: 'Động lực học', domainCode: 'DOM_NAT_SCI', strugglingCount: 8, strugglingRate: 0.44, averagePlt: 0.42, alertLevel: 'CRITICAL_RED', suggestedAction: 'Chia nhóm kèm riêng' }
      ]
    },
    studentsDirectory: [
      { id: 'stu-risk', email: 'bao@veval.edu.vn' }
    ],
    sessions: [
      { sessionId: 's1', sessionNo: 1, sessionDate: '2026-12-10', dayOfWeekLabel: 'T5', startTime: '07:30:00', endTime: '09:30:00', room: 'P.107', status: 'COMPLETED' },
      { sessionId: 's2', sessionNo: 2, sessionDate: '2026-12-15', dayOfWeekLabel: 'T3', startTime: '07:30:00', endTime: '09:30:00', room: 'P.107', status: 'SCHEDULED', isSubstituteTeacher: true },
      { sessionId: 's3', sessionNo: 3, sessionDate: '2026-12-18', dayOfWeekLabel: 'T6', startTime: '07:30:00', endTime: '09:30:00', room: 'P.107', status: 'CANCELLED' }
    ],
    microGroups: [
      {
        groupId: 'g1',
        groupName: 'Nhóm Động lực học',
        focusArea: 'Lực & Định luật Newton',
        assignedWorksheetTitle: 'Phiếu ôn Newton cơ bản',
        memberCount: 2,
        members: [{ studentId: 'stu-risk', name: 'Nguyễn Bảo', focusMastery: 0.25 }]
      }
    ],
    todayIso: '2026-12-14'
  });

  assert.equal(analytics.enrolledCount, 3);
  assert.equal(analytics.occupancyPct, 15);
  assert.equal(analytics.classAvgMasteryPct, 56);
  assert.deepEqual(analytics.riskCounts, { high: 1, medium: 0, safe: 1, unassessed: 1 });
  assert.equal(analytics.students[0].studentId, 'stu-risk');
  assert.equal(analytics.students[0].email, 'bao@veval.edu.vn');
  assert.equal(analytics.students[0].weakSkillCount, 2);
  assert.equal(analytics.students[2].studentId, 'stu-unassessed');
  assert.equal(analytics.students[2].hasSkillData, false);
  assert.equal(analytics.students[2].avgMasteryPct, null);
  assert.equal(analytics.weakSkills[0].skillName, 'Động lực học');
  assert.equal(analytics.weakSkills[0].isBimodal, true);
  assert.equal(analytics.sessionStats.completed, 1);
  assert.equal(analytics.sessionStats.scheduled, 1);
  assert.equal(analytics.sessionStats.cancelled, 1);
  assert.equal(analytics.sessionStats.substituteCount, 1);
  assert.equal(analytics.sessionStats.completionPct, 50);
  assert.equal(analytics.sessionStats.nextSession?.sessionId, 's2');
  assert.equal(analytics.microGroups.length, 1);
  assert.equal(analytics.microGroups[0].members[0].masteryPct, 25);
});

test('getRiskMeta and getSessionStatusMeta map statuses cleanly', () => {
  assert.equal(getRiskMeta('SAFE', false).code, 'UNASSESSED');
  assert.equal(getRiskMeta('HIGH_RISK', true).label, 'Nguy cơ cao');
  assert.equal(getSessionStatusMeta('COMPLETED').label, 'Đã hoàn thành');
  assert.equal(getSessionStatusMeta('CANCELLED').label, 'Đã hủy');
  assert.equal(getSessionStatusMeta('SCHEDULED').label, 'Sắp diễn ra');
});

