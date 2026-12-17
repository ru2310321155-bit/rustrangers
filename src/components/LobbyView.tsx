import { useState, type FormEvent } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import type { AppPage, ServerStats } from '../types/chat';

interface LobbyViewProps {
  wsConnected: boolean;
  stats: ServerStats | null;
  ageConfirmed: boolean;
  onChangeAgeConfirmed: (confirmed: boolean) => void;
  onStartChat: () => void;
  errorBanner: string | null;
  onClearErrorBanner: () => void;
  onOpenPage: (page: AppPage) => void;
}

export function LobbyView({
  wsConnected,
  stats,
  ageConfirmed,
  onChangeAgeConfirmed,
  onStartChat,
  errorBanner,
  onClearErrorBanner,
  onOpenPage,
}: LobbyViewProps) {
  const [ageError, setAgeError] = useState(false);

  const handleLauncherSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!ageConfirmed) {
      setAgeError(true);
      return;
    }
    setAgeError(false);
    onStartChat();
  };

  const isLiveReady = wsConnected && stats !== null;

  return (
    <main id="top" className="mx-auto max-w-6xl w-full px-4 sm:px-6 pt-10 sm:pt-14">
      {errorBanner && (
        <div
          role="alert"
          className="mb-8 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200"
        >
          {errorBanner}
        </div>
      )}

      {/* Hero Split */}
      <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center pb-14">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Text-Only</span>
            <span aria-hidden="true">·</span>
            <span>Contact Masking</span>
            <span aria-hidden="true">·</span>
            <span>Safety Reviewed on Report</span>
          </div>

          <h1 className="font-display font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-[1.06] text-balance text-[clamp(2.25rem,4.2vw,3.75rem)]">
            Talk to a stranger without profiles.
          </h1>

          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
            Anonymous real-time conversations without accounts or public profiles. Share the
            thoughts you wouldn&apos;t post out loud.
          </p>
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleLauncherSubmit}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    isLiveReady ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  aria-hidden="true"
                />
                <span>{isLiveReady ? 'Server Online' : 'Connecting...'}</span>
              </div>

              {isLiveReady ? (
                <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {stats.onlineCount} online · {stats.activeRooms} active
                </span>
              ) : (
                <span className="text-xs text-zinc-500 dark:text-zinc-400">Connecting...</span>
              )}
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Enter Anonymous Chat
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                No sign-up or profile needed. You will be paired immediately with an available
                stranger.
              </p>
            </div>

            <div className="space-y-2">
              <label className="flex items-start gap-3 min-h-[44px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => {
                    onChangeAgeConfirmed(e.target.checked);
                    if (e.target.checked) {
                      setAgeError(false);
                      onClearErrorBanner();
                    }
                  }}
                  className="mt-1 h-4 w-4 rounded border-zinc-300 dark:border-zinc-700 accent-orange-700 cursor-pointer shrink-0"
                />
                <span className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  I confirm that I am at least <strong>18 years old</strong> and agree to follow
                  the{' '}
                  <button
                    type="button"
                    onClick={() => onOpenPage('terms')}
                    className="underline underline-offset-2 text-zinc-800 dark:text-zinc-200 hover:text-orange-700 dark:hover:text-orange-400 cursor-pointer"
                  >
                    Terms
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => onOpenPage('privacy')}
                    className="underline underline-offset-2 text-zinc-800 dark:text-zinc-200 hover:text-orange-700 dark:hover:text-orange-400 cursor-pointer"
                  >
                    Privacy Notice
                  </button>
                  .
                </span>
              </label>

              {ageError && (
                <p className="text-xs font-medium text-red-700 dark:text-red-400">
                  Please confirm that you are 18+ years old before starting a chat.
                </p>
              )}
            </div>

            <div className="pt-1">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 text-sm font-semibold text-white bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
              >
                <span>Start Chatting</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Full-Width 3-Column Metrics & Architecture Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-y border-zinc-200 dark:border-zinc-800 py-8">
        <div className="space-y-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Online Right Now</span>
          {isLiveReady ? (
            <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              {stats.onlineCount}
            </p>
          ) : (
            <p className="font-display text-lg font-semibold text-zinc-500 dark:text-zinc-400">
              Connecting...
            </p>
          )}
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Live connected sessions</p>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Waiting in Queue</span>
          {isLiveReady ? (
            <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              {stats.waitingCount}
            </p>
          ) : (
            <p className="font-display text-lg font-semibold text-zinc-500 dark:text-zinc-400">
              Connecting...
            </p>
          )}
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Ready to match instantly</p>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Sign-Up Required</span>
          <p className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            None
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">No email, phone, or profile</p>
        </div>
      </section>

      {/* Section 01: How It Works */}
      <section id="how-it-works" className="py-14 border-b border-zinc-200 dark:border-zinc-800">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-4 space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              How rustrangers Works
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Built for unhurried text conversations without noisy video streams, follower counts,
              or algorithmic feeds.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-zinc-200 dark:divide-zinc-800">
            <div className="pb-6 flex flex-col sm:flex-row sm:items-start gap-4">
              <span className="font-mono tabular-nums text-sm font-semibold text-orange-700 dark:text-orange-400 shrink-0 w-10">
                01.
              </span>
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  One-Click Instant Pairing
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Confirm you are 18+ and click Start Chatting. The real-time WebSocket queue pairs
                  you with the next available stranger right away—no profiles or forms required.
                </p>
              </div>
            </div>

            <div className="py-6 flex flex-col sm:flex-row sm:items-start gap-4">
              <span className="font-mono tabular-nums text-sm font-semibold text-orange-700 dark:text-orange-400 shrink-0 w-10">
                02.
              </span>
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Ephemeral Conversations
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Messages pass through memory with automatic contact masking and clear from your
                  screen when either person leaves or skips. If you report abuse, up to the last 10
                  messages are attached for safety review.
                </p>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row sm:items-start gap-4">
              <span className="font-mono tabular-nums text-sm font-semibold text-orange-700 dark:text-orange-400 shrink-0 w-10">
                03.
              </span>
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Instant Skip &amp; Safety Control
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  End a chat at any moment or move straight to the next stranger. Block or report
                  someone anytime—including right after they disconnect.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 02: Safety & Community Guidelines */}
      <section id="safety" className="py-14 grid lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-orange-700 dark:text-orange-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Safety &amp; Privacy Architecture</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Respectful space by default
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Anonymity works only when everyone feels safe. rustrangers keeps your identity private
            while giving you immediate control to skip, block, or report abuse.
          </p>
        </div>

        <div id="guidelines" className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Strictly 18+ Community
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              You must be 18 years or older to enter a chat. Suspected underage users can be
              reported immediately from the chat header.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Zero Tolerance for Abuse
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Harassment, hate speech, non-consensual sexual content, doxxing, and spam links are
              strictly prohibited.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Report &amp; Instant Block
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Reporting a peer ends the chat, blocks them from re-matching with you, and attaches
              only the last 10 messages for safety review.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Clear Data Handling
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              We embed no ad pixels or analytics trackers. Only hashed IPs live in server memory for
              rate limits and blocks, and reports hold the last 10 messages up to 7 days.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
