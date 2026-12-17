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
    <footer className="border-t border-[#EBD8C8] dark:border-[#262C31] bg-[#FFF6EE] dark:bg-[#191D21] mt-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-9 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2.5">
            <LogoMark className="w-6 h-6 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight">
              <span className="text-[#E4572E]">ru</span>
              <span className="text-[#1E2428] dark:text-[#FFF6EE]">strangers</span>
            </span>
          </div>
          <p className="text-xs text-[#6B625B] dark:text-[#9FA6AD]">
            Anonymous text chat · Server contact masking · Safety reviewed on report
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm text-[#5A544E] dark:text-[#B5AEA6]">
          <button
            type="button"
            onClick={() => onOpenPage('privacy')}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 hover:text-[#1E2428] dark:hover:text-[#FFF6EE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => onOpenPage('terms')}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 hover:text-[#1E2428] dark:hover:text-[#FFF6EE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Terms
          </button>
          <button
            type="button"
            onClick={() => onOpenPage('safety')}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 hover:text-[#1E2428] dark:hover:text-[#FFF6EE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Safety
          </button>
          <button
            type="button"
            onClick={() => onOpenPage('help')}
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 hover:text-[#1E2428] dark:hover:text-[#FFF6EE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Help
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-3.5 py-2 text-xs font-semibold rounded-full border border-[#E6D3C1] dark:border-[#2E363D] bg-white dark:bg-[#1E2428] text-[#1E2428] dark:text-[#FFF6EE] hover:border-[#E4572E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
