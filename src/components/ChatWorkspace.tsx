import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Flag, Loader2, RefreshCw, Send, ShieldAlert, UserCheck, UserPlus, X } from 'lucide-react';
import type { FriendRequestState } from '../hooks/useRustrangersSocket';
import type { ChatMessage, ChatPhase, MatchInfo, ServerStats } from '../types/chat';

interface ChatWorkspaceProps {
  phase: ChatPhase;
  wsConnected: boolean;
  stats: ServerStats;
  matchInfo: MatchInfo | null;
  messages: ChatMessage[];
  isPeerTyping: boolean;
  progress: {
    myCount: number;
    peerCount: number;
    threshold: number;
    friendUnlocked: boolean;
  };
  friendRequestState: FriendRequestState;
  incomingFriendAlias: string;
  myAlias: string;
  errorBanner: string | null;
  onCancelSearch: () => void;
  onSendMessage: (text: string) => boolean;
  onSendTyping: (isTyping: boolean) => void;
  onNextStranger: () => void;
  onLeaveToLobby: () => void;
  onRequestFriend: (alias: string) => void;
  onRespondFriend: (accept: boolean, alias: string) => void;
  onSubmitReport: (reason: string, details: string) => void;
}

const REPORT_REASONS = [
  'Harassment or abusive language',
  'Spam, scam, or promotional links',
  'Suspected underage user (under 18)',
  'Inappropriate or explicit content',
];

export function ChatWorkspace({
  phase,
  wsConnected,
  stats,
  matchInfo,
  messages,
  isPeerTyping,
  progress,
  friendRequestState,
  incomingFriendAlias,
  myAlias,
  errorBanner,
  onCancelSearch,
  onSendMessage,
  onSendTyping,
  onNextStranger,
  onLeaveToLobby,
  onRequestFriend,
  onRespondFriend,
  onSubmitReport,
}: ChatWorkspaceProps) {
  const [draft, setDraft] = useState('');
  const [confirmNext, setConfirmNext] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');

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
      textareaRef.current?.focus();
    }
  }, [phase, matchInfo?.roomId]);

  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !reportOpen) {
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
  }, [confirmNext, onNextStranger, phase, reportOpen]);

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

  if (phase === 'searching') {
    return (
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-14">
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
            {stats.onlineCount} online · {stats.waitingCount} in matchmaking queue
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
            Real-time WebSocket matchmaking is active. Open a second browser tab with compatible
            settings to test live two-person chat right away.
          </p>

          <div className="pt-2">
            <button
              type="button"
              onClick={onCancelSearch}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Cancel Search
            </button>
          </div>
        </div>
      </main>
    );
  }

  const remainingMine = Math.max(0, progress.threshold - progress.myCount);
  const remainingPeer = Math.max(0, progress.threshold - progress.peerCount);
  const messagesNeeded = Math.max(remainingMine, remainingPeer);

  return (
    <main className="mx-auto max-w-4xl px-4 sm:px-6 py-6 flex flex-col h-[calc(100vh-73px)] min-h-[540px]">
      {/* Workspace Header Bar */}
      <div className="rounded-t-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                phase === 'chatting' && wsConnected
                  ? 'bg-emerald-500'
                  : 'bg-zinc-400 dark:bg-zinc-600'
              }`}
              aria-hidden="true"
            />
            <h1 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50 truncate">
              {phase === 'chatting'
                ? matchInfo?.isFriendRoom
                  ? `Chatting with ${matchInfo.friendAlias || 'Saved Friend'}`
                  : 'Connected with Stranger'
                : 'Conversation Ended'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>{wsConnected ? 'Live ephemeral room' : 'Reconnecting...'}</span>
            {!matchInfo?.isFriendRoom && phase === 'chatting' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {progress.friendUnlocked
                    ? 'Add Friend unlocked'
                    : `Friend unlock in ${messagesNeeded} more msg${messagesNeeded === 1 ? '' : 's'} each`}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!matchInfo?.isFriendRoom && phase === 'chatting' && (
            <>
              {friendRequestState === 'confirmed' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                  <UserCheck className="w-4 h-4" />
                  <span>Friends Saved</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!progress.friendUnlocked || friendRequestState === 'sent' || friendRequestState === 'incoming'}
                  onClick={() => onRequestFriend(myAlias)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>
                    {friendRequestState === 'sent' ? 'Request Sent' : 'Add Friend'}
                  </span>
                </button>
              )}
            </>
          )}

          {phase === 'chatting' && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-red-400 hover:text-red-700 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleNextClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {phase === 'ended'
                ? 'New Stranger'
                : confirmNext
                  ? 'Confirm Next?'
                  : 'Next Stranger'}
            </span>
          </button>
        </div>
      </div>

      {/* Incoming Friend Request Banner */}
      {friendRequestState === 'incoming' && phase === 'chatting' && (
        <div className="border-x border-b border-zinc-200 dark:border-zinc-800 bg-orange-50 dark:bg-orange-950/30 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
            <strong>{incomingFriendAlias || 'Stranger'}</strong> wants to add you as a local friend
            for future direct chats.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onRespondFriend(true, myAlias)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-orange-700 hover:bg-orange-800 text-white transition-colors cursor-pointer"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => onRespondFriend(false, myAlias)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {errorBanner && (
        <div className="border-x border-b border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs text-red-800 dark:text-red-200">
          {errorBanner}
        </div>
      )}

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto border-x border-zinc-200 dark:border-zinc-800 bg-[#faf9f7] dark:bg-[#0b0d11] px-4 sm:px-6 py-5 space-y-4">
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
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-2 mb-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold">
                  {isMe ? 'You' : matchInfo?.isFriendRoom ? matchInfo.friendAlias || 'Friend' : 'Stranger'}
                </span>
                <span className="font-mono tabular-nums">{timeStr}</span>
              </div>
              <div
                className={`max-w-[82%] sm:max-w-[70%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                  isMe
                    ? 'bg-orange-700 dark:bg-orange-600 text-white'
                    : 'bg-white dark:bg-[#151923] text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800'
                }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {isPeerTyping && phase === 'chatting' && (
          <div className="text-xs text-zinc-500 dark:text-zinc-400 italic">
            Stranger is typing...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Composer or Ended Bar */}
      {phase === 'chatting' ? (
        <form
          onSubmit={handleFormSubmit}
          className="rounded-b-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-3 sm:p-4 flex items-end gap-3"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            maxLength={2000}
            value={draft}
            onChange={(e) => handleDraftChange(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            placeholder="Write a message in Bangla or English... (Enter to send)"
            className="flex-1 min-w-0 resize-none rounded-lg border border-zinc-200 dark:border-zinc-700 bg-[#faf9f7] dark:bg-[#0b0d11] px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-orange-700 dark:focus:border-orange-500 max-h-32"
          />

          <button
            type="submit"
            disabled={!draft.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Send</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <div className="rounded-b-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-4 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This conversation has ended and its server buffer has been cleared.
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLeaveToLobby}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Return to Lobby
            </button>
            <button
              type="button"
              onClick={onNextStranger}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 text-white transition-colors cursor-pointer"
            >
              Find New Stranger
            </button>
          </div>
        </div>
      )}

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
                  Report & Block Stranger
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report dialog"
                className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Submitting a report immediately ends this conversation, blocks this person from
              matching with you again, and sends only the last 10 messages for safety moderation.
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
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-700 hover:bg-red-800 text-white cursor-pointer"
                >
                  Submit Report & End Chat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
