import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Box, Chip, Drawer, Paper, Typography } from '@mui/material';
import {
  Bot,
  Send,
  RefreshCw,
  X,
  Square,
  AlertCircle,
  Flag,
  Layers,
  HelpCircle,
  Check,
  CheckCircle2,
  Target,
  MessageSquare,
  Clock,
  Plus,
  Search,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  Cloud
} from 'lucide-react';
import { practiceService } from '../../services/practiceService';
import { tokenStorage } from '../../services/apiClient';
import {
  aiSessionManager,
  extractApprovedCorrection,
  formatSessionTime,
  isReportableAiMessage
} from '../../utils/aiSessionManager';
import MathText from '../common/MathText';

export default function AISocraticTutorModal({ isOpen, onClose, initialContext = null }) {
  const currentUserId = useMemo(() => {
    const user = tokenStorage.getUser();
    return user?.id || user?.userId || 'guest_student';
  }, []);

  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [rateLimitWarning, setRateLimitWarning] = useState(null);

  // Reporting interaction modal state
  const [reportingInteraction, setReportingInteraction] = useState(null);
  const [reportReason, setReportReason] = useState('revealed_direct_answer');
  const [reportNote, setReportNote] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);
  const [reportError, setReportError] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [cloudFeedbackById, setCloudFeedbackById] = useState({});

  const abortControllerRef = useRef(null);
  const chatBottomRef = useRef(null);
  const streamedTextRef = useRef('');

  // Load or initialize sessions when modal opens or initialContext changes
  useEffect(() => {
    if (!isOpen) return;

    let loaded = aiSessionManager.getSessions(currentUserId);

    // Initial context from quiz question review
    if (initialContext?.question) {
      const targetQuestionId = initialContext.questionId ? String(initialContext.questionId) : null;
      let existingSession = targetQuestionId
        ? loaded.find(s => s.questionId === targetQuestionId)
        : null;

      if (!existingSession) {
        const wrongText = initialContext.selectedWrong ? `\n> **Phương án em vừa chọn:** ${initialContext.selectedWrong}` : '';
        const contextGreeting = {
          sender: 'ai',
          text: `Chào em! Thầy thấy em đang xem lại câu hỏi thuộc chủ đề: **${initialContext.skill || 'Ôn tập ĐGNL'}**.\n\n> **Câu hỏi:** ${initialContext.question || ''}${wrongText}\n\nThầy là **Gia Sư AI**. Để giúp em nhớ bài thật kỹ, thầy sẽ gợi ý từng bước thay vì đưa đáp án sẵn. Em hãy chia sẻ với thầy: **Theo đề bài, dữ kiện nào là quan trọng nhất và vì sao em lại chọn phương án trên?**`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          topicLabel: initialContext.skill || null,
          interactionId: null
        };

        const newSess = aiSessionManager.createSession(currentUserId, {
          questionId: targetQuestionId,
          questionLatex: initialContext.question,
          skill: initialContext.skill,
          skillId: initialContext.skillId || initialContext.skill_id || null,
          selectedWrong: initialContext.selectedWrong,
          correctOption: initialContext.correctOption,
          options: initialContext.options,
          initialMessages: [contextGreeting]
        });

        loaded = [newSess, ...loaded];
        setActiveSessionId(newSess.id);
      } else {
        setActiveSessionId(existingSession.id);
      }
    } else {
      // General exploration mode
      if (loaded.length === 0) {
        const defaultGreeting = {
          sender: 'ai',
          text: 'Chào em! Thầy là **Gia Sư AI**. Thầy sẽ gợi mở từng bước dễ hiểu để em tự tìm ra cách giải và nắm chắc kiến thức.\n\nEm đang gặp khó khăn ở câu hỏi hay chủ đề nào?',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          topicLabel: null,
          interactionId: null
        };

        const freshSess = aiSessionManager.createSession(currentUserId, {
          title: 'Hỏi đáp chung với Gia sư AI',
          skill: null,
          initialMessages: [defaultGreeting]
        });
        loaded = [freshSess];
        setActiveSessionId(freshSess.id);
      } else if (!activeSessionId || !loaded.some(s => s.id === activeSessionId)) {
        setActiveSessionId(loaded[0].id);
      }
    }

    setSessions(loaded);
  }, [isOpen, initialContext, currentUserId]);

  // Sync reported & approved teacher corrections from server so students see approved edits under their chat history
  useEffect(() => {
    if (!isOpen || !currentUserId || currentUserId === 'guest_student') return;
    let isMounted = true;
    const syncStudentFeedback = async () => {
      try {
        const items = await practiceService.getMyAiTutorInteractions({ limit: 50 });
        if (!isMounted || !Array.isArray(items)) return;

        const feedbackMap = {};
        items.forEach((item) => {
          const id = item?.id ? String(item.id) : null;
          if (!id) return;
          feedbackMap[id] = {
            workflowStatus: item.workflow_status || item.workflowStatus || null,
            isReported: Boolean(item.student_reported ?? item.studentReported),
            approvedCorrection: extractApprovedCorrection(item)
          };
        });
        setCloudFeedbackById(feedbackMap);

        const synced = aiSessionManager.mergeCloudInteractions(currentUserId, items);
        if (isMounted && Array.isArray(synced)) {
          setSessions(synced);
        }
      } catch {
        // Non-blocking fallback when offline or unauthenticated
      }
    };
    syncStudentFeedback();
    return () => {
      isMounted = false;
    };
  }, [isOpen, currentUserId]);

  // Active session object
  const activeSession = useMemo(() => {
    return sessions.find(s => s.id === activeSessionId) || sessions[0] || null;
  }, [sessions, activeSessionId]);

  const messages = useMemo(() => {
    return activeSession?.messages || [];
  }, [activeSession]);

  const filteredSessions = useMemo(() => {
    if (!historySearchTerm.trim()) return sessions;
    const term = historySearchTerm.toLowerCase();
    return sessions.filter(s =>
      (s.title && s.title.toLowerCase().includes(term)) ||
      (s.skill && s.skill.toLowerCase().includes(term))
    );
  }, [sessions, historySearchTerm]);

  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen, activeSessionId]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const handleStopStream = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsTyping(false);
    }
  };

  const handleCreateNewSession = () => {
    const defaultGreeting = {
      sender: 'ai',
      text: 'Chào em! Thầy là **Gia Sư AI**. Thầy sẽ gợi mở từng bước dễ hiểu để em tự tìm ra cách giải và nắm chắc kiến thức.\n\nEm đang gặp khó khăn ở câu hỏi hay chủ đề nào?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      topicLabel: null,
      interactionId: null
    };

    const newSess = aiSessionManager.createSession(currentUserId, {
      title: 'Phiên hỏi đáp mới',
      skill: null,
      initialMessages: [defaultGreeting]
    });

    setSessions(prev => [newSess, ...prev]);
    setActiveSessionId(newSess.id);
  };

  const handleDeleteSession = (e, sessionId) => {
    e.stopPropagation();
    aiSessionManager.deleteSession(currentUserId, sessionId);

    setSessions(prev => {
      const remaining = prev.filter(s => s.id !== sessionId);
      if (activeSessionId === sessionId) {
        if (remaining.length > 0) {
          setActiveSessionId(remaining[0].id);
        } else {
          const defaultGreeting = {
            sender: 'ai',
            text: 'Chào em! Thầy là **Gia Sư AI**. Thầy sẽ gợi mở từng bước dễ hiểu để em tự tìm ra cách giải và nắm chắc kiến thức.\n\nEm đang gặp khó khăn ở câu hỏi hay chủ đề nào?',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            topicLabel: null,
            interactionId: null
          };

          const freshSess = aiSessionManager.createSession(currentUserId, {
            title: 'Phiên hỏi đáp mới',
            skill: null,
            initialMessages: [defaultGreeting]
          });
          setActiveSessionId(freshSess.id);
          return [freshSess];
        }
      }
      return remaining;
    });
  };

  const handleSendMessage = async (textToSend = null) => {
    const query = (textToSend || inputText).trim();
    if (!query || isTyping || !activeSession) return;

    setRateLimitWarning(null);

    const userMsg = {
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedWithUser = [...messages, userMsg];
    aiSessionManager.updateSessionMessages(currentUserId, activeSession.id, updatedWithUser);
    setSessions(aiSessionManager.getSessions(currentUserId));
    setInputText('');
    setIsTyping(true);

    const fallbackQuestionId = (typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : '11111111-1111-1111-1111-111111111111');
    const targetSessionId = activeSession.id;

    const aiMsgPlaceholder = {
      sender: 'ai',
      text: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      topicLabel: activeSession.skill || null,
      // Chỉ gắn interactionId khi nhận đúng UUID thật từ server (tránh 404 khi fallback)
      interactionId: null
    };

    const updatedWithPlaceholder = [...updatedWithUser, aiMsgPlaceholder];
    aiSessionManager.updateSessionMessages(currentUserId, targetSessionId, updatedWithPlaceholder);
    setSessions(aiSessionManager.getSessions(currentUserId));
    streamedTextRef.current = '';

    const updateTargetLastAiMessage = (transformMsg, { persist = false, touchUpdatedAt = false } = {}) => {
      setSessions((prev) => {
        const next = prev.map((s) => {
          if (s.id !== targetSessionId) return s;
          const msgs = s.messages.map((m, idx) =>
            idx === s.messages.length - 1 && m.sender === 'ai' ? transformMsg(m) : m
          );
          return touchUpdatedAt ? { ...s, messages: msgs, updatedAt: new Date().toISOString() } : { ...s, messages: msgs };
        });
        if (persist) aiSessionManager.saveSessions(currentUserId, next);
        return next;
      });
    };

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const isQuestionMode = Boolean(activeSession.questionLatex);
      const conversationHistory = (messages || [])
        .filter(m => m.text && m.text.trim())
        .slice(-6)
        .map(m => ({
          role: m.sender === 'user' ? 'student' : 'tutor',
          text: m.text.trim()
        }));

      await practiceService.askAiTutorStream({
        questionLatex: isQuestionMode ? activeSession.questionLatex : query,
        studentQuery: query,
        conversationHistory,
        questionId: activeSession.questionId || fallbackQuestionId,
        options: isQuestionMode ? activeSession.options : null,
        studentWrongOption: isQuestionMode ? (activeSession.selectedWrong || null) : null,
        correctOption: isQuestionMode ? (activeSession.correctOption || null) : null,
        skillId: isQuestionMode ? (activeSession.skillId || null) : null,
        signal: controller.signal,
        onInteractionId: (id) => {
          updateTargetLastAiMessage((m) => ({ ...m, interactionId: id }), { persist: true });
        },
        onToken: (token) => {
          streamedTextRef.current += token;
          const currentText = streamedTextRef.current;
          updateTargetLastAiMessage((m) => ({ ...m, text: currentText }));
        },
        onError: (err) => {
          setIsTyping(false);
          abortControllerRef.current = null;
          let fallbackErrorText = '';
          if (err.status === 429) {
            setRateLimitWarning(err.message);
            fallbackErrorText = 'Hạn mức kết nối hiện tại đang tạm thời đạt giới hạn (Tối đa 10 câu/phút). Em hãy dành chút thời gian suy ngẫm câu hỏi trước khi gửi tiếp nhé!';
          } else if (err.name !== 'AbortError') {
            fallbackErrorText = 'Thầy gặp chút gián đoạn khi kết nối máy chủ AI. Em hãy bấm thử lại hoặc kiểm tra kết nối mạng nhé!';
          }

          if (fallbackErrorText) {
            updateTargetLastAiMessage(
              (m) => (!m.text ? { ...m, text: fallbackErrorText, interactionId: null } : m),
              { persist: true }
            );
          }
        },
        onComplete: (completedFullText) => {
          setIsTyping(false);
          abortControllerRef.current = null;
          const finalText = (completedFullText || streamedTextRef.current || '').trim() ||
            'Chào em! Thầy đang lắng nghe thắc mắc của em. Em hãy chia sẻ cụ thể hơn về bài tập hoặc hướng suy luận em muốn thầy gợi mở nhé!';

          updateTargetLastAiMessage(
            (m) => ({ ...m, text: finalText }),
            { persist: true, touchUpdatedAt: true }
          );
        }
      });
    } catch {
      setIsTyping(false);
      abortControllerRef.current = null;
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportingInteraction) return;
    setReportError('');

    if (!reportingInteraction.interactionId) {
      setReportError('Tin nhắn mở đầu hoặc phản hồi dự phòng chưa có mã phiên trên máy chủ AI. Em hãy gửi câu hỏi cho Gia sư AI rồi báo cáo câu trả lời tương ứng nhé.');
      return;
    }

    try {
      setIsSubmittingReport(true);
      await practiceService.reportAiTutorInteraction({
        interactionId: reportingInteraction.interactionId,
        reason: `${reportReason}: ${reportNote}`.trim(),
        studentId: currentUserId
      });
      setSessions((prev) => {
        const next = prev.map((s) => {
          if (s.id !== activeSession?.id) return s;
          return {
            ...s,
            messages: (s.messages || []).map((m) =>
              m.interactionId === reportingInteraction.interactionId ? { ...m, isReported: true } : m
            )
          };
        });
        aiSessionManager.saveSessions(currentUserId, next);
        return next;
      });
      setReportSuccess(true);
      setTimeout(() => {
        setReportSuccess(false);
        setReportError('');
        setReportingInteraction(null);
        setReportNote('');
      }, 1500);
    } catch (err) {
      setReportError(err?.message || 'Không thể gửi báo cáo lên máy chủ. Vui lòng thử lại.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const quickPrompts = activeSession?.questionLatex ? [
    'Vì sao phương án em chọn lại chưa chính xác?',
    'Gợi ý giúp em bước lập luận đầu tiên',
    'Em chưa hiểu công thức áp dụng cho câu này'
  ] : [
    'Thầy gợi mở giúp em hướng tư duy bài này với ạ',
    'Em đang phân vân giữa phương án A và phương án B',
    'Em chưa biết bắt đầu từ dữ kiện nào của đề bài'
  ];

  // Helper: Ghim một câu hỏi (từ nút Hỏi Gia sư AI hoặc Kéo-Thả) vào Sổ tay AI
  const attachQuestionToNotebook = (ctx) => {
    const qText = ctx?.question || ctx?.questionContent || ctx?.content || '';
    if (!qText) return;
    const skillLabel = ctx?.skill || ctx?.skillName || ctx?.topic || 'Ôn tập ĐGNL';
    const wrongChoice = ctx?.selectedWrong || ctx?.studentWrongOption || ctx?.studentChoice || undefined;
    const correctChoice = ctx?.correctOption || ctx?.correctChoice || undefined;
    const targetQuestionId = ctx?.questionId ? String(ctx.questionId) : null;

    let loaded = aiSessionManager.getSessions(currentUserId);
    let existingSession = targetQuestionId
      ? loaded.find((s) => s.questionId === targetQuestionId)
      : null;

    if (!existingSession) {
      const wrongText = wrongChoice ? `\n> **Phương án em vừa chọn:** ${wrongChoice}` : '';
      const contextGreeting = {
        sender: 'ai',
        text: `Chào em! Thầy đã ghim câu hỏi thuộc chủ đề **${skillLabel}** vào Sổ tay AI.\n\n> **Câu hỏi:** ${qText}${wrongText}\n\nĐể giúp em nhớ bài thật kỹ, thầy sẽ gợi ý từng bước thay vì đưa đáp án sẵn. Em hãy cho thầy biết: **Dữ kiện nào trong đề là quan trọng nhất theo em?**`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        topicLabel: skillLabel,
        interactionId: null
      };

      const newSess = aiSessionManager.createSession(currentUserId, {
        questionId: targetQuestionId,
        questionLatex: qText,
        skill: skillLabel,
        skillId: ctx?.skillId || ctx?.skill_id || null,
        selectedWrong: wrongChoice,
        correctOption: correctChoice,
        options: ctx?.options,
        initialMessages: [contextGreeting]
      });

      loaded = [newSess, ...loaded];
      setSessions(loaded);
      setActiveSessionId(newSess.id);
    } else {
      setSessions(loaded);
      setActiveSessionId(existingSession.id);
    }
  };

  const handleDropQuestion = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    try {
      const rawJson = e.dataTransfer.getData('application/x-veval-question');
      if (rawJson) {
        const parsed = JSON.parse(rawJson);
        attachQuestionToNotebook(parsed);
        return;
      }
      const plainText = e.dataTransfer.getData('text/plain');
      if (plainText && plainText.trim()) {
        attachQuestionToNotebook({ question: plainText.trim(), skill: 'Phân tích câu hỏi vừa kéo vào' });
      }
    } catch {
      // ignore malformed drop
    }
  };

  if (!isOpen) return null;

  return (
    <Drawer
      anchor="right"
      variant="persistent"
      open={isOpen}
      slotProps={{
        paper: {
          onDragOver: (e) => { e.preventDefault(); setIsDragOver(true); },
          onDragLeave: (e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsDragOver(false);
            }
          },
          onDrop: handleDropQuestion,
          sx: {
            width: isHistoryOpen ? { xs: '100vw', md: '50vw' } : { xs: '100vw', md: '34vw' },
            maxWidth: { xs: '100vw', md: '50vw' },
            zIndex: 1300,
            boxShadow: '-12px 0 36px -8px rgba(15, 23, 42, 0.25)',
            borderLeft: isDragOver ? '3px dashed #4f46e5' : '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            transition: 'width 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
          },
        },
      }}
    >
      <div className="relative w-full h-full bg-white flex overflow-hidden">
        {isDragOver && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              zIndex: 40,
              bgcolor: 'rgba(79,70,229,0.12)',
              backdropFilter: 'blur(2px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              p: 3,
              pointerEvents: 'none',
            }}
          >
            <Paper elevation={6} sx={{ p: 3, borderRadius: 3, textAlign: 'center', border: '2px dashed #4f46e5' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'primary.main' }}>
                Thả câu hỏi vào đây để Gia sư AI phân tích ngay!
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Không cần sao chép — Sổ tay AI sẽ tự ghim đề bài và hướng dẫn từng bước.
              </Typography>
            </Paper>
          </Box>
        )}

        {/* Left History Drawer (Always mounted for smooth open & close animation) */}
        <aside
          className={`h-full bg-slate-50 flex flex-col shrink-0 overflow-hidden transition-[width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isHistoryOpen
              ? 'w-56 md:w-[16vw] opacity-100 border-r border-slate-200/90'
              : 'w-0 opacity-0 border-r-0 pointer-events-none'
          }`}
        >
          <div className="w-56 md:w-[16vw] h-full flex flex-col shrink-0">
            {/* Top Drawer Controls */}
            <div className="p-3 border-b border-slate-200/80 space-y-2">
              <button
                onClick={handleCreateNewSession}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-2xl shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Bắt đầu phiên hỏi mới</span>
              </button>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={historySearchTerm}
                  onChange={(e) => setHistorySearchTerm(e.target.value)}
                  placeholder="Tìm theo chủ đề, câu hỏi..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Sessions List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {filteredSessions.length === 0 ? (
                <div className="p-6 text-center text-slate-400 space-y-2">
                  <MessageSquare className="w-8 h-8 mx-auto opacity-40 text-slate-400" />
                  <p className="text-xs">Không tìm thấy phiên hỏi nào.</p>
                </div>
              ) : (
                filteredSessions.map((s) => {
                  const isActive = s.id === activeSession?.id;
                  const msgCount = s.messages?.length || 0;
                  return (
                    <div
                      key={s.id}
                      onClick={() => setActiveSessionId(s.id)}
                      className={`group relative p-2.5 rounded-2xl transition-all cursor-pointer border ${
                        isActive
                          ? 'bg-white border-blue-500 shadow-xs ring-1 ring-blue-500/20'
                          : 'bg-white/60 hover:bg-white border-slate-200/70 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <h4 className={`text-xs font-bold truncate flex-1 ${isActive ? 'text-blue-900' : 'text-slate-700'}`}>
                          {s.title}
                        </h4>
                        <button
                          onClick={(e) => handleDeleteSession(e, s.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-600 text-slate-400 rounded-md transition-all cursor-pointer shrink-0"
                          title="Xóa phiên hỏi này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400 gap-1">
                        <span className="truncate max-w-[120px] font-semibold text-slate-500">
                          {s.skill || 'Tự do'}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {s.isSynced && (
                            <span title="Đã đồng bộ máy chủ">
                              <Cloud className="w-3 h-3 text-emerald-500" />
                            </span>
                          )}
                          <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded-md font-bold">
                            {msgCount} tin
                          </span>
                          <span>{formatSessionTime(s.updatedAt || s.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>

        {/* Right Fixed-Width Column: Header + Chat Workspace (Never resizes or reflows when toggling History) */}
        <div className="flex-1 md:w-[34vw] md:flex-none flex flex-col h-full min-w-0 overflow-hidden">
          {/* Modal Top Header */}
          <div className="p-3.5 sm:p-4 border-b border-slate-800 bg-gradient-to-r from-slate-950 via-blue-950 to-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              {/* Toggle History Drawer Button */}
              <button
                onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                className="p-2 bg-white/10 hover:bg-white/20 text-cyan-200 rounded-xl transition-all cursor-pointer flex items-center justify-center shrink-0"
                title={isHistoryOpen ? 'Thu gọn lịch sử' : 'Mở lịch sử phiên hỏi'}
              >
                {isHistoryOpen ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                    Gia Sư AI
                  </h2>
                  {activeSession?.skill && (
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-cyan-300 border border-cyan-400/30 text-[10px] font-bold truncate max-w-[160px]">
                      {activeSession.skill}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-300 font-medium truncate">
                  {activeSession?.title || 'Hướng dẫn tư duy phản biện từng bước • Không đưa sẵn đáp án'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={handleCreateNewSession}
                className="hidden sm:flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Phiên Mới</span>
              </button>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-full transition-all cursor-pointer"
                title="Đóng khung chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Right Main Chat Panel */}
          <main className="flex-1 flex flex-col justify-between bg-slate-50/30 overflow-hidden min-h-0">

            {/* Context Sticky Banner if active session is linked to an exam question */}
            {activeSession?.questionLatex && (
              <div className="mx-3 sm:mx-4 mt-3 sm:mt-4 p-3 bg-indigo-50/80 border border-indigo-200 rounded-2xl flex items-start justify-between gap-3 shadow-2xs shrink-0">
                <div className="space-y-1 text-xs min-w-0">
                  <div className="flex items-center gap-1.5 font-extrabold text-indigo-950">
                    <Target className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Đang hỗ trợ câu hỏi bài tập:</span>
                  </div>
                  <div className="text-slate-700 line-clamp-2 font-medium">
                    <MathText text={activeSession.questionLatex} />
                  </div>
                  {activeSession.selectedWrong && (
                    <div className="text-[11px] text-rose-700 font-bold flex items-center gap-1.5 pt-0.5">
                      <span>Phương án em đã chọn:</span>
                      <span className="bg-white px-2 py-0.5 rounded-md border border-rose-200 text-rose-800 font-bold">
                        <MathText text={String(activeSession.selectedWrong)} />
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Rate Limit Warning Banner */}
            {rateLimitWarning && (
              <div className="m-3 sm:m-4 p-3 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-xs font-semibold flex items-start gap-2.5 shadow-2xs shrink-0">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1">{rateLimitWarning}</div>
              </div>
            )}

            {/* Chat Stream Messages */}
            <div className="flex-1 p-3 sm:p-5 overflow-y-auto space-y-4">
              {messages.map((m, idx) => {
                const isAI = m.sender === 'ai';
                const serverFeedback = m.interactionId ? cloudFeedbackById[String(m.interactionId)] : null;
                const approvedCorrection = serverFeedback?.approvedCorrection || m.approvedCorrection || null;
                const effectiveWorkflow = serverFeedback?.workflowStatus || m.workflowStatus || null;
                const isUnderReview =
                  (Boolean(m.isReported) || serverFeedback?.isReported) &&
                  !approvedCorrection &&
                  (effectiveWorkflow === 'PENDING_TEACHER_REVIEW' ||
                    effectiveWorkflow === 'PENDING_MANAGER_REVIEW' ||
                    effectiveWorkflow === 'REJECTED_RETURN_TO_TEACHER');

                return (
                  <div key={idx} className={`flex flex-col ${isAI ? 'items-start' : 'items-end'}`}>
                    <div className="flex items-start gap-2.5 max-w-[94%] sm:max-w-[85%]">
                      <div className={`p-3.5 sm:p-4 rounded-2xl text-xs sm:text-sm font-medium leading-relaxed ${
                        isAI
                          ? 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-none shadow-xs'
                          : 'bg-blue-600 text-white rounded-tr-none shadow-xs'
                      }`}>
                        {isAI ? (
                          <div className="space-y-2">
                            <MathText text={m.text || '...'} />

                            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                              {m.topicLabel ? (
                                <span className="flex items-center gap-1 font-bold text-blue-600">
                                  <Layers className="w-3 h-3 text-blue-500" />
                                  <span>{m.topicLabel}</span>
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-slate-400">
                                  <HelpCircle className="w-3 h-3 text-slate-400" />
                                  <span>Hướng dẫn giải bài từng bước</span>
                                </span>
                              )}

                              {(() => {
                                const isStreamingCurrentMsg = isTyping && idx === messages.length - 1;
                                const canReport = isReportableAiMessage(m) && !isStreamingCurrentMsg;
                                const isDisabled = Boolean(m.isReported || serverFeedback?.isReported) || !canReport;
                                const reportTitle = (m.isReported || serverFeedback?.isReported)
                                  ? 'Đã gửi báo cáo cho Giáo viên phụ trách'
                                  : isStreamingCurrentMsg
                                    ? 'Đang nhận phản hồi từ máy chủ AI...'
                                    : canReport
                                      ? 'Góp ý nếu câu trả lời của AI chưa chính xác hoặc khó hiểu'
                                      : 'Tin nhắn mở đầu hoặc phản hồi dự phòng chưa có mã phiên máy chủ AI';

                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isDisabled) return;
                                      setReportError('');
                                      setReportSuccess(false);
                                      setReportingInteraction(m);
                                    }}
                                    disabled={isDisabled}
                                    className={`flex items-center gap-1 transition-colors ${
                                      (m.isReported || serverFeedback?.isReported)
                                        ? 'text-rose-600 font-bold cursor-default'
                                        : canReport
                                          ? 'text-slate-400 hover:text-rose-600 cursor-pointer'
                                          : 'text-slate-300 cursor-not-allowed opacity-70'
                                    }`}
                                    title={reportTitle}
                                  >
                                    <Flag className="w-3 h-3" />
                                    <span>{(m.isReported || serverFeedback?.isReported) ? 'Đã báo cáo' : 'Góp ý'}</span>
                                  </button>
                                );
                              })()}
                            </div>
                          </div>
                        ) : (
                          <div>{m.text}</div>
                        )}
                      </div>
                    </div>

                    {isAI && isUnderReview && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800 max-w-[94%] sm:max-w-[85%]">
                        <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>Giảng viên &amp; Quản lý Học vụ đang xem xét chỉnh sửa phản hồi này cho em.</span>
                      </div>
                    )}

                    {isAI && approvedCorrection && (
                      <div className="mt-2 p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-xs text-slate-800 space-y-2 max-w-[94%] sm:max-w-[85%] shadow-2xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-emerald-200/80">
                          <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-900">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Nội dung chỉnh sửa đã được duyệt</span>
                          </span>
                          <span className="text-[10px] font-bold text-emerald-700 bg-white/80 px-2 py-0.5 rounded-full border border-emerald-200">
                            {approvedCorrection.teacherName}
                            {approvedCorrection.approvedAt
                              ? ` · ${new Date(approvedCorrection.approvedAt).toLocaleDateString('vi-VN')}`
                              : ''}
                          </span>
                        </div>

                        {approvedCorrection.goldenSolution && (
                          <div className="space-y-1">
                            <p className="text-[11px] font-bold text-emerald-900">Hướng dẫn chuẩn hóa:</p>
                            <div className="p-2.5 rounded-xl bg-white border border-emerald-200/80 text-xs text-slate-900 leading-relaxed">
                              <MathText text={approvedCorrection.goldenSolution} />
                            </div>
                          </div>
                        )}

                        {approvedCorrection.socraticSteps?.length > 0 && (
                          <div className="space-y-1">
                            <p className="text-[11px] font-bold text-emerald-900">Các bước gợi mở chuẩn:</p>
                            <ol className="list-decimal list-inside space-y-0.5 text-[11.5px] text-slate-800 bg-white/80 p-2.5 rounded-xl border border-emerald-100">
                              {approvedCorrection.socraticSteps.map((step, sIdx) => (
                                <li key={sIdx}>
                                  <MathText text={step} />
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}

                        {approvedCorrection.teacherNotes && (
                          <p className="text-[11.5px] text-slate-700 leading-relaxed">
                            <strong className="text-emerald-900">Nhận xét từ Giảng viên:</strong>{' '}
                            {approvedCorrection.teacherNotes}
                          </p>
                        )}

                        {(approvedCorrection.trapName || approvedCorrection.trapExplanation) && (
                          <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-[11px] text-amber-950 space-y-0.5">
                            {approvedCorrection.trapName && (
                              <p className="font-bold">Lưu ý bẫy hay gặp: {approvedCorrection.trapName}</p>
                            )}
                            {approvedCorrection.trapExplanation && <p>{approvedCorrection.trapExplanation}</p>}
                            {approvedCorrection.trapSocraticHint && (
                              <p className="italic text-amber-900">Gợi ý: {approvedCorrection.trapSocraticHint}</p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <span className="text-[10px] text-slate-400 mt-1 px-1">{m.timestamp}</span>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-center justify-between p-3 rounded-2xl bg-white border border-blue-200 text-xs font-semibold shadow-xs max-w-md">
                  <div className="flex items-center gap-2 text-blue-600">
                    <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                    <span>Gia sư AI đang phân tích & gợi mở từng bước...</span>
                  </div>
                  <button
                    onClick={handleStopStream}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-bold transition-all cursor-pointer"
                  >
                    <Square className="w-3 h-3 fill-red-600" />
                    <span>Dừng</span>
                  </button>
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* Quick Prompts */}
            <div className="px-3 sm:px-4 py-2 border-t border-slate-100 bg-white flex flex-wrap gap-1.5 shrink-0">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(p)}
                  disabled={isTyping}
                  className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 text-[11px] font-medium transition-all cursor-pointer disabled:opacity-50 truncate"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }} className="p-3 sm:p-4 bg-white border-t border-slate-200/80 shrink-0">
              <div className="relative">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Nhập thắc mắc hoặc hướng giải của bạn..."
                  disabled={isTyping}
                  className="w-full pl-4 pr-12 py-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isTyping || !inputText.trim()}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>

          </main>
        </div>

      </div>

      {/* Report Modal */}
      {reportingInteraction && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600 font-extrabold text-sm">
                <Flag className="w-4 h-4" />
                <span>Góp Ý Chất Lượng Câu Trả Lời Của AI</span>
              </div>
              <button
                onClick={() => setReportingInteraction(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Ý kiến của bạn sẽ được gửi trực tiếp đến Hội đồng Học thuật Mentor để tinh chỉnh phản hồi của Gia sư AI.
            </p>

            <form onSubmit={handleSubmitReport} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Lý do báo cáo:</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="revealed_direct_answer">AI vô tình tiết lộ đáp án trực tiếp (Mất tính gợi mở)</option>
                  <option value="hallucination">AI cung cấp thông tin sai lệch / Ảo giác kiến thức</option>
                  <option value="confusing_guidance">Gợi ý khó hiểu hoặc không bám sát đề bài</option>
                  <option value="other">Lý do khác</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Ghi chú chi tiết (nếu có):</label>
                <textarea
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder="Ví dụ: AI nói thẳng đáp án là B ở dòng thứ 2..."
                  rows={3}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {reportError && (
                <div className="p-2.5 bg-rose-50 text-rose-800 border border-rose-200 rounded-xl text-xs font-semibold flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{reportError}</span>
                </div>
              )}

              {reportSuccess && (
                <div className="p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Đã gửi báo cáo thành công! Giáo viên phụ trách sẽ kiểm tra và gửi Quản lý duyệt.</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportingInteraction(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-600 font-bold text-xs rounded-xl hover:bg-slate-200 transition-all cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingReport ? 'Đang gửi...' : 'Gửi Báo Cáo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </Drawer>
  );
}
