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

      {/* Real-time incoming invite from a saved friend */}
      {socket.incomingInvite && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 w-full max-w-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#131720] p-4 shadow-lg space-y-3"
        >
          <div className="space-y-1">
            <p className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-50">
              Direct Chat Invite
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              <strong>{socket.incomingInvite.fromAlias}</strong> invited you to a private ephemeral
              chat room.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => socket.respondInvite(socket.incomingInvite!.inviteId, false)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => socket.respondInvite(socket.incomingInvite!.inviteId, true)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 text-white cursor-pointer"
            >
              Join Room
            </button>
          </div>
        </div>
      )}

      {socket.phase === 'lobby' ? (
        <>
          <LobbyView
            wsConnected={socket.wsConnected}
            stats={socket.stats}
            ageConfirmed={socket.ageConfirmed}
            onChangeAgeConfirmed={socket.setAgeConfirmed}
            onStartChat={() => socket.startSearch(defaultPreferences)}
            myAlias={socket.myAlias}
            onChangeMyAlias={socket.setMyAlias}
            friends={socket.friends}
            onlineFriendIds={socket.onlineFriendIds}
            onInviteFriend={socket.inviteFriend}
            onRemoveFriend={socket.removeFriend}
            inviteFeedback={socket.inviteFeedback}
            onDismissInviteFeedback={() => socket.setInviteFeedback(null)}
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
          progress={socket.progress}
          friendRequestState={socket.friendRequestState}
          incomingFriendAlias={socket.incomingFriendAlias}
          myAlias={socket.myAlias}
          errorBanner={socket.errorBanner}
          onCancelSearch={socket.cancelSearch}
          onSendMessage={socket.sendMessage}
          onSendTyping={socket.sendTyping}
          onNextStranger={() => socket.nextStranger(defaultPreferences)}
          onLeaveToLobby={socket.leaveChat}
          onRequestFriend={socket.requestFriend}
          onRespondFriend={socket.respondFriend}
          onSubmitReport={socket.submitReport}
        />
      )}
    </div>
  );
}
