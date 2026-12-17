import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  ChevronRight,
  Flag,
  Loader2,
  ShieldAlert,
  SkipForward,
  SmilePlus,
  X,
} from 'lucide-react';
import type { ChatMessage, ChatPhase, MatchInfo, ServerStats } from '../types/chat';

interface ChatWorkspaceProps {
  phase: ChatPhase;
  wsConnected: boolean;
  stats: ServerStats | null;
  matchInfo: MatchInfo | null;
  messages: ChatMessage[];
  isPeerTyping: boolean;
  hasActionedPeer: 'blocked' | 'reported' | null;
  errorBanner: string | null;
  maskWarning: string | null;
  onDismissMaskWarning: () => void;
  onCancelSearch: () => void;
  onSendMessage: (text: string) => boolean;
  onSendTyping: (isTyping: boolean) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onNextStranger: () => void;
  onLeaveToLobby: () => void;
  onBlockStranger: () => void;
  onSubmitReport: (reason: string, details: string) => void;
}

const REPORT_REASONS = [
  'Harassment or abusive language',
  'Spam, scam, or promotional links',
  'Suspected underage user (under 18)',
  'Inappropriate or explicit content',
];

const QUICK_REACTIONS = ['Bhalo laglo', 'Haha', 'Agree'];

export function ChatWorkspace({
  phase,
  wsConnected,
  stats,
  matchInfo,
  messages,
  isPeerTyping,
  hasActionedPeer,
  errorBanner,
  maskWarning,
  onDismissMaskWarning,
  onCancelSearch,
  onSendMessage,
  onSendTyping,
  onToggleReaction,
  onNextStranger,
  onLeaveToLobby,
  onBlockStranger,
  onSubmitReport,
}: ChatWorkspaceProps) {
  const [draft, setDraft] = useState('');
  const [confirmNext, setConfirmNext] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [openPickerForId, setOpenPickerForId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const isTypingRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isPeerTyping]);

  useEffect(() => {
    if (phase === 'chatting') {
      setConfirmNext(false);
      setOpenPickerForId(null);
      textareaRef.current?.focus();
    }
  }, [phase, matchInfo?.roomId]);

  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !reportOpen) {
        if (openPickerForId) {
          setOpenPickerForId(null);
          return;
        }
        if (phase === 'chatting') {
          if (confirmNext) {
            onNextStranger();
            setConfirmNext(false);
          } else {
            setConfirmNext(true);
          }
        } else if (phase === 'ended') {
          onNextStranger();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmNext, onNextStranger, openPickerForId, phase, reportOpen]);

  const emitTypingStop = () => {
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onSendTyping(false);
    }
  };

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (phase !== 'chatting') return;

    if (!isTypingRef.current && val.trim().length > 0) {
      isTypingRef.current = true;
      onSendTyping(true);
    }

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }

    if (val.trim().length === 0) {
      emitTypingStop();
    } else {
      typingTimeoutRef.current = window.setTimeout(() => {
        emitTypingStop();
      }, 1500);
    }
  };

  const sendCurrentDraft = () => {
    if (phase !== 'chatting') return;
    const text = draft.trim();
    if (!text) return;
    if (onSendMessage(text)) {
      setDraft('');
      emitTypingStop();
      setConfirmNext(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendCurrentDraft();
  };

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendCurrentDraft();
    }
  };

  const handleNextClick = () => {
    if (phase === 'ended') {
      onNextStranger();
      return;
    }
    if (!confirmNext) {
      setConfirmNext(true);
      return;
    }
    setConfirmNext(false);
    onNextStranger();
  };

  const handleReportSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitReport(reportReason, reportDetails);
    setReportOpen(false);
    setReportDetails('');
  };

  const isLiveReady = wsConnected && stats !== null;

  if (phase === 'searching') {
    return (
      <main className="mx-auto max-w-xl w-full px-4 sm:px-6 py-12">
        <div className="rounded-3xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-8 sm:p-10 text-center space-y-6 shadow-lg">
          <div className="w-16 h-16 rounded-2xl bg-[#E4572E] text-white inline-flex items-center justify-center mx-auto">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#1E2428] dark:text-[#FFF6EE]">
              Looking for a stranger...
            </h1>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7]">
              Pairing you with the next available person online.
            </p>
          </div>

          <div className="text-xs font-mono tabular-nums text-[#5C534B] dark:text-[#A8B0B7]">
            {isLiveReady
              ? `${stats.onlineCount} online · ${stats.waitingCount} in matchmaking queue`
              : 'Connecting...'}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onCancelSearch}
              className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 text-sm font-semibold rounded-full border border-[#DFC9B5] dark:border-[#343E46] bg-white dark:bg-[#2A3238] text-[#1E2428] dark:text-[#FFF6EE] hover:border-[#E4572E] transition-colors cursor-pointer"
            >
              Cancel Search
            </button>
          </div>
        </div>
      </main>
    );
  }

  const isLiveConnected = phase === 'chatting' && wsConnected;
  const canModerate = (phase === 'chatting' || phase === 'ended') && hasActionedPeer === null;

  return (
    <main className="mx-auto max-w-3xl w-full px-2 sm:px-6 py-2 sm:py-5 flex flex-col h-[calc(100dvh-73px)] min-h-0">
      <div className="flex flex-col flex-1 min-h-0 rounded-3xl border border-[#2C353C] bg-[#1E2428] text-[#FFF6EE] overflow-hidden shadow-lg">
        {/* Charcoal Chat Header Matching Mockup */}
        <div className="px-3 sm:px-5 py-3 border-b border-white/10 bg-[#1E2428] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-xl bg-[#E4572E] text-white font-display font-bold text-lg inline-flex items-center justify-center shrink-0"
            >
              ?
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-[#FFF6EE] truncate">
                Anonymous Stranger
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-[#A3ACB3] whitespace-nowrap">
                <span className="hidden sm:inline">Anonymous · text only ·</span>
                <span
                  className={`font-semibold ${
                    isLiveConnected ? 'text-emerald-400' : 'text-[#A3ACB3]'
                  }`}
                >
                  {phase === 'chatting'
                    ? wsConnected
                      ? 'Connected'
                      : 'Reconnecting...'
                    : 'Disconnected'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              disabled={!canModerate}
              onClick={onBlockStranger}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 sm:px-4 py-2 text-xs font-semibold rounded-full bg-[#2E363D] hover:bg-red-900/70 text-[#FFF6EE] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>{hasActionedPeer === 'blocked' ? 'Blocked' : 'Block'}</span>
            </button>

            <button
              type="button"
              disabled={!canModerate}
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 sm:px-4 py-2 text-xs font-semibold rounded-full bg-[#E4572E] hover:bg-[#cf4922] text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{hasActionedPeer === 'reported' ? 'Reported' : 'Report'}</span>
            </button>
          </div>
        </div>

        {errorBanner && (
          <div
            role="alert"
            className="border-b border-red-800/70 bg-red-950/60 px-4 py-2.5 text-xs text-red-200 shrink-0"
          >
            {errorBanner}
          </div>
        )}

        {maskWarning && (
          <div
            role="status"
            className="border-b border-amber-700/60 bg-amber-950/60 px-4 py-2 text-xs text-amber-200 flex items-center justify-between gap-2 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{maskWarning}</span>
            </div>
            <button
              type="button"
              onClick={onDismissMaskWarning}
              aria-label="Dismiss safety warning"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -my-2 -mr-2 text-amber-300 hover:opacity-75 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Deep Charcoal Message Stream */}
        <div className="flex-1 overflow-y-auto bg-[#161A1E] px-3 sm:px-6 py-4 space-y-4">
          <div className="text-center">
            <span className="text-[11px] font-semibold tracking-[0.22em] text-[#8D969E] uppercase">
              Today
            </span>
          </div>

          {messages.map((msg) => {
            if (msg.sender === 'system') {
              return (
                <div key={msg.id} className="py-1 text-center">
                  <span className="inline-block rounded-full border border-white/10 bg-[#22292F] px-4 py-1.5 text-xs text-[#C9D1D9]">
                    {msg.text}
                  </span>
                </div>
              );
            }

            const isMe = msg.sender === 'me';
            const timeStr = new Date(msg.timestamp).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            });
            const reactionEntries = Object.entries(msg.reactions ?? {});

            return (
              <div
                key={msg.id}
                className={`group flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`flex items-end gap-2 max-w-[85%] sm:max-w-[74%] ${
                    isMe ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isMe
                        ? 'bg-[#E4572E] text-white rounded-br-sm'
                        : 'bg-[#FFF6EE] text-[#1E2428] rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {phase === 'chatting' && (
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenPickerForId((prev) => (prev === msg.id ? null : msg.id))
                        }
                        aria-label="React to message"
                        className="p-1.5 rounded-lg text-[#8D969E] hover:text-[#FFF6EE] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      >
                        <SmilePlus className="w-4 h-4" />
                      </button>

                      {openPickerForId === msg.id && (
                        <div
                          className={`absolute bottom-8 z-20 flex items-center gap-1 rounded-xl border border-[#2C353C] bg-[#1E2428] p-1 shadow-md ${
                            isMe ? 'right-0' : 'left-0'
                          }`}
                        >
                          {QUICK_REACTIONS.map((label) => (
                            <button
                              key={label}
                              type="button"
                              onClick={() => {
                                onToggleReaction(msg.id, label);
                                setOpenPickerForId(null);
                              }}
                              className="px-2.5 py-1 text-xs font-medium rounded-lg hover:bg-[#2C353C] text-[#FFF6EE] whitespace-nowrap transition-colors cursor-pointer"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#8D969E]">
                  <span>{isMe ? 'You' : 'Stranger'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{timeStr}</span>
                  {isMe && msg.masked && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-amber-400">Masked for safety</span>
                    </>
                  )}
                  {isMe && msg.seen && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-emerald-400">Seen</span>
                    </>
                  )}
                </div>

                {reactionEntries.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {reactionEntries.map(([label, info]) => (
                      <button
                        key={label}
                        type="button"
                        disabled={phase !== 'chatting'}
                        onClick={() => onToggleReaction(msg.id, label)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                          info.mine
                            ? 'border-[#E4572E] bg-[#E4572E]/20 text-[#FFF6EE]'
                            : 'border-[#2C353C] bg-[#1E2428] text-[#C9D1D9] hover:border-[#495560]'
                        }`}
                      >
                        <span>{label}</span>
                        <span>{info.count}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isPeerTyping && phase === 'chatting' && (
            <div
              role="status"
              aria-label="Stranger is typing"
              className="flex items-center gap-2 text-xs text-[#9FA6AD] pt-1"
            >
              <span>Stranger is typing...</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-full bg-[#9FA6AD] animate-bounce motion-reduce:animate-none" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#9FA6AD] animate-bounce [animation-delay:150ms] motion-reduce:animate-none" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#9FA6AD] animate-bounce [animation-delay:300ms] motion-reduce:animate-none" />
              </span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Cream Composer Dock Matching Mockup (360px & Keyboard Safe) */}
        {phase === 'chatting' ? (
          <form
            onSubmit={handleFormSubmit}
            className="bg-[#FFF6EE] text-[#1E2428] p-3 sm:p-4 rounded-t-3xl space-y-2.5 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <textarea
                ref={textareaRef}
                rows={1}
                maxLength={2000}
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                onKeyDown={handleTextareaKeyDown}
                placeholder="Type your message..."
                className="flex-1 min-w-0 resize-none rounded-full bg-[#EFE4DA] px-4 py-2.5 min-h-[44px] max-h-28 text-sm text-[#1E2428] placeholder:text-[#7A6F66] focus:outline-none focus:ring-2 focus:ring-[#E4572E]/50"
              />

              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send message"
                className="inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#E4572E] hover:bg-[#cf4922] text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleNextClick}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-full bg-[#1E2428] hover:bg-[#2A3238] text-[#FFF6EE] transition-colors whitespace-nowrap cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
              <span>{confirmNext ? 'Confirm Next Stranger?' : 'Next Stranger'}</span>
            </button>
          </form>
        ) : (
          <div className="bg-[#FFF6EE] text-[#1E2428] p-3.5 sm:p-4 rounded-t-3xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
            <p className="text-xs sm:text-sm text-[#5C534B]">
              Messages from this conversation have been cleared. You can still Block or Report
              above.
            </p>
            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onLeaveToLobby}
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-xs font-semibold rounded-full border border-[#DFC9B5] bg-white hover:bg-[#FFFBF7] text-[#1E2428] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Return to Lobby
              </button>
              <button
                type="button"
                onClick={onNextStranger}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-full bg-[#E4572E] hover:bg-[#cf4922] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Next Stranger</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Report & Block Modal */}
      {reportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-6 space-y-5 text-[#1E2428] dark:text-[#FFF6EE]">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-[#E4572E] shrink-0" />
                <h2 id="report-modal-title" className="font-display text-lg font-bold">
                  Report &amp; Block Stranger
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report dialog"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mt-2 -mr-2 text-[#5C534B] dark:text-[#9FA6AD] hover:text-[#1E2428] dark:hover:text-[#FFF6EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              Submitting a report blocks this person from matching with you again and sends only the
              last 10 messages for safety moderation.
            </p>

            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div className="space-y-2">
                {REPORT_REASONS.map((reason) => (
                  <label key={reason} className="flex items-center gap-2.5 text-sm cursor-pointer">
                    <input
                      type="radio"
                      name="report-reason"
                      checked={reportReason === reason}
                      onChange={() => setReportReason(reason)}
                      className="accent-[#E4572E]"
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="report-details" className="block text-xs font-semibold">
                  Additional Context (Optional)
                </label>
                <textarea
                  id="report-details"
                  rows={2}
                  maxLength={400}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe what happened..."
                  className="w-full rounded-2xl border border-[#DFC9B5] dark:border-[#343E46] bg-white dark:bg-[#161A1E] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E4572E]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-full border border-[#DFC9B5] dark:border-[#343E46] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 text-xs font-semibold rounded-full bg-[#E4572E] hover:bg-[#cf4922] text-white cursor-pointer"
                >
                  Submit Report &amp; Block
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
