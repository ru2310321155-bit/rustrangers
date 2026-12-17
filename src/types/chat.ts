export type MatchRegion = 'worldwide' | 'bangladesh';
export type MatchLanguage = 'any' | 'en' | 'bn';
export type ChatPhase = 'lobby' | 'searching' | 'chatting' | 'ended';
export type AppPage = 'chat' | 'privacy' | 'terms' | 'help' | 'safety';

export interface MatchPreferences {
  region: MatchRegion;
  language: MatchLanguage;
  interests: string[];
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'stranger' | 'system';
  text: string;
  timestamp: number;
  seen?: boolean;
  masked?: boolean;
  reactions?: Record<string, { count: number; mine: boolean }>;
}

export interface ServerStats {
  onlineCount: number;
  activeRooms: number;
  waitingCount: number;
}

export interface MatchInfo {
  roomId: string;
  peerRegion: MatchRegion;
  peerLanguage: MatchLanguage;
  sharedInterests: string[];
  isFriendRoom?: boolean;
  friendAlias?: string;
  unlockThreshold?: number;
}

export interface SavedFriend {
  profileId: string;
  alias: string;
  addedAt: number;
  lastRegion: MatchRegion;
}

export interface IncomingFriendInvite {
  inviteId: string;
  fromProfileId: string;
  fromAlias: string;
}
