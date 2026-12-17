import { useState, type FormEvent } from 'react';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import type { AppPage, ServerStats } from '../types/chat';
import { RangerEmblem } from './LogoMark';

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
    <main id="top" className="mx-auto max-w-6xl w-full px-4 sm:px-6 pt-8 sm:pt-12">
      {errorBanner && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200"
        >
          {errorBanner}
        </div>
      )}

      {/* Hero Split Matching Rust / Cream / Charcoal Visual Language */}
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch pb-12">
        {/* Primary Cream Entry Card (Left / First on Mobile) */}
        <div className="lg:col-span-5 flex flex-col">
          <form
            onSubmit={handleLauncherSubmit}
            className="flex flex-col flex-1 rounded-3xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] text-[#1E2428] overflow-hidden shadow-lg"
          >
            {/* Upper Warm Cream Area */}
            <div className="px-6 sm:px-8 pt-7 pb-8 text-center space-y-4">
              <div className="flex justify-center">
                <RangerEmblem className="w-36 h-36 sm:w-40 sm:h-40" />
              </div>

              <h1 className="font-display font-bold tracking-tight text-[#1E2428] leading-[1.12] text-balance text-2xl sm:text-[1.95rem]">
                Meet new people, connect anonymously
              </h1>

              <p className="text-sm sm:text-base text-[#5C534B] leading-relaxed max-w-sm mx-auto">
                Share the thoughts you wouldn&apos;t post out loud.
              </p>
            </div>

            {/* Straddling Live Online Pill */}
            <div className="relative bg-[#FFEFE2] px-5 sm:px-7 pt-8 pb-6 space-y-3.5 border-t border-[#F4DFCE] flex-1 flex flex-col justify-between">
              <div className="absolute left-1/2 -top-4 -translate-x-1/2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#F0D5BF] bg-white px-4 py-1.5 text-xs font-semibold text-[#1E2428] shadow-xs whitespace-nowrap">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      isLiveReady ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                    aria-hidden="true"
                  />
                  {isLiveReady ? (
                    <span className="font-mono tabular-nums text-[#E4572E]">
                      {stats.onlineCount} online now
                    </span>
                  ) : (
                    <span className="text-[#5C534B]">Connecting...</span>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-start gap-3 rounded-2xl border border-[#EFD7C3] bg-white px-4 py-3.5 min-h-[52px] cursor-pointer select-none">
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
                    className="mt-0.5 h-5 w-5 rounded border-[#D8C1AD] accent-[#E4572E] cursor-pointer shrink-0"
                  />
                  <span className="text-xs sm:text-sm leading-snug text-[#1E2428]">
                    I confirm I am <strong>18+</strong> and agree to the{' '}
                    <button
                      type="button"
                      onClick={() => onOpenPage('safety')}
                      className="underline underline-offset-2 font-medium hover:text-[#E4572E] cursor-pointer"
                    >
                      Safety Guidelines
                    </button>
                    .
                  </span>
                </label>

                {ageError && (
                  <p className="text-xs font-medium text-red-700 px-1">
                    Please confirm that you are 18+ years old before starting a chat.
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-between min-h-[54px] pl-6 pr-2.5 py-2 text-base font-semibold text-white bg-[#E4572E] hover:bg-[#cf4922] rounded-full transition-colors cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4572E]"
                >
                  <span>Start Chatting</span>
                  <span className="w-9 h-9 rounded-full bg-white text-[#E4572E] inline-flex items-center justify-center shrink-0">
                    <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenPage('safety')}
                  className="w-full inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 text-sm font-semibold text-[#1E2428] bg-white hover:bg-[#FFFBF7] border border-[#EBD8C8] rounded-full transition-colors cursor-pointer"
                >
                  Safety &amp; Guidelines
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Companion Charcoal Card (Right) */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="flex flex-col flex-1 rounded-3xl border border-[#2C353C] bg-[#1E2428] text-[#FFF6EE] overflow-hidden shadow-lg">
            {/* Charcoal Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#E4572E] text-white inline-flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#FFF6EE] truncate">
                    Anonymous by Design
                  </h2>
                  <p className="text-xs text-[#A3ACB3]">
                    Text only · Contact masking · Report review
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenPage('privacy')}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-4 py-2 text-xs font-semibold rounded-xl border border-white/15 bg-[#2A3238] hover:bg-[#353F47] hover:border-[#E4572E] text-[#FFF6EE] transition-colors cursor-pointer"
                >
                  Privacy
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPage('terms')}
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-4 py-2 text-xs font-semibold rounded-xl border border-white/15 bg-[#2A3238] hover:bg-[#353F47] hover:border-[#E4572E] text-[#FFF6EE] transition-colors cursor-pointer"
                >
                  Terms
                </button>
              </div>
            </div>

            {/* Deep Charcoal Content Area */}
            <div className="flex-1 bg-[#161A1E] p-5 sm:p-7 flex flex-col justify-between gap-6">
              <div className="grid sm:grid-cols-3 gap-4 border-b border-white/10 pb-5">
                <div>
                  <span className="text-xs text-[#9FA6AD]">Online Now</span>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold text-[#FFF6EE]">
                    {isLiveReady ? stats.onlineCount : 'Connecting...'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#9FA6AD]">In Queue</span>
                  <p className="mt-1 font-mono tabular-nums text-xl font-bold text-[#FFF6EE]">
                    {isLiveReady ? stats.waitingCount : 'Connecting...'}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-[#9FA6AD]">Profiles Needed</span>
                  <p className="mt-1 font-display text-xl font-bold text-[#FFF6EE]">None</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5">
                  <span className="font-mono tabular-nums text-xs font-bold text-[#E4572E] pt-1 shrink-0">
                    01.
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-display text-sm sm:text-base font-semibold text-[#FFF6EE]">
                      One-Click Instant Pairing
                    </h3>
                    <p className="text-xs sm:text-sm text-[#B1B8BF] leading-relaxed">
                      Tick the 18+ confirmation and press Start Chatting to pair with an available
                      stranger over text without profiles or logins.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="font-mono tabular-nums text-xs font-bold text-[#E4572E] pt-1 shrink-0">
                    02.
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-display text-sm sm:text-base font-semibold text-[#FFF6EE]">
                      Server-Side Contact &amp; Link Masking
                    </h3>
                    <p className="text-xs sm:text-sm text-[#B1B8BF] leading-relaxed">
                      Phone numbers (English and Bengali digits), URLs, emails, and social handles
                      are automatically masked before delivery, and links never become clickable.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="font-mono tabular-nums text-xs font-bold text-[#E4572E] pt-1 shrink-0">
                    03.
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-display text-sm sm:text-base font-semibold text-[#FFF6EE]">
                      Block &amp; Report Anytime
                    </h3>
                    <p className="text-xs sm:text-sm text-[#B1B8BF] leading-relaxed">
                      Skip to a new stranger whenever you want. Both Block and Report remain active
                      even right after a stranger disconnects, attaching up to the last 10 messages
                      when reported.
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-center">
                <span className="inline-block rounded-full border border-white/10 bg-[#22292F] px-4 py-2 text-xs text-[#C9D1D9]">
                  Messages clear from your screen when either person leaves or presses Next
                </span>
              </div>
            </div>

            {/* Bottom Cream Strip */}
            <div className="bg-[#FFF6EE] text-[#1E2428] px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm font-medium text-[#5C534B]">
                Hashed IPs only in server RAM · Reports held up to 7 days
              </p>
              <button
                type="button"
                onClick={() => onOpenPage('privacy')}
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-xs font-semibold rounded-full bg-[#1E2428] hover:bg-[#2C353C] text-[#FFF6EE] transition-colors cursor-pointer whitespace-nowrap"
              >
                Read Privacy Notice
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 02: Safety & Community Standards */}
      <section
        id="safety"
        className="py-10 border-t border-[#EBD8C8] dark:border-[#262C31] grid lg:grid-cols-12 gap-8 lg:gap-10"
      >
        <div className="lg:col-span-5 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E4572E]">
            <ShieldCheck className="w-4 h-4" />
            <span>Community Standards</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2428] dark:text-[#FFF6EE]">
            Respectful space by default
          </h2>
          <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
            Anonymity works only when everyone feels safe. rustrangers keeps personal details out
            of reach while giving you immediate control to skip, block, or report abuse.
          </p>
        </div>

        <div id="guidelines" className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              Strictly 18+ Community
            </h3>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              You must be 18 years or older to enter a chat. Suspected underage users can be
              reported immediately from the chat header.
            </p>
          </div>

          <div className="rounded-2xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              Zero Tolerance for Abuse
            </h3>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              Harassment, hate speech, non-consensual sexual content, doxxing, and spam links are
              strictly prohibited.
            </p>
          </div>

          <div className="rounded-2xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              Report &amp; Instant Block
            </h3>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              Reporting a peer ends the chat, blocks them from re-matching with you, and attaches
              only the last 10 messages for safety review.
            </p>
          </div>

          <div className="rounded-2xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              Clear Data Handling
            </h3>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              We embed no ad pixels or analytics trackers. Only hashed IPs live in server memory for
              rate limits and blocks, and reports hold the last 10 messages up to 7 days.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
