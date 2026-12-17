import type { ChatPhase } from '../types/chat';

interface HeaderProps {
  phase: ChatPhase;
  onStartPrimary: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Header({ phase, onStartPrimary, onNavigate }: HeaderProps) {
  const inChatFlow = phase === 'searching' || phase === 'chatting' || phase === 'ended';

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-[#faf9f7]/95 dark:bg-[#0b0d11]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('top');
          }}
          className="font-display text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0"
        >
          rustrangers
        </a>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-400"
        >
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('how-it-works');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
          <a
            href="#safety"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('safety');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Safety
          </a>
          <a
            href="#friends"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('friends');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Friends
          </a>
          <a
            href="#guidelines"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('guidelines');
            }}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Guidelines
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onStartPrimary}
            className="px-4 py-2 text-sm font-semibold text-white bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
          >
            {inChatFlow ? 'Back to Lobby' : 'Start Chat'}
          </button>
        </div>
      </div>
    </header>
  );
}
