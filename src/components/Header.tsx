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
    <header className="sticky top-0 z-30 border-b border-[#EBD8C8] dark:border-[#262C31] bg-[#FAF4EE]/95 dark:bg-[#141618]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onOpenPage('chat');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2.5 min-h-[44px] font-display text-xl sm:text-2xl font-bold tracking-tight whitespace-nowrap shrink-0"
        >
          <LogoMark className="w-8 h-8 shrink-0" />
          <span>
            <span className="text-[#E4572E]">ru</span>
            <span className="text-[#1E2428] dark:text-[#FFF6EE]">strangers</span>
          </span>
        </a>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-5 text-sm font-medium text-[#5A544E] dark:text-[#B5AEA6]"
        >
          {NAV_PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenPage(item.id)}
              className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === item.id
                  ? 'text-[#E4572E] font-semibold'
                  : 'hover:text-[#1E2428] dark:hover:text-[#FFF6EE] hover:underline underline-offset-4'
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
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#E4572E] hover:bg-[#cf4922] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E4572E]"
          >
            {inChatFlow || activePage !== 'chat' ? 'Back to Lobby' : 'Start Chat'}
          </button>
        </div>
      </div>
    </header>
  );
}
