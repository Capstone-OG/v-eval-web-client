import test from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../src/services/apiClient.js';
import { practiceService } from '../src/services/practiceService.js';
import {
  extractWorksheetQuestions,
  formatCompactGroupLabel,
  formatCompactWorksheetTitle,
  gradeWorksheetSubmission,
  resolveWorksheetLevelOption
} from '../src/utils/assignedWorksheet.js';

test('compact worksheet title and group label helpers strip verbose prefixes cleanly', () => {
  assert.equal(
    formatCompactGroupLabel('Nhóm 03 - Bàn trọng tâm: Bài toán tối ưu'),
    'Nhóm 03'
  );
  assert.equal(
    formatCompactWorksheetTitle('Phiếu bài tập vi mô: Củng cố Đọc hiểu Suy luận (Mức Trung bình)'),
    'Đọc hiểu Suy luận (Mức Trung bình)'
  );
});

test('resolveWorksheetLevelOption resolves BASIC, MEDIUM, ADVANCED Bloom brackets', () => {
  assert.deepEqual(
    { min: resolveWorksheetLevelOption('BASIC').minBloomLevel, max: resolveWorksheetLevelOption('BASIC').maxBloomLevel },
    { min: 1, max: 2 }
  );
  assert.deepEqual(
    { min: resolveWorksheetLevelOption('MEDIUM').minBloomLevel, max: resolveWorksheetLevelOption('MEDIUM').maxBloomLevel },
    { min: 1, max: 3 }
  );
  assert.deepEqual(
    { min: resolveWorksheetLevelOption('ADVANCED').minBloomLevel, max: resolveWorksheetLevelOption('ADVANCED').maxBloomLevel },
    { min: 2, max: 4 }
  );
});

test('extractWorksheetQuestions combines reading passages and single questions in order and grades accurately', () => {
  const detail = {
    examId: '11111111-1111-1111-1111-111111111111',
    title: 'Phiếu Đọc hiểu Suy luận',
    passages: [
      {
        passageId: 'p1',
        content: 'Đoạn trích văn học...',
        questions: [
          {
            questionId: 'q2',
            questionNumber: 2,
            content: 'Câu 2 suy luận?',
            options: { A: 'Đáp A', B: 'Đáp B', C: 'Đáp C', D: 'Đáp D' },
            correctOption: 'B',
            explanation: 'Giải thích B',
            suggestedSkillName: 'Đọc hiểu Suy luận',
            difficultyLevel: 2
          }
        ]
      }
    ],
    singleQuestions: [
      {
        questionId: 'q1',
        questionNumber: 1,
        content: 'Câu 1 đơn?',
        options: { A: 'A1', B: 'B1', C: 'C1', D: 'D1' },
        correctOption: 'A',
        explanation: 'Giải thích A',
        suggestedSkillName: 'Nhận biết ngữ nghĩa',
        difficultyLevel: 1
      }
    ]
  };

  const questions = extractWorksheetQuestions(detail);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].questionId, 'q1');
  assert.equal(questions[0].passageContent, '');
  assert.equal(questions[1].questionId, 'q2');
  assert.equal(questions[1].passageContent, 'Đoạn trích văn học...');

  // Exact snake_case payload produced by Content_Service GetMockExamById (MockExamDetailDto)
  const snakeDetail = {
    exam_id: '8da9bd7b-aa7c-4906-8b99-21bda2d2e139',
    title: 'Phiếu toán tối ưu',
    duration_minutes: 10,
    total_questions: 2,
    passages: [
      {
        passage_id: 'p2',
        content: 'Đoạn ngữ liệu snake_case',
        image_url: 'https://cdn.example.com/fig.png',
        questions: [
          {
            question_id: 'sq2',
            question_number: 2,
            content: 'Câu hỏi đọc hiểu',
            options: { A: 'Opt A', B: 'Opt B', C: 'Opt C', D: 'Opt D' },
            correct_option: 'D',
            explanation: 'Vì D đúng',
            suggested_skill_name: 'Đọc hiểu',
            difficulty_level: 3,
            skill_id: 'sk-2'
          }
        ]
      }
    ],
    single_questions: [
      {
        question_id: 'sq1',
        question_number: 1,
        content: 'Tìm GTLN của hàm số',
        options: { A: '1', B: '2', C: '3', D: '4' },
        correct_option: 'C',
        explanation: 'Tại x = 1',
        suggested_skill_name: 'Bài toán tối ưu thực tiễn',
        difficulty_level: 2,
        skill_id: 'sk-1'
      }
    ]
  };
  const snakeQuestions = extractWorksheetQuestions(snakeDetail);
  assert.equal(snakeQuestions.length, 2);
  assert.equal(snakeQuestions[0].questionId, 'sq1');
  assert.equal(snakeQuestions[0].correctOption, 'C');
  assert.equal(snakeQuestions[0].skillName, 'Bài toán tối ưu thực tiễn');
  assert.equal(snakeQuestions[1].questionId, 'sq2');
  assert.equal(snakeQuestions[1].passageImageUrl, 'https://cdn.example.com/fig.png');
  assert.equal(snakeQuestions[1].difficultyLevel, 3);

  const graded = gradeWorksheetSubmission(questions, { q1: 'A', q2: 'C' });
  assert.equal(graded.correctCount, 1);
  assert.equal(graded.totalQuestions, 2);
  assert.equal(graded.scorePct, 50);
  assert.equal(graded.gradedItems[0].isCorrect, true);
  assert.equal(graded.gradedItems[1].isCorrect, false);
});

test('practiceService exposes getStudentMicroWorksheets and forwards Bloom levels in assignGroupWorksheet', async () => {
  const origGet = apiClient.get;
  const origPost = apiClient.post;
  const calls = [];

  apiClient.get = async (url) => {
    calls.push({ method: 'GET', url });
    return { data: [{ groupId: 'g1', assignedWorksheetId: 'e1' }] };
  };
  apiClient.post = async (url, body) => {
    calls.push({ method: 'POST', url, body });
    return { data: { assignedWorksheetId: 'e1' } };
  };

  try {
    const list = await practiceService.getStudentMicroWorksheets('3fa85f64-5717-4562-b3fc-2c963f66afa6');
    assert.equal(list.length, 1);
    assert.equal(list[0].assignedWorksheetId, 'e1');

    await practiceService.assignGroupWorksheet(
      '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      '4ba85f64-5717-4562-b3fc-2c963f66afa7',
      null,
      'Phiếu Đọc hiểu (Mức Trung bình)',
      { questionCount: 5, minBloomLevel: 1, maxBloomLevel: 3 }
    );

    assert.equal(calls[0].url, '/api/practice/classes/student/3fa85f64-5717-4562-b3fc-2c963f66afa6/micro-worksheets');
    assert.equal(calls[1].body.minBloomLevel, 1);
    assert.equal(calls[1].body.maxBloomLevel, 3);
    assert.equal(calls[1].body.questionCount, 5);
  } finally {
    apiClient.get = origGet;
    apiClient.post = origPost;
  }
});

test('practiceService exposes moveMicroGroupMember and remedial schedule APIs and rejects non-GUID worksheet groupId', async () => {
  const origGet = apiClient.get;
  const origPost = apiClient.post;
  const calls = [];

  apiClient.get = async (url, cfg) => {
    calls.push({ method: 'GET', url, cfg });
    return { data: [{ groupId: 'g1', sessionDate: '2026-12-08' }] };
  };
  apiClient.post = async (url, body) => {
    calls.push({ method: 'POST', url, body });
    return { data: [{ groupId: 'g2' }] };
  };

  try {
    await assert.rejects(
      () => practiceService.assignGroupWorksheet('3fa85f64-5717-4562-b3fc-2c963f66afa6', 'GRP-math-01', null, 'Test'),
      /chưa được lưu/
    );

    await practiceService.moveMicroGroupMember(
      '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222'
    );
    await practiceService.scheduleMicroGroupRemedial(
      '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      '22222222-2222-4222-8222-222222222222',
      { sessionDate: '2026-12-08', slotNo: 3, format: 'ONLINE' }
    );
    const teacherSessions = await practiceService.getTeacherRemedialSessions(
      '33333333-3333-4333-8333-333333333333',
      '3fa85f64-5717-4562-b3fc-2c963f66afa6'
    );
    const studentSessions = await practiceService.getStudentRemedialSessions(
      '11111111-1111-4111-8111-111111111111'
    );

    assert.equal(calls[0].url, '/api/practice/classes/3fa85f64-5717-4562-b3fc-2c963f66afa6/micro-groups/move-member');
    assert.equal(calls[1].url, '/api/practice/classes/3fa85f64-5717-4562-b3fc-2c963f66afa6/micro-groups/22222222-2222-4222-8222-222222222222/schedule');
    assert.equal(teacherSessions.length, 1);
    assert.equal(studentSessions.length, 1);
  } finally {
    apiClient.get = origGet;
    apiClient.post = origPost;
  }
});

test('practiceService routes overrideTutorExemplar and addTutorNovelTrap through RBAC-protected practice endpoints', async () => {
  const origPost = apiClient.post;
  const calls = [];
  apiClient.post = async (url, body) => {
    calls.push({ url, body });
    return { data: { message: 'OK' } };
  };

  try {
    await practiceService.overrideTutorExemplar({
      interactionId: '11111111-1111-4111-8111-111111111111',
      archetypePatternId: '22222222-2222-4222-8222-222222222222',
      questionLatex: '$x^2 = 1$',
      goldenSolution: 'Bước 1: Giải phương trình $x = \\pm 1$',
      correctOption: 'A',
      explanationSteps: ['Bước 1']
    });
    await practiceService.addTutorNovelTrap({
      interactionId: '11111111-1111-4111-8111-111111111111',
      archetypePatternId: null,
      trapCode: 'TRAP_SIGN',
      trapName: 'Nhầm dấu',
      wrongOption: 'B',
      misconceptionExplanation: 'Quên nghiệm âm',
      socraticHint: 'Thử lại giá trị $x = -1$ xem sao?'
    });

    assert.equal(
      calls[0].url,
      '/api/practice/ai-tutor/interactions/11111111-1111-4111-8111-111111111111/override-exemplar'
    );
    assert.equal(calls[0].body.archetypePatternId, '22222222-2222-4222-8222-222222222222');
    assert.equal(
      calls[1].url,
      '/api/practice/ai-tutor/interactions/11111111-1111-4111-8111-111111111111/add-trap'
    );
    assert.equal(calls[1].body.archetypePatternId, null);
  } finally {
    apiClient.post = origPost;
  }
});
