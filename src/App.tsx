import { useEffect, useState } from 'react';
import { ChatWorkspace } from './components/ChatWorkspace';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { InfoPages } from './components/InfoPages';
import { LobbyView } from './components/LobbyView';
import { useRustrangersSocket } from './hooks/useRustrangersSocket';
import type { AppPage } from './types/chat';

const THEME_STORAGE_KEY = 'rustrangers_theme';

function parseHashPage(): AppPage {
  if (typeof window === 'undefined') return 'chat';
  const raw = window.location.hash.replace('#', '').toLowerCase();
  if (raw === 'privacy' || raw === 'terms' || raw === 'help' || raw === 'safety') {
    return raw;
  }
  return 'chat';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

  const [activePage, setActivePage] = useState<AppPage>(() => parseHashPage());

  const defaultPreferences = {
    region: 'worldwide' as const,
    language: 'any' as const,
    interests: [] as string[],
  };

  const socket = useRustrangersSocket();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.backgroundColor = '#141618';
      root.style.color = '#FFF6EE';
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.backgroundColor = '#FAF4EE';
      root.style.color = '#1E2428';
      root.style.colorScheme = 'light';
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(parseHashPage());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleOpenPage = (page: AppPage) => {
    if (page !== 'chat' && socket.phase !== 'lobby') {
      socket.leaveChat();
    }
    setActivePage(page);
    if (page === 'chat') {
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } else {
      window.location.hash = page;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeaderPrimary = () => {
    if (activePage !== 'chat') {
      handleOpenPage('chat');
      return;
    }
    if (socket.phase !== 'lobby') {
      socket.leaveChat();
      return;
    }
    if (!socket.ageConfirmed) {
      socket.setErrorBanner(
        'Please confirm that you are 18+ years old in the panel below before starting a chat.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    void socket.startSearch(defaultPreferences);
  };

  const inLobbyOrInfo = activePage !== 'chat' || socket.phase === 'lobby';

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF4EE] dark:bg-[#141618] text-[#1E2428] dark:text-[#FFF6EE]">
      <Header
        phase={socket.phase}
        activePage={activePage}
        onStartPrimary={handleHeaderPrimary}
        onOpenPage={handleOpenPage}
      />

      {activePage !== 'chat' ? (
        <InfoPages
          page={activePage}
          onBackToChat={() => handleOpenPage('chat')}
          onSelectPage={handleOpenPage}
        />
      ) : socket.phase === 'lobby' ? (
        <LobbyView
          wsConnected={socket.wsConnected}
          stats={socket.stats}
          ageConfirmed={socket.ageConfirmed}
          onChangeAgeConfirmed={socket.setAgeConfirmed}
          onStartChat={() => void socket.startSearch(defaultPreferences)}
          errorBanner={socket.errorBanner}
          onClearErrorBanner={() => socket.setErrorBanner(null)}
          onOpenPage={handleOpenPage}
        />
      ) : (
        <ChatWorkspace
          phase={socket.phase}
          wsConnected={socket.wsConnected}
          stats={socket.stats}
          matchInfo={socket.matchInfo}
          messages={socket.messages}
          isPeerTyping={socket.isPeerTyping}
          hasActionedPeer={socket.hasActionedPeer}
          errorBanner={socket.errorBanner}
          maskWarning={socket.maskWarning}
          onDismissMaskWarning={socket.clearMaskWarning}
          onCancelSearch={socket.cancelSearch}
          onSendMessage={socket.sendMessage}
          onSendTyping={socket.sendTyping}
          onToggleReaction={socket.toggleReaction}
          onNextStranger={() => socket.nextStranger(defaultPreferences)}
          onLeaveToLobby={socket.leaveChat}
          onBlockStranger={socket.blockStranger}
          onSubmitReport={socket.submitReport}
        />
      )}

      {inLobbyOrInfo && (
        <Footer theme={theme} onToggleTheme={toggleTheme} onOpenPage={handleOpenPage} />
      )}
    </div>
  );
}
