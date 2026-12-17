import { useState, type FormEvent } from 'react';
import { ArrowRight, Globe, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import type { SavedFriend, ServerStats } from '../types/chat';

interface LobbyViewProps {
  wsConnected: boolean;
  stats: ServerStats;
  ageConfirmed: boolean;
  onChangeAgeConfirmed: (confirmed: boolean) => void;
  onStartChat: () => void;
  myAlias: string;
  onChangeMyAlias: (alias: string) => void;
  friends: SavedFriend[];
  onlineFriendIds: string[];
  onInviteFriend: (profileId: string) => void;
  onRemoveFriend: (profileId: string) => void;
  inviteFeedback: string | null;
  onDismissInviteFeedback: () => void;
  errorBanner: string | null;
}

export function LobbyView({
  wsConnected,
  stats,
  ageConfirmed,
  onChangeAgeConfirmed,
  onStartChat,
  myAlias,
  onChangeMyAlias,
  friends,
  onlineFriendIds,
  onInviteFriend,
  onRemoveFriend,
  inviteFeedback,
  onDismissInviteFeedback,
  errorBanner,
}: LobbyViewProps) {
  const [ageError, setAgeError] = useState(false);

  const handleLauncherSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!ageConfirmed) {
      setAgeError(true);
      return;
    }
    setAgeError(false);
    onStartChat();
  };

  return (
    <main id="top" className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-14">
      {errorBanner && (
        <div
          role="alert"
          className="mb-8 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200"
        >
          {errorBanner}
        </div>
      )}

      {/* Hero Split */}
      <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center pb-14">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>18+ Adults Only</span>
            <span aria-hidden="true">·</span>
            <span>Text-Only</span>
            <span aria-hidden="true">·</span>
            <span>Zero Chat History</span>
            <span aria-hidden="true">·</span>
            <span>Bangla & English</span>
          </div>

          <h1 className="font-display font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-[1.06] text-balance text-[clamp(2.25rem,4.2vw,3.75rem)]">
            Talk to a stranger. Leave no trace.
          </h1>

          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
            Anonymous real-time conversations without accounts or public profiles. Share the
            thoughts you wouldn't post out loud—when the chat ends, only the memory stays.
          </p>
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleLauncherSubmit}
            className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    wsConnected ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  aria-hidden="true"
                />
                <span>{wsConnected ? 'Server Online' : 'Connecting...'}</span>
              </div>

              <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                {stats.onlineCount} online · {stats.activeRooms} active
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Enter Anonymous Chat
              </h2>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                No sign-up or profile needed. You will be paired immediately with an available
                stranger.
              </p>
            </div>

            <div className="space-y-2">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={ageConfirmed}
                  onChange={(e) => {
                    onChangeAgeConfirmed(e.target.checked);
                    if (e.target.checked) setAgeError(false);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-zinc-300 dark:border-zinc-700 accent-orange-700 cursor-pointer"
                />
                <span className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                  I confirm that I am at least <strong>18 years old</strong> and agree to keep
                  conversations respectful under the community guidelines.
                </span>
              </label>

              {ageError && (
                <p className="text-xs font-medium text-red-700 dark:text-red-400">
                  Please confirm that you are 18+ years old before starting a chat.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
              >
                <span>Start Chatting</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {friends.length > 0 && (
                <a
                  href="#friends"
                  className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  {onlineFriendIds.length > 0
                    ? `${onlineFriendIds.length} saved friend online`
                    : `${friends.length} saved friends`}
                </a>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* Full-Width 4-Column Metrics & Architecture Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-zinc-200 dark:border-zinc-800 py-8">
        <div className="space-y-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Online Right Now</span>
          <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {stats.onlineCount}
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Live connected sessions</p>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Waiting in Queue</span>
          <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {stats.waitingCount}
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Ready to match instantly</p>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Message Storage</span>
          <p className="font-mono tabular-nums text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            0 sec
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Wiped when you disconnect</p>
        </div>

        <div className="space-y-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Sign-Up Required</span>
          <p className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            None
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">No email, phone, or profile</p>
        </div>
      </section>

      {/* Section 01: How It Works */}
      <section id="how-it-works" className="py-14 border-b border-zinc-200 dark:border-zinc-800">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
          <div className="lg:col-span-4 space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              How rustrangers Works
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Built for unhurried text conversations without noisy video streams, follower counts,
              or algorithmic feeds.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-zinc-200 dark:divide-zinc-800">
            <div className="pb-6 flex flex-col sm:flex-row sm:items-start gap-4">
              <span className="font-mono tabular-nums text-sm font-semibold text-orange-700 dark:text-orange-400 shrink-0 w-10">
                01.
              </span>
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  One-Click Instant Pairing
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Confirm you are 18+ and click Start Chatting. The real-time WebSocket queue pairs
                  you with the next available stranger right away—no profiles or forms required.
                </p>
              </div>
            </div>

            <div className="py-6 flex flex-col sm:flex-row sm:items-start gap-4">
              <span className="font-mono tabular-nums text-sm font-semibold text-orange-700 dark:text-orange-400 shrink-0 w-10">
                02.
              </span>
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Ephemeral Text in Bangla or English
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Messages travel over a live WebSocket room in memory only. Neither participant sees
                  personal details, and the moment either user leaves or skips to the next stranger,
                  the conversation vanishes.
                </p>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row sm:items-start gap-4">
              <span className="font-mono tabular-nums text-sm font-semibold text-orange-700 dark:text-orange-400 shrink-0 w-10">
                03.
              </span>
              <div className="space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Unlock Mutual Local Friends
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  After exchanging at least three messages each, the Add Friend option unlocks. If
                  both people accept, you save each other locally in your browser so you can see
                  when they are online and invite them back into a direct chat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 02: Safety & Community Guidelines */}
      <section
        id="safety"
        className="py-14 border-b border-zinc-200 dark:border-zinc-800 grid lg:grid-cols-12 gap-8 lg:gap-12"
      >
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-orange-700 dark:text-orange-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Safety & Privacy Architecture</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Respectful space by default
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Anonymity works only when everyone feels safe. rustrangers keeps your identity private
            while giving you immediate control to skip, block, or report abuse.
          </p>
        </div>

        <div id="guidelines" className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Strictly 18+ Community
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              You must be 18 years or older to enter a chat. Suspected underage users can be
              reported immediately from the chat toolbar.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Zero Tolerance for Abuse
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Harassment, hate speech, non-consensual sexual content, doxxing, and spam links are
              prohibited in both English and Bangla.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Report & Instant Block
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Reporting a peer ends the chat immediately, blocks them from re-matching with you, and
              attaches only the last 10 messages for safety review.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-5 space-y-2">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
              No Analytics Trackers
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              We do not embed social tracking pixels, ad networks, or persistent server chat logs.
              Saved friends live strictly in your browser storage.
            </p>
          </div>
        </div>
      </section>

      {/* Section 03: Saved Friends */}
      <section id="friends" className="py-14">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-orange-700 dark:text-orange-400">
              <UserPlus className="w-4 h-4" />
              <span>Browser-Local Friends</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Your Saved Friends
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Friends you connect with in a chat are stored locally on this device. When they open
              rustrangers, their status updates in real time so you can invite them directly.
            </p>

            <div className="pt-2 space-y-2">
              <label
                htmlFor="my-alias-input"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Your Friend Display Alias
              </label>
              <input
                id="my-alias-input"
                type="text"
                maxLength={24}
                value={myAlias}
                onChange={(e) => onChangeMyAlias(e.target.value)}
                placeholder="e.g. Night Owl"
                className="w-full max-w-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#131720] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-orange-700 dark:focus:border-orange-500"
              />
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Shown only when you send a friend request or invite a saved friend.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {inviteFeedback && (
              <div className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#131720] px-4 py-3 text-sm text-zinc-800 dark:text-zinc-200">
                <span>{inviteFeedback}</span>
                <button
                  type="button"
                  onClick={onDismissInviteFeedback}
                  aria-label="Dismiss message"
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {friends.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] p-8 text-center space-y-3">
                <Globe className="w-8 h-8 text-zinc-400 mx-auto" />
                <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-50">
                  No saved friends yet
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                  Start a random chat and exchange at least three messages each to unlock the Add
                  Friend button. Mutual friends appear right here.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131720] divide-y divide-zinc-200 dark:divide-zinc-800">
                {friends.map((friend) => {
                  const isOnline = onlineFriendIds.includes(friend.profileId);
                  return (
                    <div
                      key={friend.profileId}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span className="font-display font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                            {friend.alias}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                isOnline ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-600'
                              }`}
                              aria-hidden="true"
                            />
                            <span>{isOnline ? 'Online' : 'Offline'}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                          <span>Added {new Date(friend.addedAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={!isOnline}
                          onClick={() => onInviteFriend(friend.profileId)}
                          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Invite to Chat
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFriend(friend.profileId)}
                          aria-label={`Remove ${friend.alias}`}
                          className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
