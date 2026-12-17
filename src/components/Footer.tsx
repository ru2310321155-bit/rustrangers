import { Moon, Sun } from 'lucide-react';
import { LogoMark } from './LogoMark';

interface FooterProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Footer({ theme, onToggleTheme, onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#11141b] mt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2.5">
            <LogoMark className="w-6 h-6 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              rustrangers
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Anonymous text chat · Ephemeral conversations · Zero trackers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-zinc-600 dark:text-zinc-400">
          <button
            type="button"
            onClick={() => onNavigate('how-it-works')}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => onNavigate('safety')}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Safety
          </button>
          <button
            type="button"
            onClick={() => onNavigate('guidelines')}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Guidelines
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
