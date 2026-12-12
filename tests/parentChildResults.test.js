import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildParentRadarChartItems,
  buildParentRoadmapStages
} from '../src/utils/parentChildResults.js';

test('buildParentRadarChartItems shortens long vertex labels while keeping full domain names and ranking roles', () => {
  const items = buildParentRadarChartItems({
    radarCompetency: [
      { domainCode: 'DOM_LANG', domainName: 'Sử dụng Ngôn ngữ (Việt - Anh)', studentScore: 52, targetScore: 72 },
      { domainCode: 'DOM_MATH', domainName: 'Toán học, Tư duy Logic & Phân tích số liệu', studentScore: 46, targetScore: 77 },
      { domainCode: 'DOM_NAT_SCI', domainName: 'Giải quyết vấn đề – Khoa học Tự nhiên', studentScore: 40, targetScore: 72 },
      { domainCode: 'DOM_SOC_SCI', domainName: 'Giải quyết vấn đề – Khoa học Xã hội', studentScore: 43, targetScore: 70 }
    ]
  });

  assert.equal(items.length, 4);
  assert.equal(items[1].shortLabel, 'Toán & Logic');
  assert.equal(items[2].shortLabel, 'Khoa học Tự nhiên');
  assert.equal(items[3].shortLabel, 'Khoa học Xã hội');
  assert.equal(items[1].fullName, 'Toán học, Tư duy Logic & Phân tích số liệu');
  assert.equal(items[0].highlightRole, 'STRONGEST');
  assert.equal(items[2].highlightRole, 'PRIORITY');
  assert.equal(items[2].gap, 32);
});

test('buildParentRoadmapStages parses dynamic domain stages and non-pruned nested skill nodes', () => {
  const stages = buildParentRoadmapStages({
    stages: [
      {
        domainCode: 'DOM_LANG',
        domainName: 'Sử dụng Ngôn ngữ',
        totalNodes: 2,
        completedNodes: 1,
        nodes: [
          { nodeId: 'n1', skillName: 'Đọc hiểu văn bản', subjectName: 'Ngữ văn', status: 'COMPLETED', masteryPlt: 0.92, isPruned: false },
          { nodeId: 'n2', skillName: 'Ngữ pháp tiếng Việt', subjectName: 'Ngữ văn', status: 'IN_PROGRESS', masteryPlt: 0.45, isPruned: false },
          { nodeId: 'n3', skillName: 'Đã lược bỏ', status: 'LOCKED', masteryPlt: 0.9, isPruned: true }
        ]
      }
    ]
  });

  assert.equal(stages.length, 1);
  assert.equal(stages[0].progress, 50);
  assert.equal(stages[0].status, 'IN_PROGRESS');
  assert.equal(stages[0].skills.length, 2);
  assert.equal(stages[0].skills[0].masteryPct, 92);
});

