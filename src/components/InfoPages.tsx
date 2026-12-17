import { ArrowLeft, FileText, HelpCircle, Lock, ShieldCheck } from 'lucide-react';
import type { AppPage } from '../types/chat';

interface InfoPagesProps {
  page: Exclude<AppPage, 'chat'>;
  onBackToChat: () => void;
  onSelectPage: (page: AppPage) => void;
}

export function InfoPages({ page, onBackToChat, onSelectPage }: InfoPagesProps) {
  return (
    <main id="top" className="mx-auto max-w-4xl w-full px-4 sm:px-6 py-10 sm:py-14 flex-1">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToChat}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold rounded-full border border-[#E6D3C1] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] text-[#1E2428] dark:text-[#FFF6EE] hover:border-[#E4572E] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Lobby</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          {(
            [
              { id: 'privacy', label: 'Privacy' },
              { id: 'terms', label: 'Terms' },
              { id: 'safety', label: 'Safety' },
              { id: 'help', label: 'Help' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-4 py-2 rounded-full transition-colors cursor-pointer ${
                page === item.id
                  ? 'bg-[#E4572E] text-white'
                  : 'text-[#5C534B] dark:text-[#A8B0B7] hover:bg-[#FFF6EE] dark:hover:bg-[#1E2428] hover:text-[#1E2428] dark:hover:text-[#FFF6EE]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {page === 'privacy' && (
        <article className="rounded-3xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-6 sm:p-10 space-y-8">
          <header className="space-y-3 border-b border-[#EBD8C8] dark:border-white/10 pb-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E4572E]">
              <Lock className="w-4 h-4" />
              <span>Privacy Notice</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2428] dark:text-[#FFF6EE]">
              What rustrangers Processes and Retains
            </h1>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              We explain plainly what data is handled in your browser and on the server so there
              are no hidden surprises.
            </p>
          </header>

          <section className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              1. No Accounts or Personal Profiles
            </h2>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              rustrangers does not require sign-up, names, phone numbers, or email addresses. Your
              browser stores a random anonymous profile ID in{' '}
              <code className="font-mono text-xs">localStorage</code> so your block list works
              across sessions, along with your light/dark theme choice. The 18+ age check is never
              remembered and starts unchecked every session.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              2. IP Hashing in Server Memory (No Disk Logs)
            </h2>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              When you connect, your network IP address is converted into a salted one-way SHA-256
              hash held only in server memory (RAM). Raw IP addresses are not written to disk or
              shared with external analytics. The temporary IP hash is used only for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#5C534B] dark:text-[#A8B0B7]">
              <li>Rate-limiting queue joins, rapid Next skips, and message spam bursts.</li>
              <li>Preventing users you have blocked or reported from matching with you again.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              3. Message Handling &amp; 10-Message Report Retention
            </h2>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              Active chat messages travel through server memory to mask phone numbers, URLs, emails,
              and social handles before delivery. When a stranger leaves or you press Next
              Stranger, old messages are cleared from your screen immediately.
            </p>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              To ensure abuse can still be reported right after a stranger disconnects, the server
              holds up to the <strong>last 10 messages</strong> in RAM for up to 5 minutes after the
              chat ends (wiped immediately if you start a new match or return to the lobby).
            </p>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              <strong>When you submit a Report:</strong> up to the{' '}
              <strong>last 10 messages</strong> from that conversation are attached to your report
              and kept in server memory for <strong>up to 7 days</strong> (or until the server
              restarts) for safety review.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              4. Zero Ad or Analytics Trackers
            </h2>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              rustrangers does not embed third-party ad networks, social pixels, or behavioral
              tracking scripts.
            </p>
          </section>
        </article>
      )}

      {page === 'terms' && (
        <article className="rounded-3xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-6 sm:p-10 space-y-8">
          <header className="space-y-3 border-b border-[#EBD8C8] dark:border-white/10 pb-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E4572E]">
              <FileText className="w-4 h-4" />
              <span>Terms of Use</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2428] dark:text-[#FFF6EE]">
              Community Terms
            </h1>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              Using rustrangers means agreeing to keep conversations lawful, consensual, and
              respectful.
            </p>
          </header>

          <section className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              1. Strictly 18+ Only
            </h2>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              You must be at least 18 years old to enter any chat. If you suspect someone is under
              18, block and report them immediately.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              2. Prohibited Conduct
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#5C534B] dark:text-[#A8B0B7]">
              <li>Harassment, threats, hate speech, extortion, or abusive language.</li>
              <li>Non-consensual sexual content or solicitation.</li>
              <li>Doxxing or attempting to bypass server contact and link masking.</li>
              <li>Automated bot flooding, spam bursts, or commercial promotion.</li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display text-lg font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
              3. Enforcement
            </h2>
            <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
              Automated rate limits and user-initiated blocks or reports may disconnect sessions or
              restrict re-matching without prior notice. Service is provided as-is.
            </p>
          </section>
        </article>
      )}

      {page === 'safety' && (
        <article className="rounded-3xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-6 sm:p-10 space-y-8">
          <header className="space-y-3 border-b border-[#EBD8C8] dark:border-white/10 pb-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E4572E]">
              <ShieldCheck className="w-4 h-4" />
              <span>Safety Architecture</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2428] dark:text-[#FFF6EE]">
              How Safety Works in rustrangers
            </h1>
          </header>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#ECD8C6] dark:border-[#2C353C] bg-white dark:bg-[#161A1E] p-5 space-y-2">
              <h2 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
                Server Contact &amp; Link Masking
              </h2>
              <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
                Phone numbers (English and Bengali digits), URLs, email addresses, and social media
                handles are masked on the server before reaching the other person. Links never
                render as clickable.
              </p>
            </div>

            <div className="rounded-2xl border border-[#ECD8C6] dark:border-[#2C353C] bg-white dark:bg-[#161A1E] p-5 space-y-2">
              <h2 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
                Block &amp; Report After Disconnect
              </h2>
              <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
                Even if a stranger leaves immediately after sending something harmful, both Block and
                Report stay active in the chat header so you can still stop future matches and
                submit the last 10 messages.
              </p>
            </div>

            <div className="rounded-2xl border border-[#ECD8C6] dark:border-[#2C353C] bg-white dark:bg-[#161A1E] p-5 space-y-2">
              <h2 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
                Standalone Block Control
              </h2>
              <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
                Press Block at any time to end the chat and prevent re-matching with that user.
              </p>
            </div>

            <div className="rounded-2xl border border-[#ECD8C6] dark:border-[#2C353C] bg-white dark:bg-[#161A1E] p-5 space-y-2">
              <h2 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
                Bot &amp; Spam Rate Limits
              </h2>
              <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
                Queue matching requires an automatic verification challenge and enforces rate limits
                on repeated queue joins, Next clicks, and message floods.
              </p>
            </div>
          </div>
        </article>
      )}

      {page === 'help' && (
        <article className="rounded-3xl border border-[#ECD8C6] dark:border-[#2C353C] bg-[#FFF6EE] dark:bg-[#1E2428] p-6 sm:p-10 space-y-8">
          <header className="space-y-3 border-b border-[#EBD8C8] dark:border-white/10 pb-6">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E4572E]">
              <HelpCircle className="w-4 h-4" />
              <span>Help &amp; FAQ</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1E2428] dark:text-[#FFF6EE]">
              Frequently Asked Questions
            </h1>
          </header>

          <div className="space-y-6">
            <section className="space-y-1.5">
              <h2 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
                Why were phone numbers or links in my message replaced?
              </h2>
              <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
                For safety, our server hides phone numbers, website links, email addresses, and
                social handles automatically before delivering messages.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
                What happens when a stranger leaves or I click Next Stranger?
              </h2>
              <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
                Previous messages clear from your screen right away. If the stranger left first, you
                can still click Block or Report in the chat header before moving on.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-display text-base font-semibold text-[#1E2428] dark:text-[#FFF6EE]">
                How long are safety reports stored?
              </h2>
              <p className="text-sm text-[#5C534B] dark:text-[#A8B0B7] leading-relaxed">
                When you report a user, up to the last 10 messages are attached and kept in server
                memory for up to 7 days (or until a server restart).
              </p>
            </section>
          </div>
        </article>
      )}
    </main>
  );
}
