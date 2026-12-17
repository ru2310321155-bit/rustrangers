import type { AppPage, ChatPhase } from '../types/chat';
import { LogoMark } from './LogoMark';

interface HeaderProps {
  phase: ChatPhase;
  activePage: AppPage;
  onStartPrimary: () => void;
  onOpenPage: (page: AppPage) => void;
}

const NAV_PAGES: { id: Exclude<AppPage, 'chat'>; label: string }[] = [
  { id: 'safety', label: 'Safety' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'terms', label: 'Terms' },
  { id: 'help', label: 'Help' },
];

export function Header({ phase, activePage, onStartPrimary, onOpenPage }: HeaderProps) {
  const inChatFlow =
    activePage === 'chat' && (phase === 'searching' || phase === 'chatting' || phase === 'ended');

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-[#faf9f7]/95 dark:bg-[#0b0d11]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onOpenPage('chat');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2.5 min-h-[44px] font-display text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0"
        >
          <LogoMark className="w-7 h-7 shrink-0" />
          <span>rustrangers</span>
        </a>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-5 text-sm font-medium text-zinc-600 dark:text-zinc-400"
        >
          {NAV_PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenPage(item.id)}
              className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === item.id
                  ? 'text-orange-700 dark:text-orange-400 font-semibold'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline underline-offset-4'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onStartPrimary}
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
          >
            {inChatFlow || activePage !== 'chat' ? 'Back to Lobby' : 'Start Chat'}
          </button>
        </div>
      </div>
    </header>
  );
}
