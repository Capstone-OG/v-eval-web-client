import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import CurriculumStudioEditor from './DirectorCurriculumStudioEditor.jsx';
import ExamDatabaseModal from './DirectorExamDatabaseModal.jsx';
import { ExamImageLightbox } from './DirectorExamMediaLightbox.jsx';
import ExamNodePickerModal from './DirectorExamNodePickerModal.jsx';
import ExamBlueprintDrawer from './DirectorExamBlueprintDrawer.jsx';
import { useToast } from '../../../context/ToastContext.jsx';
import {
  applyExamStudioQuestionUpdate,
  buildExamStudioPattern,
  formatSubjectLabel
} from '../../../utils/examParserUtils.js';

/**
 * ExamSharedModals — Renders the common modals/overlays across all 3 Exam pages
 */
export default function DirectorExamSharedModals({
  controller,
  isReadOnly = false,
  onJumpToQuestion,
  onFilterByChapter,
  onSelectExamFromModal
}) {
  const { toast } = useToast();
  const {
    currentExam,
    dbExams,
    dbLoading,
    busyExamId,
    dbModalOpen,
    setDbModalOpen,
    loadingExamDetail,
    lightboxImage,
    setLightboxImage,
    blueprintOpen,
    setBlueprintOpen,
    blueprintStats,
    classifyingNodes,
    nodePickerState,
    setNodePickerState,
    bloomTargetSkillNode,
    setBloomTargetSkillNode,
    curriculumDomains,
    flatCurriculumNodes,
    confirmDialog,
    setConfirmDialog,
    fullStudioTarget,
    setFullStudioTarget,
    fetchDatabaseExams,
    handleLoadExamFromDb,
    handlePublishExam,
    requestDeleteExam,
    handleRunLocalAutoMap,
    handleRunAiNodeClassification,
    handleUpdateQuestion
  } = controller;

  return (
    <>
      {/* Loading Detail Overlay */}
      {loadingExamDetail && (
        <div className="fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="rounded-2xl bg-white border border-[#E7E5DF] shadow-xl px-6 py-5 flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-[#1E3A5F] animate-spin" />
            <span className="text-sm font-bold text-slate-800">Đang tải cấu trúc đề thi từ Database...</span>
          </div>
        </div>
      )}

      {/* Database Quick Switcher Modal */}
      <ExamDatabaseModal
        isOpen={dbModalOpen}
        onClose={() => setDbModalOpen(false)}
        exams={dbExams}
        loading={dbLoading}
        activeExamId={currentExam?.examId}
        busyExamId={busyExamId}
        onRefresh={fetchDatabaseExams}
        onSelectExam={(examSummary) => {
          if (onSelectExamFromModal) {
            onSelectExamFromModal(examSummary);
          } else {
            handleLoadExamFromDb(examSummary);
          }
        }}
        onPublishExam={handlePublishExam}
        onDeleteExam={requestDeleteExam}
      />

      {/* Full-Screen Image Lightbox */}
      <ExamImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />

      {/* Exam Specification Blueprint Matrix Modal */}
      <ExamBlueprintDrawer
        isOpen={blueprintOpen}
        examTitle={currentExam?.title}
        blueprint={blueprintStats}
        classifyingAi={classifyingNodes}
        onRunAutoMap={isReadOnly ? undefined : () => handleRunLocalAutoMap(true)}
        onRunAiClassify={isReadOnly ? undefined : handleRunAiNodeClassification}
        onJumpToQuestion={(num) => {
          setBlueprintOpen(false);
          onJumpToQuestion?.(num);
        }}
        onFilterByChapter={(chapName) => {
          setBlueprintOpen(false);
          onFilterByChapter?.(chapName);
        }}
        onClose={() => setBlueprintOpen(false)}
      />

      {/* Shared 4-Tier Cascading Curriculum Node Picker Modal */}
      <ExamNodePickerModal
        key={
          nodePickerState?.mode === 'question'
            ? nodePickerState.question?.localId
            : nodePickerState?.mode || 'picker'
        }
        isOpen={Boolean(nodePickerState)}
        question={
          nodePickerState?.mode === 'question'
            ? nodePickerState.question
            : {
                questionNumber: 'AI',
                content: 'Chọn Kỹ năng / Dạng bài để AI sinh câu hỏi theo 6 mức độ Bloom (L1 – L6)',
                curriculumNode: bloomTargetSkillNode
              }
        }
        passageContent={nodePickerState?.passageContent || ''}
        examSubjectCode={currentExam?.subjectCode || 'GENERAL'}
        curriculumDomains={curriculumDomains}
        flatNodes={flatCurriculumNodes}
        onSelectNode={(pickedNode) => {
          if (nodePickerState?.mode === 'bloom-skill') {
            setBloomTargetSkillNode(pickedNode);
            toast.success(`Đã chọn Skill "${pickedNode.patternName || pickedNode.lessonName}" để sinh câu Bloom!`);
            setNodePickerState(null);
            return;
          }
          if (nodePickerState?.question) {
            handleUpdateQuestion(
              nodePickerState.question.localId,
              nodePickerState.parentPassageLocalId,
              (q) => ({
                ...q,
                suggestedSkillName: pickedNode.patternName || pickedNode.lessonName || q.suggestedSkillName,
                curriculumNode: pickedNode
              })
            );
            toast.success(
              `Đã gắn Câu ${nodePickerState.question.questionNumber} vào "${pickedNode.chapterName || pickedNode.lessonName}"!`
            );
          }
          setNodePickerState(null);
        }}
        onClearNode={
          nodePickerState?.mode === 'question'
            ? () => {
                if (!nodePickerState?.question) return;
                handleUpdateQuestion(
                  nodePickerState.question.localId,
                  nodePickerState.parentPassageLocalId,
                  (q) => ({ ...q, curriculumNode: null })
                );
                toast.info(`Đã gỡ liên kết Node của Câu ${nodePickerState.question.questionNumber}.`);
                setNodePickerState(null);
              }
            : null
        }
        onClose={() => setNodePickerState(null)}
      />

      {/* In-App Confirmation Dialog */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-[65] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDialog(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E7E5DF] shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900">{confirmDialog.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{confirmDialog.message}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                {confirmDialog.confirmLabel || 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen 838-Item Word/Excel & 3D MathLab Studio Editor Bridge */}
      {fullStudioTarget?.question && currentExam && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
          <CurriculumStudioEditor
            mode="exam"
            pattern={buildExamStudioPattern(fullStudioTarget.question, currentExam)}
            domain={{
              name: formatSubjectLabel(currentExam.subjectCode),
              code: currentExam.subjectCode || 'MATH'
            }}
            chapter={{ name: currentExam.title || 'Đề thi thực tế' }}
            lesson={{ name: `Câu ${fullStudioTarget.question.questionNumber}` }}
            onClose={() => setFullStudioTarget(null)}
            onSaveSuccess={(updated) => {
              if (updated) {
                handleUpdateQuestion(
                  fullStudioTarget.question.localId,
                  fullStudioTarget.parentPassageLocalId,
                  (q) => applyExamStudioQuestionUpdate(q, updated)
                );
              }
              setFullStudioTarget(null);
            }}
          />
        </div>
      )}
    </>
  );
}
