/**
 * Shared HTML5 Drag-and-Drop helper for dragging any practice/review question card
 * into the AISocraticTutorModal drawer.
 */
export function makeQuestionDragProps(payload = {}) {
  const cleanText = payload.question || payload.questionContent || payload.content || '';
  return {
    draggable: true,
    onDragStart: (e) => {
      const normalized = {
        questionId: payload.questionId ?? payload.id ?? null,
        skill: payload.skill || payload.skillName || payload.topic || 'Ôn tập ĐGNL',
        skillId: payload.skillId || payload.skill_id || null,
        question: cleanText,
        options: Array.isArray(payload.options) ? payload.options : undefined,
        selectedWrong: payload.selectedWrong || undefined,
        correctOption: payload.correctOption || undefined,
      };
      e.dataTransfer.setData('application/x-veval-question', JSON.stringify(normalized));
      e.dataTransfer.setData('text/plain', cleanText);
      e.dataTransfer.effectAllowed = 'copy';
    },
    title: 'Kéo thả câu hỏi này sang khung Gia sư AI để phân tích từng bước',
  };
}
