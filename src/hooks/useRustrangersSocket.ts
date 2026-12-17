import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChatMessage,
  ChatPhase,
  IncomingFriendInvite,
  MatchInfo,
  MatchPreferences,
  SavedFriend,
  ServerStats,
} from '../types/chat';

const STORAGE_KEYS = {
  PROFILE_ID: 'rustrangers_profile_id',
  MY_ALIAS: 'rustrangers_my_alias',
  FRIENDS: 'rustrangers_friends',
  BLOCKED: 'rustrangers_blocked',
} as const;

function getOrCreateProfileId(): string {
  const existing = localStorage.getItem(STORAGE_KEYS.PROFILE_ID);
  if (existing && existing.length >= 8) return existing;
  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `rr_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(STORAGE_KEYS.PROFILE_ID, generated);
  return generated;
}

function loadSavedFriends(): SavedFriend[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FRIENDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadBlockedProfiles(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BLOCKED);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sha256Fallback(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';

  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let padded = ascii + '\x80';
  while ((padded.length % 64) - 56) padded += '\x00';
  for (let i = 0; i < padded.length; i++) {
    const j = padded.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

async function solveChallenge(nonce: string, difficulty: number): Promise<string> {
  const prefix = '0'.repeat(Math.max(1, difficulty));
  const useSubtle =
    typeof crypto !== 'undefined' &&
    typeof crypto.subtle !== 'undefined' &&
    typeof TextEncoder !== 'undefined';
  const encoder = useSubtle ? new TextEncoder() : null;

  for (let attempt = 0; attempt < 150000; attempt++) {
    const candidate = attempt.toString(36);
    const input = `${nonce}:${candidate}`;
    let hex = '';
    if (useSubtle && encoder) {
      const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
      const bytes = new Uint8Array(digest);
      for (let i = 0; i < bytes.length; i++) {
        hex += bytes[i].toString(16).padStart(2, '0');
      }
    } else {
      hex = sha256Fallback(input);
    }
    if (hex.startsWith(prefix)) {
      return candidate;
    }
  }
  return '0';
}

export type FriendRequestState = 'idle' | 'sent' | 'incoming' | 'confirmed' | 'declined';

export function useRustrangersSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);
  const pendingAliasRef = useRef('Friendly Stranger');
  const challengeNonceRef = useRef<string>('');
  const challengeDifficultyRef = useRef<number>(2);
  const searchSeqRef = useRef<number>(0);

  const [profileId] = useState<string>(() => getOrCreateProfileId());
  const [myAlias, setMyAliasState] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.MY_ALIAS) || 'Stranger'
  );
  const [ageConfirmed, setAgeConfirmed] = useState<boolean>(false);
  const [friends, setFriends] = useState<SavedFriend[]>(() => loadSavedFriends());
  const [blockedProfiles, setBlockedProfiles] = useState<string[]>(() => loadBlockedProfiles());
  const [onlineFriendIds, setOnlineFriendIds] = useState<string[]>([]);

  const [wsConnected, setWsConnected] = useState(false);
  const [stats, setStats] = useState<ServerStats | null>(null);

  const [phase, setPhase] = useState<ChatPhase>('lobby');
  const [matchInfo, setMatchInfo] = useState<MatchInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isPeerTyping, setIsPeerTyping] = useState(false);
  const [progress, setProgress] = useState({
    myCount: 0,
    peerCount: 0,
    threshold: 3,
    friendUnlocked: false,
  });
  const [friendRequestState, setFriendRequestState] = useState<FriendRequestState>('idle');
  const [incomingFriendAlias, setIncomingFriendAlias] = useState('');
  const [incomingInvite, setIncomingInvite] = useState<IncomingFriendInvite | null>(null);
  const [endReason, setEndReason] = useState<
    'left' | 'disconnected' | 'reported' | 'blocked' | null
  >(null);
  const [hasActionedPeer, setHasActionedPeer] = useState<'blocked' | 'reported' | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [maskWarning, setMaskWarning] = useState<string | null>(null);
  const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);

  const friendsRef = useRef(friends);
  friendsRef.current = friends;
  const blockedRef = useRef(blockedProfiles);
  blockedRef.current = blockedProfiles;

  const setMyAlias = useCallback((alias: string) => {
    const cleaned = alias.slice(0, 24);
    setMyAliasState(cleaned);
    localStorage.setItem(STORAGE_KEYS.MY_ALIAS, cleaned || 'Stranger');
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem('rustrangers_age_confirmed');
    } catch {
      // ignore storage errors
    }
  }, []);

  const sendRaw = useCallback((payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const appendSystemMessage = useCallback((text: string) => {
    const id = `sys_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setMessages((prev) => [
      ...prev,
      { id, sender: 'system', text, timestamp: Date.now() },
    ]);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FRIENDS, JSON.stringify(friends));
    sendRaw({
      type: 'friends:sync',
      friendIds: friends.map((f) => f.profileId),
    });
  }, [friends, sendRaw]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BLOCKED, JSON.stringify(blockedProfiles));
  }, [blockedProfiles]);

  useEffect(() => {
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) return;
        reconnectAttemptRef.current = 0;
        setWsConnected(true);
        setErrorBanner(null);

        ws.send(
          JSON.stringify({
            type: 'hello',
            profileId,
            blockedProfiles: blockedRef.current,
          })
        );
        ws.send(
          JSON.stringify({
            type: 'friends:sync',
            friendIds: friendsRef.current.map((f) => f.profileId),
          })
        );
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(event.data as string) as Record<string, unknown>;
        } catch {
          return;
        }

        const type = typeof data.type === 'string' ? data.type : '';

        switch (type) {
          case 'session:ready': {
            if (typeof data.challengeNonce === 'string') {
              challengeNonceRef.current = data.challengeNonce;
            }
            if (typeof data.challengeDifficulty === 'number' && data.challengeDifficulty > 0) {
              challengeDifficultyRef.current = data.challengeDifficulty;
            }
            break;
          }

          case 'session:challenge': {
            if (typeof data.challengeNonce === 'string') {
              challengeNonceRef.current = data.challengeNonce;
            }
            break;
          }

          case 'stats:update': {
            setStats({
              onlineCount: Math.max(0, Number(data.onlineCount) || 0),
              activeRooms: Math.max(0, Number(data.activeRooms) || 0),
              waitingCount: Math.max(0, Number(data.waitingCount) || 0),
            });
            break;
          }

          case 'friends:status': {
            const ids = Array.isArray(data.onlineIds)
              ? data.onlineIds.filter((x): x is string => typeof x === 'string')
              : [];
            setOnlineFriendIds(ids);
            break;
          }

          case 'queue:searching': {
            setPhase('searching');
            setMatchInfo(null);
            setMessages([]);
            setIsPeerTyping(false);
            setEndReason(null);
            setHasActionedPeer(null);
            setMaskWarning(null);
            setFriendRequestState('idle');
            break;
          }

          case 'queue:cancelled': {
            setPhase((prev) => (prev === 'searching' ? 'lobby' : prev));
            break;
          }

          case 'queue:rate_limited': {
            if (typeof data.challengeNonce === 'string') {
              challengeNonceRef.current = data.challengeNonce;
            }
            if (typeof data.message === 'string') {
              setErrorBanner(data.message);
            }
            setPhase((prev) => (prev === 'searching' ? 'lobby' : prev));
            break;
          }

          case 'match:found': {
            const sharedInterests = Array.isArray(data.sharedInterests)
              ? data.sharedInterests.filter((x): x is string => typeof x === 'string')
              : [];
            const isFriendRoom = Boolean(data.isFriendRoom);
            const friendAlias =
              typeof data.friendAlias === 'string' ? data.friendAlias : undefined;
            const peerRegion =
              data.peerRegion === 'bangladesh' ? 'bangladesh' : 'worldwide';
            const peerLanguage =
              data.peerLanguage === 'en' || data.peerLanguage === 'bn'
                ? data.peerLanguage
                : 'any';
            const threshold = Number(data.unlockThreshold) || 3;

            setMatchInfo({
              roomId: String(data.roomId || ''),
              peerRegion,
              peerLanguage,
              sharedInterests,
              isFriendRoom,
              friendAlias,
              unlockThreshold: threshold,
            });
            setPhase('chatting');
            setEndReason(null);
            setHasActionedPeer(null);
            setIsPeerTyping(false);
            setMaskWarning(null);
            setErrorBanner(null);
            setFriendRequestState(isFriendRoom ? 'confirmed' : 'idle');
            setIncomingFriendAlias('');
            setProgress({
              myCount: 0,
              peerCount: 0,
              threshold,
              friendUnlocked: isFriendRoom,
            });

            const intro = isFriendRoom
              ? `Reconnected with ${friendAlias || 'your saved friend'}. Say hello!`
              : 'Connected to a stranger. Say hello!';

            setMessages([
              {
                id: `sys_match_${Date.now()}`,
                sender: 'system',
                text: intro,
                timestamp: Date.now(),
              },
            ]);
            break;
          }

          case 'chat:message_ack': {
            const msgId = typeof data.id === 'string' ? data.id : '';
            const text = typeof data.text === 'string' ? data.text : '';
            const masked = Boolean(data.masked);
            if (msgId) {
              setMessages((prev) =>
                prev.map((m) => (m.id === msgId ? { ...m, text, masked } : m))
              );
            }
            if (masked && typeof data.warning === 'string') {
              setMaskWarning(data.warning);
            }
            break;
          }

          case 'chat:message': {
            const msgId = String(data.id || `msg_${Date.now()}`);
            const text = typeof data.text === 'string' ? data.text : '';
            const timestamp = Number(data.timestamp) || Date.now();
            setIsPeerTyping(false);
            setMessages((prev) => {
              if (prev.some((m) => m.id === msgId)) return prev;
              return [
                ...prev,
                { id: msgId, sender: 'stranger', text, timestamp, reactions: {} },
              ];
            });
            if (document.visibilityState === 'visible') {
              sendRaw({ type: 'chat:seen', messageId: msgId });
            }
            break;
          }

          case 'chat:seen': {
            const messageId = typeof data.messageId === 'string' ? data.messageId : '';
            if (!messageId) break;
            setMessages((prev) =>
              prev.map((m) => (m.id === messageId ? { ...m, seen: true } : m))
            );
            break;
          }

          case 'chat:reaction': {
            const messageId = typeof data.messageId === 'string' ? data.messageId : '';
            const emoji = typeof data.emoji === 'string' ? data.emoji : '';
            const active = Boolean(data.active);
            if (!messageId || !emoji) break;
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id !== messageId) return m;
                const current = m.reactions?.[emoji] ?? { count: 0, mine: false };
                const nextPeer = active ? 1 : 0;
                const nextCount = nextPeer + (current.mine ? 1 : 0);
                const nextReactions = { ...(m.reactions ?? {}) };
                if (nextCount <= 0) {
                  delete nextReactions[emoji];
                } else {
                  nextReactions[emoji] = { count: nextCount, mine: current.mine };
                }
                return { ...m, reactions: nextReactions };
              })
            );
            break;
          }

          case 'chat:typing': {
            setIsPeerTyping(Boolean(data.isTyping));
            break;
          }

          case 'chat:progress': {
            const unlocked = Boolean(data.friendUnlocked);
            setProgress({
              myCount: Number(data.myCount) || 0,
              peerCount: Number(data.peerCount) || 0,
              threshold: Number(data.threshold) || 3,
              friendUnlocked: unlocked,
            });
            break;
          }

          case 'chat:ended': {
            const reason =
              data.reason === 'reported'
                ? 'reported'
                : data.reason === 'blocked'
                  ? 'blocked'
                  : data.reason === 'disconnected'
                    ? 'disconnected'
                    : 'left';
            setIsPeerTyping(false);
            setMaskWarning(null);
            setEndReason(reason);
            setPhase('ended');
            setMessages([
              {
                id: `sys_end_${Date.now()}`,
                sender: 'system',
                text:
                  reason === 'disconnected'
                    ? 'Stranger disconnected. Messages from this session have been cleared from your screen. You can still Block or Report this user above.'
                    : 'Stranger left the conversation. Messages from this session have been cleared from your screen. You can still Block or Report this user above.',
                timestamp: Date.now(),
              },
            ]);
            break;
          }

          case 'chat:blocked_confirmed': {
            if (typeof data.blockedProfileId === 'string' && data.blockedProfileId) {
              const blockedId = data.blockedProfileId;
              setBlockedProfiles((prev) =>
                prev.includes(blockedId) ? prev : [...prev, blockedId]
              );
            }
            setIsPeerTyping(false);
            setMaskWarning(null);
            setHasActionedPeer('blocked');
            setEndReason('blocked');
            setPhase('ended');
            setMessages([
              {
                id: `sys_blocked_${Date.now()}`,
                sender: 'system',
                text: 'User blocked. Messages from this conversation have been cleared from your screen.',
                timestamp: Date.now(),
              },
            ]);
            break;
          }

          case 'chat:error': {
            if (typeof data.message === 'string') {
              setErrorBanner(data.message);
            }
            break;
          }

          case 'friend:incoming': {
            const fromAlias =
              typeof data.fromAlias === 'string' ? data.fromAlias : 'Stranger';
            setIncomingFriendAlias(fromAlias);
            setFriendRequestState('incoming');
            break;
          }

          case 'friend:declined': {
            setFriendRequestState('declined');
            appendSystemMessage('Stranger declined the friend request.');
            break;
          }

          case 'friend:confirmed': {
            const peerProfileId =
              typeof data.peerProfileId === 'string' ? data.peerProfileId : '';
            const peerAlias =
              typeof data.peerAlias === 'string' ? data.peerAlias : 'Friendly Stranger';
            const peerRegion =
              data.peerRegion === 'bangladesh' ? 'bangladesh' : 'worldwide';
            if (peerProfileId) {
              setFriends((prev) => {
                const exists = prev.some((f) => f.profileId === peerProfileId);
                if (exists) {
                  return prev.map((f) =>
                    f.profileId === peerProfileId
                      ? { ...f, alias: peerAlias, lastRegion: peerRegion }
                      : f
                  );
                }
                return [
                  {
                    profileId: peerProfileId,
                    alias: peerAlias,
                    addedAt: Date.now(),
                    lastRegion: peerRegion,
                  },
                  ...prev,
                ];
              });
            }
            setFriendRequestState('confirmed');
            appendSystemMessage(
              `Saved ${peerAlias} to your local Friends list in this browser.`
            );
            break;
          }

          case 'friend:invite_received': {
            const inviteId = typeof data.inviteId === 'string' ? data.inviteId : '';
            const fromProfileId =
              typeof data.fromProfileId === 'string' ? data.fromProfileId : '';
            const fromAlias =
              typeof data.fromAlias === 'string' ? data.fromAlias : 'Saved Friend';
            if (inviteId && fromProfileId) {
              setIncomingInvite({ inviteId, fromProfileId, fromAlias });
            }
            break;
          }

          case 'friend:invite_sent': {
            setInviteFeedback('Chat invite sent. Waiting for your friend to accept.');
            break;
          }

          case 'friend:invite_unavailable': {
            setInviteFeedback('Your friend is currently busy in another chat or offline.');
            break;
          }

          case 'friend:invite_declined': {
            setInviteFeedback('Your friend declined the chat invite.');
            break;
          }

          case 'chat:report_submitted': {
            if (typeof data.blockedProfileId === 'string' && data.blockedProfileId) {
              const blockedId = data.blockedProfileId;
              setBlockedProfiles((prev) =>
                prev.includes(blockedId) ? prev : [...prev, blockedId]
              );
            }
            setIsPeerTyping(false);
            setMaskWarning(null);
            setHasActionedPeer('reported');
            setEndReason('reported');
            setPhase('ended');
            setMessages([
              {
                id: `sys_report_${Date.now()}`,
                sender: 'system',
                text: 'Safety report submitted and user blocked. Messages from this conversation have been cleared from your screen.',
                timestamp: Date.now(),
              },
            ]);
            break;
          }

          default:
            break;
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setWsConnected(false);
        setStats(null);
        const delay = Math.min(1000 * Math.pow(1.6, reconnectAttemptRef.current), 8000);
        reconnectAttemptRef.current += 1;
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [appendSystemMessage, profileId, sendRaw]);

  const startSearch = useCallback(
    async (prefs: MatchPreferences) => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        setErrorBanner('Connecting to real-time server. Please try again in a moment.');
        setPhase('lobby');
        return;
      }

      const seq = ++searchSeqRef.current;
      setErrorBanner(null);
      setMaskWarning(null);
      setPhase('searching');
      setMessages([]);
      setMatchInfo(null);
      setEndReason(null);
      setHasActionedPeer(null);

      const nonce = challengeNonceRef.current;
      const difficulty = challengeDifficultyRef.current;
      const challengeSolution = nonce ? await solveChallenge(nonce, difficulty) : '0';

      if (seq !== searchSeqRef.current) {
        return;
      }

      const sent = sendRaw({
        type: 'queue:join',
        region: prefs.region,
        language: prefs.language,
        interests: prefs.interests,
        challengeSolution,
      });
      if (!sent) {
        setErrorBanner('Connecting to real-time server. Please try again in a moment.');
        setPhase('lobby');
      }
    },
    [sendRaw]
  );

  const cancelSearch = useCallback(() => {
    searchSeqRef.current += 1;
    sendRaw({ type: 'queue:leave' });
    setPhase('lobby');
  }, [sendRaw]);

  const sendMessage = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return false;
      setErrorBanner(null);
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      setMessages((prev) => [
        ...prev,
        { id, sender: 'me', text: cleaned, timestamp: Date.now() },
      ]);
      sendRaw({ type: 'chat:message', id, text: cleaned });
      return true;
    },
    [sendRaw]
  );

  const sendTyping = useCallback(
    (isTyping: boolean) => {
      sendRaw({ type: 'chat:typing', isTyping });
    },
    [sendRaw]
  );

  const toggleReaction = useCallback(
    (messageId: string, emoji: string) => {
      let nextMine = true;
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const current = m.reactions?.[emoji] ?? { count: 0, mine: false };
          nextMine = !current.mine;
          const nextCount = Math.max(0, current.count + (nextMine ? 1 : -1));
          const nextReactions = { ...(m.reactions ?? {}) };
          if (nextCount <= 0) {
            delete nextReactions[emoji];
          } else {
            nextReactions[emoji] = { count: nextCount, mine: nextMine };
          }
          return { ...m, reactions: nextReactions };
        })
      );
      sendRaw({ type: 'chat:reaction', messageId, emoji, active: nextMine });
    },
    [sendRaw]
  );

  const leaveChat = useCallback(() => {
    searchSeqRef.current += 1;
    sendRaw({ type: 'chat:leave' });
    setIsPeerTyping(false);
    setEndReason('left');
    setHasActionedPeer(null);
    setMaskWarning(null);
    setPhase('lobby');
    setMessages([]);
    setMatchInfo(null);
  }, [sendRaw]);

  const nextStranger = useCallback(
    (prefs: MatchPreferences) => {
      void startSearch(prefs);
    },
    [startSearch]
  );

  const requestFriend = useCallback(
    (alias: string) => {
      const finalAlias = alias.trim() || myAlias || 'Stranger';
      pendingAliasRef.current = finalAlias;
      setFriendRequestState('sent');
      sendRaw({ type: 'friend:request', alias: finalAlias });
      appendSystemMessage('Friend request sent to stranger.');
    },
    [appendSystemMessage, myAlias, sendRaw]
  );

  const respondFriend = useCallback(
    (accept: boolean, alias: string) => {
      const finalAlias = alias.trim() || myAlias || 'Stranger';
      sendRaw({
        type: 'friend:respond',
        accept,
        myAlias: finalAlias,
        peerAlias: incomingFriendAlias || 'Friendly Stranger',
      });
      if (!accept) {
        setFriendRequestState('idle');
        appendSystemMessage('You declined the friend request.');
      }
    },
    [appendSystemMessage, incomingFriendAlias, myAlias, sendRaw]
  );

  const inviteFriend = useCallback(
    (targetProfileId: string) => {
      setInviteFeedback(null);
      sendRaw({
        type: 'friend:invite',
        targetProfileId,
        fromAlias: myAlias || 'Saved Friend',
      });
    },
    [myAlias, sendRaw]
  );

  const respondInvite = useCallback(
    (inviteId: string, accept: boolean) => {
      sendRaw({
        type: 'friend:invite_respond',
        inviteId,
        accept,
        myAlias: myAlias || 'Saved Friend',
      });
      setIncomingInvite(null);
    },
    [myAlias, sendRaw]
  );

  const removeFriend = useCallback((targetProfileId: string) => {
    setFriends((prev) => prev.filter((f) => f.profileId !== targetProfileId));
  }, []);

  const blockStranger = useCallback(() => {
    sendRaw({ type: 'chat:block' });
  }, [sendRaw]);

  const submitReport = useCallback(
    (reason: string, details: string) => {
      sendRaw({ type: 'chat:report', reason, details });
    },
    [sendRaw]
  );

  const clearMaskWarning = useCallback(() => {
    setMaskWarning(null);
  }, []);

  return {
    profileId,
    myAlias,
    setMyAlias,
    ageConfirmed,
    setAgeConfirmed,
    wsConnected,
    stats,
    phase,
    matchInfo,
    messages,
    isPeerTyping,
    progress,
    friendRequestState,
    incomingFriendAlias,
    friends,
    onlineFriendIds,
    incomingInvite,
    endReason,
    hasActionedPeer,
    errorBanner,
    setErrorBanner,
    maskWarning,
    clearMaskWarning,
    inviteFeedback,
    setInviteFeedback,
    startSearch,
    cancelSearch,
    sendMessage,
    sendTyping,
    toggleReaction,
    leaveChat,
    nextStranger,
    requestFriend,
    respondFriend,
    inviteFriend,
    respondInvite,
    removeFriend,
    blockStranger,
    submitReport,
  };
}
