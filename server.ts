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

interface PostChatSafetyContext {
  peerProfileId: string;
  peerIpHash: string;
  recentMessages: EphemeralMessage[];
  endedAt: number;
}

interface ClientSession {
  socketId: string;
  profileId: string;
  ipHash: string;
  ws: WebSocket;
  status: ClientStatus;
  roomId: string | null;
  preferences: MatchPreferences;
  blockedProfiles: Set<string>;
  blockedIpHashes: Set<string>;
  friendIds: Set<string>;
  recentPeerProfiles: string[];
  queueJoinTimestamps: number[];
  recentSendTimestamps: number[];
  recentTexts: { text: string; at: number }[];
  challengeNonce: string;
  lastPeerContext: PostChatSafetyContext | null;
}

interface ChatRoom {
  id: string;
  participants: [string, string];
  messageCounts: Record<string, number>;
  recentMessages: EphemeralMessage[];
  sharedInterests: string[];
  isFriendRoom: boolean;
  friendUnlocked: boolean;
  createdAt: number;
}

interface PendingInvite {
  id: string;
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
  expiresAt: number;
}

const PORT = Number(process.env.PORT || 3000);
const UNLOCK_THRESHOLD = 3;
const SERVER_SALT = process.env.IP_HASH_SALT || crypto.randomBytes(32).toString('hex');
const REPORT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const POST_CHAT_CONTEXT_TTL_MS = 5 * 60 * 1000;
const CHALLENGE_DIFFICULTY_PREFIX = '00';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const clients = new Map<string, ClientSession>();
const rooms = new Map<string, ChatRoom>();
const waitingQueue: string[] = [];
const pendingInvites = new Map<string, PendingInvite>();
const moderationReports: ModerationReport[] = [];
const ipQueueHistory = new Map<string, number[]>();

function hashIp(req: http.IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw =
    typeof forwarded === 'string' && forwarded.trim()
      ? forwarded.split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
  return crypto.createHmac('sha256', SERVER_SALT).update(raw).digest('hex').slice(0, 16);
}

function createChallengeNonce(): string {
  return crypto.randomBytes(12).toString('hex');
}

function verifyChallenge(nonce: string, solution: unknown): boolean {
  if (typeof solution !== 'string' || solution.length === 0 || solution.length > 64) {
    return false;
  }
  const digest = crypto.createHash('sha256').update(`${nonce}:${solution}`).digest('hex');
  return digest.startsWith(CHALLENGE_DIFFICULTY_PREFIX);
}

function maskContactAndLinks(input: string): { maskedText: string; wasMasked: boolean } {
  let text = input;
  let wasMasked = false;

  const replaceWith = (pattern: RegExp, replacement: string) => {
    const next = text.replace(pattern, replacement);
    if (next !== text) {
      wasMasked = true;
      text = next;
    }
  };

  // 1. Emails (standard & obfuscated)
  replaceWith(
    /[a-zA-Z0-9._%+-]+\s*(?:@|\[at\]|\(at\))\s*[a-zA-Z0-9.-]+\s*(?:\.|\[dot\]|\(dot\))\s*[a-zA-Z]{2,}/gi,
    '[email hidden]'
  );

  // 2. Full URLs, custom schemes, and www links
  replaceWith(/(?:https?|ftp|tg):\/\/[^\s<>"{}|\\^`[\]]+/gi, '[link hidden]');
  replaceWith(/\b(?:mailto|tel|sms):[^\s<>"{}|\\^`[\]]+/gi, '[contact hidden]');
  replaceWith(/\bwww\.[^\s<>"{}|\\^`[\]]+/gi, '[link hidden]');

  // 3. Bare domains and obfuscated domains
  replaceWith(
    /\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\s*(?:\.|\[dot\]|\(dot\))\s*)+(?:com|net|org|bd|io|me|co|xyz|info|live|social|app|dev|gg|ly|tk|in|pk|uk|edu|gov|tv|cc|to|ai|link|site|online|be|gl|at|it|ca|au|de|fr|pro|club|shop|store|top|vip|icu|chat|world|news)(?:\/[^\s]*)?/gi,
    '[link hidden]'
  );

  // 4. Explicit social contact prefixes (ig:, snap:, tg:, fb:, wa:, whatsapp:, discord:, imo:, viber:)
  replaceWith(
    /\b(?:ig|insta|instagram|snap|snapchat|tg|telegram|fb|facebook|wa|whatsapp|discord|imo|viber)\s*[:=]\s*[@a-zA-Z0-9_.\/-]{2,40}/gi,
    '[contact hidden]'
  );

  // 5. @social handles
  const handleReplaced = text.replace(/(^|[\s(])@[a-zA-Z0-9_.]{2,32}\b/g, '$1[handle hidden]');
  if (handleReplaced !== text) {
    wasMasked = true;
    text = handleReplaced;
  }

  // 6. Phone-number-like strings (7+ English and/or Bengali digits with spaces, dashes, dots, parens, +)
  replaceWith(
    /(?:\+\s*)?(?:[0-9০-৯][\s\-().,_]{0,3}){6,}[0-9০-৯]/g,
    '[number hidden]'
  );

  return { maskedText: text, wasMasked };
}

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

function getOnlineProfileIds(): Set<string> {
  const online = new Set<string>();
  for (const client of clients.values()) {
    online.add(client.profileId);
  }
  return online;
}

function sendFriendStatusTo(session: ClientSession, onlineProfiles: Set<string>): void {
  if (session.friendIds.size === 0) {
    sendJson(session.ws, { type: 'friends:status', onlineIds: [] });
    return;
  }
  const onlineIds = Array.from(session.friendIds).filter((id) => onlineProfiles.has(id));
  sendJson(session.ws, { type: 'friends:status', onlineIds });
}

function broadcastFriendStatuses(): void {
  const onlineProfiles = getOnlineProfileIds();
  for (const client of clients.values()) {
    if (client.friendIds.size > 0) {
      sendFriendStatusTo(client, onlineProfiles);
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

function closeRoom(
  roomId: string,
  initiatorSocketId: string | null,
  reason: 'left' | 'disconnected' | 'reported' | 'blocked'
): void {
  const room = rooms.get(roomId);
  if (!room) return;
  rooms.delete(roomId);

  const [p1Id, p2Id] = room.participants;
  const p1 = clients.get(p1Id);
  const p2 = clients.get(p2Id);

  if (p1 && p2) {
    p1.recentPeerProfiles = [p2.profileId, ...p1.recentPeerProfiles].slice(0, 3);
    p2.recentPeerProfiles = [p1.profileId, ...p2.recentPeerProfiles].slice(0, 3);
  }

  for (const participantId of room.participants) {
    const member = clients.get(participantId);
    if (!member) continue;

    const otherId = participantId === p1Id ? p2Id : p1Id;
    const other = clients.get(otherId);

    if (participantId !== initiatorSocketId && other) {
      member.lastPeerContext = {
        peerProfileId: other.profileId,
        peerIpHash: other.ipHash,
        recentMessages: [...room.recentMessages],
        endedAt: Date.now(),
      };
    } else {
      member.lastPeerContext = null;
    }

    member.roomId = null;
    member.status = 'idle';

    if (participantId !== initiatorSocketId) {
      sendJson(member.ws, {
        type: 'chat:ended',
        reason,
      });
    }
  }

  room.recentMessages.length = 0;
  broadcastStats();
}

function isLanguageCompatible(a: MatchLanguage, b: MatchLanguage): boolean {
  if (a === 'any' || b === 'any') return true;
  return a === b;
}

function isRegionCompatible(a: MatchRegion, b: MatchRegion): boolean {
  return a === b;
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
    if (
      seeker.blockedProfiles.has(candidate.profileId) ||
      candidate.blockedProfiles.has(seeker.profileId) ||
      seeker.blockedIpHashes.has(candidate.ipHash) ||
      candidate.blockedIpHashes.has(seeker.ipHash)
    ) {
      continue;
    }
    if (!isRegionCompatible(seeker.preferences.region, candidate.preferences.region)) {
      continue;
    }
    if (!isLanguageCompatible(seeker.preferences.language, candidate.preferences.language)) {
      continue;
    }

    let score = 10;
    const shared = seeker.preferences.interests.filter((tag) =>
      candidate.preferences.interests.includes(tag)
    );
    score += shared.length * 15;
    if (seeker.preferences.language === candidate.preferences.language) {
      score += 4;
    }
    if (seeker.recentPeerProfiles[0] === candidate.profileId) {
      score -= 5;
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

  seeker.lastPeerContext = null;
  bestCandidate.lastPeerContext = null;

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
    sharedInterests,
    isFriendRoom: false,
    friendUnlocked: false,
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
    unlockThreshold: UNLOCK_THRESHOLD,
  });

  sendJson(bestCandidate.ws, {
    type: 'match:found',
    roomId,
    peerRegion: seeker.preferences.region,
    peerLanguage: seeker.preferences.language,
    sharedInterests,
    isFriendRoom: false,
    unlockThreshold: UNLOCK_THRESHOLD,
  });

  broadcastStats();
  return true;
}

function findPeerSocket(room: ChatRoom, mySocketId: string): ClientSession | null {
  const peerId = room.participants[0] === mySocketId ? room.participants[1] : room.participants[0];
  return clients.get(peerId) ?? null;
}

function pruneExpiredReports(): void {
  const now = Date.now();
  while (moderationReports.length > 0 && moderationReports[0].expiresAt <= now) {
    moderationReports.shift();
  }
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

  wss.on('connection', (ws, req) => {
    const socketId = crypto.randomUUID();
    const ipHash = hashIp(req);
    const challengeNonce = createChallengeNonce();

    const session: ClientSession = {
      socketId,
      profileId: socketId,
      ipHash,
      ws,
      status: 'idle',
      roomId: null,
      preferences: {
        region: 'worldwide',
        language: 'any',
        interests: [],
      },
      blockedProfiles: new Set<string>(),
      blockedIpHashes: new Set<string>(),
      friendIds: new Set<string>(),
      recentPeerProfiles: [],
      queueJoinTimestamps: [],
      recentSendTimestamps: [],
      recentTexts: [],
      challengeNonce,
      lastPeerContext: null,
    };

    clients.set(socketId, session);
    sendJson(ws, {
      type: 'session:ready',
      socketId,
      challengeNonce,
      challengeDifficulty: CHALLENGE_DIFFICULTY_PREFIX.length,
    });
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
          sendJson(ws, getStatsPayload());
          broadcastFriendStatuses();
          break;
        }

        case 'friends:sync': {
          session.friendIds.clear();
          if (Array.isArray(data.friendIds)) {
            for (const id of data.friendIds) {
              if (typeof id === 'string' && id.trim()) {
                session.friendIds.add(id.trim().slice(0, 64));
              }
            }
          }
          sendFriendStatusTo(session, getOnlineProfileIds());
          break;
        }

        case 'queue:join': {
          const now = Date.now();

          if (!verifyChallenge(session.challengeNonce, data.challengeSolution)) {
            const nextNonce = createChallengeNonce();
            session.challengeNonce = nextNonce;
            sendJson(ws, {
              type: 'queue:rate_limited',
              challengeNonce: nextNonce,
              message: 'Security verification refreshed. Please try again.',
            });
            return;
          }

          const nextNonce = createChallengeNonce();
          session.challengeNonce = nextNonce;
          sendJson(ws, { type: 'session:challenge', challengeNonce: nextNonce });

          session.queueJoinTimestamps = session.queueJoinTimestamps.filter((ts) => now - ts < 20000);
          const lastJoin = session.queueJoinTimestamps[session.queueJoinTimestamps.length - 1] ?? 0;
          if (now - lastJoin < 1500) {
            sendJson(ws, {
              type: 'queue:rate_limited',
              message: 'Please wait a moment before matching again.',
            });
            return;
          }
          if (session.queueJoinTimestamps.length >= 6) {
            const waitSec = Math.max(
              1,
              Math.ceil((20000 - (now - session.queueJoinTimestamps[0])) / 1000)
            );
            sendJson(ws, {
              type: 'queue:rate_limited',
              message: `Too many match requests. Please wait ${waitSec}s before trying again.`,
            });
            return;
          }

          const ipHistory = (ipQueueHistory.get(session.ipHash) ?? []).filter(
            (ts) => now - ts < 60000
          );
          if (ipHistory.length >= 20) {
            sendJson(ws, {
              type: 'queue:rate_limited',
              message: 'Rate limit reached. Please wait a minute before starting a new chat.',
            });
            return;
          }
          ipHistory.push(now);
          ipQueueHistory.set(session.ipHash, ipHistory);
          session.queueJoinTimestamps.push(now);

          if (session.roomId) {
            closeRoom(session.roomId, session.socketId, 'left');
          }
          session.lastPeerContext = null;
          removeFromQueue(session.socketId);

          const region: MatchRegion = data.region === 'bangladesh' ? 'bangladesh' : 'worldwide';
          const language: MatchLanguage =
            data.language === 'en' || data.language === 'bn' ? data.language : 'any';
          const interests = sanitizeInterests(data.interests);

          session.preferences = { region, language, interests };
          session.status = 'searching';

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

          const rawText = typeof data.text === 'string' ? data.text.trim() : '';
          if (!rawText || rawText.length > 2000) return;

          const now = Date.now();
          session.recentSendTimestamps = session.recentSendTimestamps.filter(
            (ts) => now - ts < 60000
          );
          const last3s = session.recentSendTimestamps.filter((ts) => now - ts < 3000);
          if (last3s.length >= 5 || session.recentSendTimestamps.length >= 25) {
            sendJson(ws, {
              type: 'chat:error',
              message: 'You are sending messages too quickly. Please pause for a moment.',
            });
            return;
          }

          session.recentTexts = session.recentTexts.filter((item) => now - item.at < 10000);
          const identicalCount = session.recentTexts.filter((item) => item.text === rawText).length;
          if (identicalCount >= 2) {
            sendJson(ws, {
              type: 'chat:error',
              message: 'Please avoid repeating the exact same message.',
            });
            return;
          }

          session.recentSendTimestamps.push(now);
          session.recentTexts.push({ text: rawText, at: now });

          const msgId = typeof data.id === 'string' ? data.id : crypto.randomUUID();
          const { maskedText, wasMasked } = maskContactAndLinks(rawText);

          room.messageCounts[session.socketId] = (room.messageCounts[session.socketId] ?? 0) + 1;
          room.recentMessages.push({
            senderSocketId: session.socketId,
            text: maskedText,
            timestamp: now,
          });
          if (room.recentMessages.length > 10) {
            room.recentMessages.shift();
          }

          sendJson(ws, {
            type: 'chat:message_ack',
            id: msgId,
            text: maskedText,
            masked: wasMasked,
            warning: wasMasked ? 'For safety, phone numbers and links are hidden.' : null,
          });

          const peer = findPeerSocket(room, session.socketId);
          if (peer) {
            sendJson(peer.ws, {
              type: 'chat:message',
              id: msgId,
              text: maskedText,
              timestamp: now,
            });

            const myCount = room.messageCounts[session.socketId] ?? 0;
            const peerCount = room.messageCounts[peer.socketId] ?? 0;
            if (myCount >= UNLOCK_THRESHOLD && peerCount >= UNLOCK_THRESHOLD) {
              room.friendUnlocked = true;
            }

            sendJson(session.ws, {
              type: 'chat:progress',
              myCount,
              peerCount,
              threshold: UNLOCK_THRESHOLD,
              friendUnlocked: room.friendUnlocked,
            });
            sendJson(peer.ws, {
              type: 'chat:progress',
              myCount: peerCount,
              peerCount: myCount,
              threshold: UNLOCK_THRESHOLD,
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
          const emoji = typeof data.emoji === 'string' ? data.emoji : '';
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
          session.lastPeerContext = null;
          removeFromQueue(session.socketId);
          session.status = 'idle';
          break;
        }

        case 'chat:block': {
          let blockedProfileId: string | null = null;

          if (session.roomId) {
            const room = rooms.get(session.roomId);
            const peer = room ? findPeerSocket(room, session.socketId) : null;
            if (peer) {
              session.blockedProfiles.add(peer.profileId);
              session.blockedIpHashes.add(peer.ipHash);
              blockedProfileId = peer.profileId;
            }
            if (room) {
              closeRoom(room.id, session.socketId, 'blocked');
            }
          } else if (
            session.lastPeerContext &&
            Date.now() - session.lastPeerContext.endedAt <= POST_CHAT_CONTEXT_TTL_MS
          ) {
            session.blockedProfiles.add(session.lastPeerContext.peerProfileId);
            session.blockedIpHashes.add(session.lastPeerContext.peerIpHash);
            blockedProfileId = session.lastPeerContext.peerProfileId;
          }

          session.lastPeerContext = null;
          sendJson(ws, {
            type: 'chat:blocked_confirmed',
            blockedProfileId,
          });
          break;
        }

        case 'chat:report': {
          const reason =
            typeof data.reason === 'string' && data.reason.trim()
              ? data.reason.trim().slice(0, 80)
              : 'Inappropriate behavior';
          const details =
            typeof data.details === 'string' ? data.details.trim().slice(0, 400) : '';

          let reportedPeerId: string | null = null;
          const now = Date.now();
          pruneExpiredReports();

          if (session.roomId) {
            const room = rooms.get(session.roomId);
            const peer = room ? findPeerSocket(room, session.socketId) : null;
            if (peer) {
              session.blockedProfiles.add(peer.profileId);
              session.blockedIpHashes.add(peer.ipHash);
              reportedPeerId = peer.profileId;
              moderationReports.push({
                id: crypto.randomUUID(),
                reason,
                details,
                reporterProfileId: session.profileId,
                reportedProfileId: peer.profileId,
                snapshot: room ? [...room.recentMessages] : [],
                createdAt: now,
                expiresAt: now + REPORT_RETENTION_MS,
              });
            }
            if (room) {
              closeRoom(room.id, session.socketId, 'reported');
            }
          } else if (
            session.lastPeerContext &&
            now - session.lastPeerContext.endedAt <= POST_CHAT_CONTEXT_TTL_MS
          ) {
            session.blockedProfiles.add(session.lastPeerContext.peerProfileId);
            session.blockedIpHashes.add(session.lastPeerContext.peerIpHash);
            reportedPeerId = session.lastPeerContext.peerProfileId;
            moderationReports.push({
              id: crypto.randomUUID(),
              reason,
              details,
              reporterProfileId: session.profileId,
              reportedProfileId: session.lastPeerContext.peerProfileId,
              snapshot: [...session.lastPeerContext.recentMessages],
              createdAt: now,
              expiresAt: now + REPORT_RETENTION_MS,
            });
          }

          if (moderationReports.length > 500) {
            moderationReports.shift();
          }

          session.lastPeerContext = null;
          sendJson(ws, {
            type: 'chat:report_submitted',
            blockedProfileId: reportedPeerId,
          });
          break;
        }

        case 'friend:request': {
          if (!session.roomId) return;
          const room = rooms.get(session.roomId);
          if (!room) return;
          const peer = findPeerSocket(room, session.socketId);
          if (!peer) return;
          const fromAlias =
            typeof data.alias === 'string' && data.alias.trim()
              ? data.alias.trim().slice(0, 24)
              : 'Stranger';
          sendJson(peer.ws, {
            type: 'friend:incoming',
            fromAlias,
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
          if (!accept) {
            sendJson(peer.ws, { type: 'friend:declined' });
            return;
          }
          const myAlias =
            typeof data.myAlias === 'string' && data.myAlias.trim()
              ? data.myAlias.trim().slice(0, 24)
              : 'Friendly Stranger';
          const peerAlias =
            typeof data.peerAlias === 'string' && data.peerAlias.trim()
              ? data.peerAlias.trim().slice(0, 24)
              : 'Friendly Stranger';

          session.friendIds.add(peer.profileId);
          peer.friendIds.add(session.profileId);

          sendJson(session.ws, {
            type: 'friend:confirmed',
            peerProfileId: peer.profileId,
            peerAlias,
            peerRegion: peer.preferences.region,
          });
          sendJson(peer.ws, {
            type: 'friend:confirmed',
            peerProfileId: session.profileId,
            peerAlias: myAlias,
            peerRegion: session.preferences.region,
          });
          broadcastFriendStatuses();
          break;
        }

        case 'friend:invite': {
          const targetProfileId =
            typeof data.targetProfileId === 'string' ? data.targetProfileId.trim() : '';
          const fromAlias =
            typeof data.fromAlias === 'string' && data.fromAlias.trim()
              ? data.fromAlias.trim().slice(0, 24)
              : 'Saved Friend';
          if (!targetProfileId) return;

          const targetClient = Array.from(clients.values()).find(
            (c) =>
              c.profileId === targetProfileId &&
              c.ws.readyState === WebSocket.OPEN &&
              c.status === 'idle'
          );
          if (!targetClient) {
            sendJson(ws, { type: 'friend:invite_unavailable' });
            return;
          }
          const inviteId = crypto.randomUUID();
          pendingInvites.set(inviteId, {
            id: inviteId,
            fromSocketId: session.socketId,
            fromProfileId: session.profileId,
            fromAlias,
            targetProfileId,
            createdAt: Date.now(),
          });
          sendJson(targetClient.ws, {
            type: 'friend:invite_received',
            inviteId,
            fromProfileId: session.profileId,
            fromAlias,
          });
          sendJson(ws, { type: 'friend:invite_sent' });
          break;
        }

        case 'friend:invite_respond': {
          const inviteId = typeof data.inviteId === 'string' ? data.inviteId : '';
          const accept = Boolean(data.accept);
          const myAlias =
            typeof data.myAlias === 'string' && data.myAlias.trim()
              ? data.myAlias.trim().slice(0, 24)
              : 'Saved Friend';
          const invite = pendingInvites.get(inviteId);
          if (!invite) return;
          pendingInvites.delete(inviteId);

          const inviter = clients.get(invite.fromSocketId);
          if (!inviter || inviter.ws.readyState !== WebSocket.OPEN) {
            return;
          }
          if (!accept) {
            sendJson(inviter.ws, { type: 'friend:invite_declined' });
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
            sharedInterests: [],
            isFriendRoom: true,
            friendUnlocked: true,
            createdAt: Date.now(),
          };
          rooms.set(roomId, room);
          inviter.status = 'chatting';
          inviter.roomId = roomId;
          session.status = 'chatting';
          session.roomId = roomId;

          sendJson(inviter.ws, {
            type: 'match:found',
            roomId,
            peerRegion: session.preferences.region,
            peerLanguage: session.preferences.language,
            sharedInterests: [],
            isFriendRoom: true,
            friendAlias: myAlias,
            unlockThreshold: UNLOCK_THRESHOLD,
          });
          sendJson(session.ws, {
            type: 'match:found',
            roomId,
            peerRegion: inviter.preferences.region,
            peerLanguage: inviter.preferences.language,
            sharedInterests: [],
            isFriendRoom: true,
            friendAlias: invite.fromAlias,
            unlockThreshold: UNLOCK_THRESHOLD,
          });
          broadcastStats();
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
      session.lastPeerContext = null;
      clients.delete(session.socketId);
      broadcastStats();
      broadcastFriendStatuses();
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
    app.get('*', (_req, res) => {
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
