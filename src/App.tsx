import { useEffect, useState } from 'react';
import { ChatWorkspace } from './components/ChatWorkspace';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LobbyView } from './components/LobbyView';
import { useRustrangersSocket } from './hooks/useRustrangersSocket';

const THEME_STORAGE_KEY = 'rustrangers_theme';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  });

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
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleNavigate = (sectionId: string) => {
    if (socket.phase !== 'lobby') {
      socket.leaveChat();
    }
    window.setTimeout(() => {
      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 40);
  };

  const handleHeaderPrimary = () => {
    if (socket.phase !== 'lobby') {
      socket.leaveChat();
      return;
    }
    if (!socket.ageConfirmed) {
      socket.setErrorBanner('Please confirm that you are 18+ years old in the panel below before starting a chat.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    socket.startSearch(defaultPreferences);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f7] dark:bg-[#0b0d11] text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      <Header
        phase={socket.phase}
        onStartPrimary={handleHeaderPrimary}
        onNavigate={handleNavigate}
      />

      {socket.phase === 'lobby' ? (
        <>
          <LobbyView
            wsConnected={socket.wsConnected}
            stats={socket.stats}
            ageConfirmed={socket.ageConfirmed}
            onChangeAgeConfirmed={socket.setAgeConfirmed}
            onStartChat={() => socket.startSearch(defaultPreferences)}
            errorBanner={socket.errorBanner}
          />
          <Footer theme={theme} onToggleTheme={toggleTheme} onNavigate={handleNavigate} />
        </>
      ) : (
        <ChatWorkspace
          phase={socket.phase}
          wsConnected={socket.wsConnected}
          stats={socket.stats}
          matchInfo={socket.matchInfo}
          messages={socket.messages}
          isPeerTyping={socket.isPeerTyping}
          errorBanner={socket.errorBanner}
          onCancelSearch={socket.cancelSearch}
          onSendMessage={socket.sendMessage}
          onSendTyping={socket.sendTyping}
          onToggleReaction={socket.toggleReaction}
          onNextStranger={() => socket.nextStranger(defaultPreferences)}
          onLeaveToLobby={socket.leaveChat}
          onSubmitReport={socket.submitReport}
        />
      )}
    </div>
  );
}
