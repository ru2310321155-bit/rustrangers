import { Moon, Sun } from 'lucide-react';
import type { AppPage } from '../types/chat';
import { LogoMark } from './LogoMark';

interface FooterProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenPage: (page: AppPage) => void;
}

export function Footer({ theme, onToggleTheme, onOpenPage }: FooterProps) {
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
            Anonymous text chat · Server contact masking · Safety reviewed on report
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm text-zinc-600 dark:text-zinc-400">
          <button
            type="button"
            onClick={() => onOpenPage('privacy')}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => onOpenPage('terms')}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Terms
          </button>
          <button
            type="button"
            onClick={() => onOpenPage('safety')}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Safety
          </button>
          <button
            type="button"
            onClick={() => onOpenPage('help')}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Help
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 py-2 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
