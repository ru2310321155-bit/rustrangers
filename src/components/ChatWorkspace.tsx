import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  Flag,
  Loader2,
  Send,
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
      <main className="mx-auto max-w-3xl w-full px-4 sm:px-6 py-14">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-8 sm:p-10 text-center space-y-6">
          <Loader2 className="w-8 h-8 text-orange-700 dark:text-orange-500 animate-spin mx-auto" />

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              Looking for a stranger...
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Pairing you with the next available person online.
            </p>
          </div>

          <div className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
            {isLiveReady
              ? `${stats.onlineCount} online · ${stats.waitingCount} in matchmaking queue`
              : 'Connecting...'}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onCancelSearch}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 text-sm font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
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
    <main className="mx-auto max-w-4xl w-full px-2 sm:px-6 py-2 sm:py-6 flex flex-col h-[calc(100dvh-73px)] min-h-0">
      <div className="flex flex-col flex-1 min-h-0 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#11151d] overflow-hidden shadow-sm">
        {/* Header Bar */}
        <div className="px-3 sm:px-5 py-2.5 sm:py-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131822] flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                isLiveConnected ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-600'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-zinc-900 dark:text-zinc-50 truncate">
                Stranger Chat
              </h1>
              <span
                className={`block text-[11px] font-semibold whitespace-nowrap ${
                  isLiveConnected
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-zinc-500 dark:text-zinc-400'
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              disabled={!canModerate}
              onClick={onBlockStranger}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-700 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>{hasActionedPeer === 'blocked' ? 'Blocked' : 'Block'}</span>
            </button>

            <button
              type="button"
              disabled={!canModerate}
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:text-red-700 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{hasActionedPeer === 'reported' ? 'Reported' : 'Report'}</span>
            </button>
          </div>
        </div>

        {errorBanner && (
          <div
            role="alert"
            className="border-b border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs text-red-800 dark:text-red-200 shrink-0"
          >
            {errorBanner}
          </div>
        )}

        {maskWarning && (
          <div
            role="status"
            className="border-b border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <span>{maskWarning}</span>
            </div>
            <button
              type="button"
              onClick={onDismissMaskWarning}
              aria-label="Dismiss safety warning"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -my-2 -mr-2 text-amber-800 dark:text-amber-300 hover:opacity-75 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto bg-[#faf9f7] dark:bg-[#0e121a] px-3 sm:px-6 py-4 sm:py-5 space-y-5">
          {messages.map((msg) => {
            if (msg.sender === 'system') {
              return (
                <div key={msg.id} className="py-1 text-center">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">{msg.text}</span>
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
                  className={`flex items-end gap-2 max-w-[85%] sm:max-w-[72%] ${
                    isMe ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isMe
                        ? 'bg-orange-700 dark:bg-orange-600 text-white'
                        : 'bg-white dark:bg-[#1e2636] text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800'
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
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      >
                        <SmilePlus className="w-4 h-4" />
                      </button>

                      {openPickerForId === msg.id && (
                        <div
                          className={`absolute bottom-8 z-20 flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#181e29] p-1 shadow-md ${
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
                              className="px-2.5 py-1 text-xs font-medium rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 whitespace-nowrap transition-colors cursor-pointer"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>{isMe ? 'You' : 'Stranger'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{timeStr}</span>
                  {isMe && msg.masked && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-amber-700 dark:text-amber-400">
                        Masked for safety
                      </span>
                    </>
                  )}
                  {isMe && msg.seen && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Seen
                      </span>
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
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                          info.mine
                            ? 'border-orange-700/50 dark:border-orange-500/60 bg-orange-50 dark:bg-orange-950/40 text-zinc-900 dark:text-zinc-100'
                            : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#1a2130] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-600'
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
              className="flex flex-col items-start"
            >
              <div className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-3 bg-white dark:bg-[#1e2636] border border-zinc-200 dark:border-zinc-800">
                <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-400 animate-bounce motion-reduce:animate-none" />
                <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-400 animate-bounce [animation-delay:150ms] motion-reduce:animate-none" />
                <span className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-400 animate-bounce [animation-delay:300ms] motion-reduce:animate-none" />
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span>Stranger</span>
                <span aria-hidden="true">·</span>
                <span>typing</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Composer & Action Bar (360px safe) */}
        {phase === 'chatting' ? (
          <form
            onSubmit={handleFormSubmit}
            className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131822] p-3 sm:p-4 space-y-2.5 sm:space-y-3 shrink-0"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={2000}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder="Type a message..."
              className="w-full resize-none rounded-xl border border-zinc-200 dark:border-zinc-700 bg-[#faf9f7] dark:bg-[#1d2432] px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-orange-700 dark:focus:border-orange-500 max-h-32"
            />

            <div className="flex items-center justify-between gap-2 sm:gap-4">
              <button
                type="button"
                onClick={handleNextClick}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-3 sm:px-4 py-2 text-xs font-semibold rounded-lg bg-[#8f1d1d] hover:bg-[#751616] dark:bg-[#7f1d1d] dark:hover:bg-[#991b1b] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>{confirmNext ? 'Confirm Next?' : 'Next Stranger'}</span>
              </button>

              <span className="hidden sm:inline text-xs text-zinc-500 dark:text-zinc-400">
                Connected anonymously
              </span>

              <button
                type="submit"
                disabled={!draft.trim()}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] px-4 sm:px-5 py-2 text-xs font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131822] p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Messages from this conversation have been cleared. You can still Block or Report
              above.
            </p>
            <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onLeaveToLobby}
                className="inline-flex items-center justify-center min-h-[44px] px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Return to Lobby
              </button>
              <button
                type="button"
                onClick={onNextStranger}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg bg-[#8f1d1d] hover:bg-[#751616] dark:bg-[#7f1d1d] dark:hover:bg-[#991b1b] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
                <h2
                  id="report-modal-title"
                  className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50"
                >
                  Report &amp; Block Stranger
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report dialog"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -mt-2 -mr-2 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Submitting a report blocks this person from matching with you again and sends only the
              last 10 messages for safety moderation.
            </p>

            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div className="space-y-2">
                {REPORT_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className="flex items-center gap-2.5 text-sm text-zinc-800 dark:text-zinc-200 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      checked={reportReason === reason}
                      onChange={() => setReportReason(reason)}
                      className="accent-orange-700"
                    />
                    <span>{reason}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="report-details"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Additional Context (Optional)
                </label>
                <textarea
                  id="report-details"
                  rows={2}
                  maxLength={400}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe what happened..."
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#faf9f7] dark:bg-[#0b0d11] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-orange-700"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg bg-red-700 hover:bg-red-800 text-white cursor-pointer"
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
