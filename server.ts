import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';

dotenv.config();

type MatchRegion = 'worldwide' | 'bangladesh';
type MatchLanguage = 'any' | 'en' | 'bn';
type ClientStatus = 'idle' | 'searching' | 'chatting';

interface MatchPreferences {
  region: MatchRegion;
  language: MatchLanguage;
  interests: string[];
}

interface EphemeralMessage {
  senderSocketId: string;
  text: string;
  timestamp: number;
}

interface ClientSession {
  socketId: string;
  profileId: string;
  ws: WebSocket;
  status: ClientStatus;
  roomId: string | null;
  preferences: MatchPreferences;
  watchedFriends: Set<string>;
  blockedProfiles: Set<string>;
  joinedQueueAt: number;
  recentSendTimestamps: number[];
}

interface ChatRoom {
  id: string;
  participants: [string, string];
  messageCounts: Record<string, number>;
  recentMessages: EphemeralMessage[];
  friendRequestedBy: Set<string>;
  friendUnlocked: boolean;
  sharedInterests: string[];
  isFriendRoom: boolean;
  createdAt: number;
}

interface PendingInvite {
  inviteId: string;
  fromSocketId: string;
  fromProfileId: string;
  fromAlias: string;
  targetProfileId: string;
  createdAt: number;
}

interface ModerationReport {
  id: string;
  reason: string;
  details: string;
  reporterProfileId: string;
  reportedProfileId: string;
  snapshot: EphemeralMessage[];
  createdAt: number;
}

const FRIEND_UNLOCK_THRESHOLD = 3; // 3 messages from each participant
const PORT = Number(process.env.PORT || 3000);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const clients = new Map<string, ClientSession>();
const rooms = new Map<string, ChatRoom>();
const waitingQueue: string[] = [];
const pendingInvites = new Map<string, PendingInvite>();
const moderationReports: ModerationReport[] = [];

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getStatsPayload() {
  return {
    type: 'stats:update',
    onlineCount: clients.size,
    activeRooms: rooms.size,
    waitingCount: waitingQueue.length,
  };
}

function broadcastStats(): void {
  const payload = getStatsPayload();
  for (const client of clients.values()) {
    sendJson(client.ws, payload);
  }
}

function isProfileOnline(profileId: string): boolean {
  for (const client of clients.values()) {
    if (client.profileId === profileId && client.ws.readyState === WebSocket.OPEN) {
      return true;
    }
  }
  return false;
}

function sendFriendStatuses(client: ClientSession): void {
  const onlineIds: string[] = [];
  for (const friendId of client.watchedFriends) {
    if (isProfileOnline(friendId)) {
      onlineIds.push(friendId);
    }
  }
  sendJson(client.ws, {
    type: 'friends:status',
    onlineIds,
  });
}

function notifyWatchersOfProfile(profileId: string): void {
  if (!profileId) return;
  for (const client of clients.values()) {
    if (client.watchedFriends.has(profileId)) {
      sendFriendStatuses(client);
    }
  }
}

function sanitizeInterests(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim().toLowerCase().slice(0, 24);
    if (cleaned.length >= 2) {
      unique.add(cleaned);
    }
    if (unique.size >= 5) break;
  }
  return Array.from(unique);
}

function removeFromQueue(socketId: string): void {
  const idx = waitingQueue.indexOf(socketId);
  if (idx !== -1) {
    waitingQueue.splice(idx, 1);
  }
}

function closeRoom(roomId: string, initiatorSocketId: string | null, reason: 'left' | 'disconnected' | 'reported'): void {
  const room = rooms.get(roomId);
  if (!room) return;
  rooms.delete(roomId);

  for (const participantId of room.participants) {
    const member = clients.get(participantId);
    if (!member) continue;
    member.roomId = null;
    member.status = 'idle';

    if (participantId !== initiatorSocketId) {
      sendJson(member.ws, {
        type: 'chat:ended',
        reason,
      });
    }
  }

  // Wipe volatile message history immediately
  room.recentMessages.length = 0;
  broadcastStats();
}

function isLanguageCompatible(a: MatchLanguage, b: MatchLanguage): boolean {
  if (a === 'any' || b === 'any') return true;
  return a === b;
}

function isRegionCompatible(a: MatchRegion, b: MatchRegion): boolean {
  if (a === 'bangladesh' && b !== 'bangladesh') return false;
  if (b === 'bangladesh' && a !== 'bangladesh') return false;
  return true;
}

function tryMatchFromQueue(seeker: ClientSession): boolean {
  let bestCandidate: ClientSession | null = null;
  let bestScore = -1;

  for (const candidateId of waitingQueue) {
    if (candidateId === seeker.socketId) continue;
    const candidate = clients.get(candidateId);
    if (!candidate || candidate.ws.readyState !== WebSocket.OPEN || candidate.status !== 'searching') {
      continue;
    }
    if (seeker.blockedProfiles.has(candidate.profileId) || candidate.blockedProfiles.has(seeker.profileId)) {
      continue;
    }
    if (!isRegionCompatible(seeker.preferences.region, candidate.preferences.region)) {
      continue;
    }
    if (!isLanguageCompatible(seeker.preferences.language, candidate.preferences.language)) {
      continue;
    }

    let score = 0;
    const shared = seeker.preferences.interests.filter((tag) =>
      candidate.preferences.interests.includes(tag)
    );
    score += shared.length * 10;
    if (seeker.preferences.language === candidate.preferences.language) {
      score += 3;
    }
    if (seeker.preferences.region === candidate.preferences.region) {
      score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestCandidate = candidate;
    }
  }

  if (!bestCandidate) {
    return false;
  }

  removeFromQueue(seeker.socketId);
  removeFromQueue(bestCandidate.socketId);

  const sharedInterests = seeker.preferences.interests.filter((tag) =>
    bestCandidate!.preferences.interests.includes(tag)
  );

  const roomId = crypto.randomUUID();
  const room: ChatRoom = {
    id: roomId,
    participants: [seeker.socketId, bestCandidate.socketId],
    messageCounts: {
      [seeker.socketId]: 0,
      [bestCandidate.socketId]: 0,
    },
    recentMessages: [],
    friendRequestedBy: new Set<string>(),
    friendUnlocked: false,
    sharedInterests,
    isFriendRoom: false,
    createdAt: Date.now(),
  };

  rooms.set(roomId, room);
  seeker.status = 'chatting';
  seeker.roomId = roomId;
  bestCandidate.status = 'chatting';
  bestCandidate.roomId = roomId;

  sendJson(seeker.ws, {
    type: 'match:found',
    roomId,
    peerRegion: bestCandidate.preferences.region,
    peerLanguage: bestCandidate.preferences.language,
    sharedInterests,
    isFriendRoom: false,
    unlockThreshold: FRIEND_UNLOCK_THRESHOLD,
  });

  sendJson(bestCandidate.ws, {
    type: 'match:found',
    roomId,
    peerRegion: seeker.preferences.region,
    peerLanguage: seeker.preferences.language,
    sharedInterests,
    isFriendRoom: false,
    unlockThreshold: FRIEND_UNLOCK_THRESHOLD,
  });

  broadcastStats();
  return true;
}

function findPeerSocket(room: ChatRoom, mySocketId: string): ClientSession | null {
  const peerId = room.participants[0] === mySocketId ? room.participants[1] : room.participants[0];
  return clients.get(peerId) ?? null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlineCount: clients.size,
      activeRooms: rooms.size,
      waitingCount: waitingQueue.length,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const socketId = crypto.randomUUID();
    const session: ClientSession = {
      socketId,
      profileId: socketId,
      ws,
      status: 'idle',
      roomId: null,
      preferences: {
        region: 'worldwide',
        language: 'any',
        interests: [],
      },
      watchedFriends: new Set<string>(),
      blockedProfiles: new Set<string>(),
      joinedQueueAt: 0,
      recentSendTimestamps: [],
    };

    clients.set(socketId, session);
    sendJson(ws, { type: 'session:ready', socketId });
    broadcastStats();

    ws.on('message', (rawData) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawData.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const eventType = typeof data.type === 'string' ? data.type : '';

      switch (eventType) {
        case 'hello': {
          const prevProfileId = session.profileId;
          if (typeof data.profileId === 'string' && data.profileId.trim().length >= 8) {
            session.profileId = data.profileId.trim().slice(0, 64);
          }
          if (Array.isArray(data.blockedProfiles)) {
            for (const id of data.blockedProfiles) {
              if (typeof id === 'string' && id.trim()) {
                session.blockedProfiles.add(id.trim().slice(0, 64));
              }
            }
          }
          if (prevProfileId !== session.profileId) {
            notifyWatchersOfProfile(prevProfileId);
            notifyWatchersOfProfile(session.profileId);
          }
          sendJson(ws, getStatsPayload());
          break;
        }

        case 'friends:sync': {
          session.watchedFriends.clear();
          if (Array.isArray(data.friendIds)) {
            for (const id of data.friendIds) {
              if (typeof id === 'string' && id.trim()) {
                session.watchedFriends.add(id.trim().slice(0, 64));
              }
            }
          }
          sendFriendStatuses(session);
          break;
        }

        case 'queue:join': {
          if (session.roomId) {
            closeRoom(session.roomId, session.socketId, 'left');
          }
          removeFromQueue(session.socketId);

          const region: MatchRegion = data.region === 'bangladesh' ? 'bangladesh' : 'worldwide';
          const language: MatchLanguage =
            data.language === 'en' || data.language === 'bn' ? data.language : 'any';
          const interests = sanitizeInterests(data.interests);

          session.preferences = { region, language, interests };
          session.status = 'searching';
          session.joinedQueueAt = Date.now();

          if (!tryMatchFromQueue(session)) {
            waitingQueue.push(session.socketId);
            sendJson(ws, {
              type: 'queue:searching',
              region,
              language,
              interests,
            });
            broadcastStats();
          }
          break;
        }

        case 'queue:leave': {
          removeFromQueue(session.socketId);
          if (session.status === 'searching') {
            session.status = 'idle';
          }
          sendJson(ws, { type: 'queue:cancelled' });
          broadcastStats();
          break;
        }

        case 'chat:message': {
          if (!session.roomId) return;
          const room = rooms.get(session.roomId);
          if (!room) return;

          const text = typeof data.text === 'string' ? data.text.trim() : '';
          if (!text || text.length > 2000) return;

          // Anti-flood rate limit: max 6 messages in 3 seconds
          const now = Date.now();
          session.recentSendTimestamps = session.recentSendTimestamps.filter((ts) => now - ts < 3000);
          if (session.recentSendTimestamps.length >= 6) {
            sendJson(ws, {
              type: 'chat:error',
              message: 'You are sending messages too quickly. Please pause for a moment.',
            });
            return;
          }
          session.recentSendTimestamps.push(now);

          const msgId = typeof data.id === 'string' ? data.id : crypto.randomUUID();
          room.messageCounts[session.socketId] = (room.messageCounts[session.socketId] || 0) + 1;
          room.recentMessages.push({
            senderSocketId: session.socketId,
            text,
            timestamp: now,
          });
          if (room.recentMessages.length > 10) {
            room.recentMessages.shift();
          }

          const peer = findPeerSocket(room, session.socketId);
          if (peer) {
            sendJson(peer.ws, {
              type: 'chat:message',
              id: msgId,
              text,
              timestamp: now,
            });
          }

          // Broadcast progress toward friend unlock
          const [p1, p2] = room.participants;
          const p1Count = room.messageCounts[p1] || 0;
          const p2Count = room.messageCounts[p2] || 0;
          const newlyUnlocked =
            !room.friendUnlocked &&
            !room.isFriendRoom &&
            p1Count >= FRIEND_UNLOCK_THRESHOLD &&
            p2Count >= FRIEND_UNLOCK_THRESHOLD;

          if (newlyUnlocked) {
            room.friendUnlocked = true;
          }

          for (const participantId of room.participants) {
            const member = clients.get(participantId);
            if (!member) continue;
            const otherId = participantId === p1 ? p2 : p1;
            sendJson(member.ws, {
              type: 'chat:progress',
              myCount: room.messageCounts[participantId] || 0,
              peerCount: room.messageCounts[otherId] || 0,
              threshold: FRIEND_UNLOCK_THRESHOLD,
              friendUnlocked: room.friendUnlocked,
            });
          }
          break;
        }

        case 'chat:typing': {
          if (!session.roomId) return;
          const room = rooms.get(session.roomId);
          if (!room) return;
          const peer = findPeerSocket(room, session.socketId);
          if (peer) {
            sendJson(peer.ws, {
              type: 'chat:typing',
              isTyping: Boolean(data.isTyping),
            });
          }
          break;
        }

        case 'chat:seen': {
          if (!session.roomId) return;
          const room = rooms.get(session.roomId);
          if (!room) return;
          const messageId = typeof data.messageId === 'string' ? data.messageId : '';
          if (!messageId) return;
          const peer = findPeerSocket(room, session.socketId);
          if (peer) {
            sendJson(peer.ws, {
              type: 'chat:seen',
              messageId,
            });
          }
          break;
        }

        case 'chat:reaction': {
          if (!session.roomId) return;
          const room = rooms.get(session.roomId);
          if (!room) return;
          const messageId = typeof data.messageId === 'string' ? data.messageId : '';
          const emoji = typeof data.emoji === 'string' ? data.emoji.slice(0, 8) : '';
          const active = Boolean(data.active);
          if (!messageId || !emoji) return;
          const peer = findPeerSocket(room, session.socketId);
          if (peer) {
            sendJson(peer.ws, {
              type: 'chat:reaction',
              messageId,
              emoji,
              active,
            });
          }
          break;
        }

        case 'chat:leave': {
          if (session.roomId) {
            closeRoom(session.roomId, session.socketId, 'left');
          }
          removeFromQueue(session.socketId);
          session.status = 'idle';
          break;
        }

        case 'friend:request': {
          if (!session.roomId) return;
          const room = rooms.get(session.roomId);
          if (!room || !room.friendUnlocked || room.isFriendRoom) return;
          const peer = findPeerSocket(room, session.socketId);
          if (!peer) return;

          room.friendRequestedBy.add(session.socketId);
          const alias =
            typeof data.alias === 'string' && data.alias.trim()
              ? data.alias.trim().slice(0, 24)
              : 'Friendly Stranger';

          sendJson(peer.ws, {
            type: 'friend:incoming',
            fromAlias: alias,
          });
          break;
        }

        case 'friend:respond': {
          if (!session.roomId) return;
          const room = rooms.get(session.roomId);
          if (!room) return;
          const peer = findPeerSocket(room, session.socketId);
          if (!peer) return;

          const accept = Boolean(data.accept);
          const myAlias =
            typeof data.myAlias === 'string' && data.myAlias.trim()
              ? data.myAlias.trim().slice(0, 24)
              : 'Friendly Stranger';
          const requesterAlias =
            typeof data.peerAlias === 'string' && data.peerAlias.trim()
              ? data.peerAlias.trim().slice(0, 24)
              : 'Friendly Stranger';

          if (!accept) {
            room.friendRequestedBy.delete(peer.socketId);
            sendJson(peer.ws, { type: 'friend:declined' });
            return;
          }

          sendJson(session.ws, {
            type: 'friend:confirmed',
            peerProfileId: peer.profileId,
            peerAlias: requesterAlias,
            peerRegion: peer.preferences.region,
          });
          sendJson(peer.ws, {
            type: 'friend:confirmed',
            peerProfileId: session.profileId,
            peerAlias: myAlias,
            peerRegion: session.preferences.region,
          });
          break;
        }

        case 'friend:invite': {
          const targetProfileId =
            typeof data.targetProfileId === 'string' ? data.targetProfileId.trim() : '';
          if (!targetProfileId || targetProfileId === session.profileId) return;

          let targetSession: ClientSession | null = null;
          for (const candidate of clients.values()) {
            if (
              candidate.profileId === targetProfileId &&
              candidate.ws.readyState === WebSocket.OPEN &&
              candidate.status === 'idle'
            ) {
              targetSession = candidate;
              break;
            }
          }

          if (!targetSession) {
            sendJson(ws, {
              type: 'friend:invite_unavailable',
              targetProfileId,
            });
            return;
          }

          const inviteId = crypto.randomUUID();
          const fromAlias =
            typeof data.fromAlias === 'string' && data.fromAlias.trim()
              ? data.fromAlias.trim().slice(0, 24)
              : 'Saved Friend';

          pendingInvites.set(inviteId, {
            inviteId,
            fromSocketId: session.socketId,
            fromProfileId: session.profileId,
            fromAlias,
            targetProfileId,
            createdAt: Date.now(),
          });

          sendJson(targetSession.ws, {
            type: 'friend:invite_received',
            inviteId,
            fromProfileId: session.profileId,
            fromAlias,
          });
          sendJson(ws, {
            type: 'friend:invite_sent',
            targetProfileId,
          });
          break;
        }

        case 'friend:invite_respond': {
          const inviteId = typeof data.inviteId === 'string' ? data.inviteId : '';
          const invite = pendingInvites.get(inviteId);
          if (!invite) return;
          pendingInvites.delete(inviteId);

          const inviter = clients.get(invite.fromSocketId);
          if (!inviter || inviter.ws.readyState !== WebSocket.OPEN) {
            sendJson(ws, {
              type: 'chat:error',
              message: 'Your friend went offline before the invite could connect.',
            });
            return;
          }

          if (!data.accept) {
            sendJson(inviter.ws, {
              type: 'friend:invite_declined',
              targetProfileId: invite.targetProfileId,
            });
            return;
          }

          if (session.roomId) closeRoom(session.roomId, session.socketId, 'left');
          if (inviter.roomId) closeRoom(inviter.roomId, inviter.socketId, 'left');
          removeFromQueue(session.socketId);
          removeFromQueue(inviter.socketId);

          const roomId = crypto.randomUUID();
          const room: ChatRoom = {
            id: roomId,
            participants: [inviter.socketId, session.socketId],
            messageCounts: {
              [inviter.socketId]: 0,
              [session.socketId]: 0,
            },
            recentMessages: [],
            friendRequestedBy: new Set<string>(),
            friendUnlocked: true,
            sharedInterests: [],
            isFriendRoom: true,
            createdAt: Date.now(),
          };
          rooms.set(roomId, room);

          inviter.status = 'chatting';
          inviter.roomId = roomId;
          session.status = 'chatting';
          session.roomId = roomId;

          const responderAlias =
            typeof data.myAlias === 'string' && data.myAlias.trim()
              ? data.myAlias.trim().slice(0, 24)
              : 'Saved Friend';

          sendJson(inviter.ws, {
            type: 'match:found',
            roomId,
            peerRegion: session.preferences.region,
            peerLanguage: session.preferences.language,
            sharedInterests: [],
            isFriendRoom: true,
            friendAlias: responderAlias,
            unlockThreshold: FRIEND_UNLOCK_THRESHOLD,
          });

          sendJson(session.ws, {
            type: 'match:found',
            roomId,
            peerRegion: inviter.preferences.region,
            peerLanguage: inviter.preferences.language,
            sharedInterests: [],
            isFriendRoom: true,
            friendAlias: invite.fromAlias,
            unlockThreshold: FRIEND_UNLOCK_THRESHOLD,
          });

          broadcastStats();
          break;
        }

        case 'chat:report': {
          if (!session.roomId) return;
          const room = rooms.get(session.roomId);
          if (!room) return;
          const peer = findPeerSocket(room, session.socketId);

          const reason =
            typeof data.reason === 'string' && data.reason.trim()
              ? data.reason.trim().slice(0, 80)
              : 'Inappropriate behavior';
          const details =
            typeof data.details === 'string' ? data.details.trim().slice(0, 400) : '';

          if (peer) {
            session.blockedProfiles.add(peer.profileId);
            moderationReports.push({
              id: crypto.randomUUID(),
              reason,
              details,
              reporterProfileId: session.profileId,
              reportedProfileId: peer.profileId,
              snapshot: [...room.recentMessages],
              createdAt: Date.now(),
            });
            if (moderationReports.length > 200) {
              moderationReports.shift();
            }
          }

          const reportedPeerId = peer?.profileId ?? null;
          closeRoom(room.id, session.socketId, 'reported');
          sendJson(ws, {
            type: 'chat:report_submitted',
            blockedProfileId: reportedPeerId,
          });
          break;
        }

        default:
          break;
      }
    });

    ws.on('close', () => {
      removeFromQueue(session.socketId);
      if (session.roomId) {
        closeRoom(session.roomId, session.socketId, 'disconnected');
      }
      const leftProfileId = session.profileId;
      clients.delete(session.socketId);
      notifyWatchersOfProfile(leftProfileId);
      broadcastStats();
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`rustrangers server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
