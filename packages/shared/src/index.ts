// ─── Player ───────────────────────────────────────────────────────────────
export interface Player {
  id: string;
  name: string;
  avatar: string; // seed string for DiceBear
  score: number;
  isHost: boolean;
  isDrawing: boolean;
  hasGuessed: boolean;
  isConnected: boolean;
}

// ─── Game States ──────────────────────────────────────────────────────────
export type GamePhase =
  | 'LOBBY'
  | 'WORD_SELECT'
  | 'DRAWING'
  | 'ROUND_END'
  | 'GAME_END';

export interface RoundResult {
  playerId: string;
  playerName: string;
  pointsEarned: number;
  totalScore: number;
  guessedAt: number | null; // timestamp or null if didn't guess
}

export interface GameState {
  phase: GamePhase;
  round: number;
  maxRounds: number;
  drawerId: string | null;
  drawerName: string | null;
  wordHint: string | null;       // e.g. "_ _ _ _ _" with partial reveals
  wordLength: number;
  timeLeft: number;              // seconds
  roundDuration: number;
  roundResults: RoundResult[];
  scores: Record<string, number>;
}

export interface RoomSettings {
  maxPlayers: number;
  rounds: number;
  roundDuration: number;        // seconds
  isPrivate: boolean;
  customWords: string[];
}

export interface RoomState {
  code: string;
  players: Player[];
  settings: RoomSettings;
  game: GameState;
}

// ─── Canvas ───────────────────────────────────────────────────────────────
export interface StrokePoint {
  x: number;
  y: number;
}

export type StrokeEventType = 'begin' | 'move' | 'end' | 'clear' | 'undo';

export interface StrokeData {
  type: StrokeEventType;
  points?: StrokePoint[];
  color?: string;
  brushSize?: number;
  isEraser?: boolean;
}

// ─── Chat ─────────────────────────────────────────────────────────────────
export type MessageType = 'chat' | 'system' | 'correct' | 'close';

export interface ChatMessage {
  id: string;
  type: MessageType;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: number;
}

// ─── Community ────────────────────────────────────────────────────────────
export interface CommunityMember {
  id: string;
  name: string;
  joinedAt: number;
  isOwner: boolean;
  isOnline: boolean;
}

export interface CommunitySettings {
  isPublic: boolean;
  maxMembers: number;
}

export interface Community {
  id: string;
  code: string;           // 6-char invite code
  name: string;
  description: string;
  emoji: string;          // single emoji used as icon
  category: string;       // e.g. "Gaming", "Art", "Friends"
  ownerId: string;
  ownerName: string;
  memberCount: number;
  settings: CommunitySettings;
  createdAt: number;
}

export interface CommunityState extends Community {
  members: CommunityMember[];
  messages: ChatMessage[];
}

// ─── Socket Events ────────────────────────────────────────────────────────
// Client → Server
export interface ClientToServerEvents {
  'room:create': (data: { playerName: string; settings: Partial<RoomSettings> }) => void;
  'room:join': (data: { roomCode: string; playerName: string }) => void;
  'room:leave': () => void;
  'game:start': () => void;
  'game:word-chosen': (data: { word: string }) => void;
  'game:draw-stroke': (data: StrokeData) => void;
  'game:clear': () => void;
  'game:undo': () => void;
  'chat:send': (data: { message: string }) => void;
  'player:kick': (data: { playerId: string }) => void;
  // Communities
  'community:create': (data: { playerName: string; name: string; description: string; emoji: string; category: string; settings: Partial<CommunitySettings> }) => void;
  'community:join': (data: { playerName: string; communityCode: string }) => void;
  'community:leave': () => void;
  'community:send': (data: { message: string }) => void;
}

// Server → Client
export interface ServerToClientEvents {
  'room:joined': (data: { roomState: RoomState; playerId: string }) => void;
  'room:state': (data: { roomState: RoomState }) => void;
  'room:error': (data: { message: string }) => void;
  'game:state': (data: { gameState: GameState }) => void;
  'game:word-options': (data: { words: string[] }) => void;
  'game:draw-stroke': (data: StrokeData) => void;
  'game:canvas-clear': () => void;
  'game:hint': (data: { hint: string }) => void;
  'chat:message': (data: ChatMessage) => void;
  'player:kicked': () => void;
  'player:disconnected': (data: { playerId: string }) => void;
  'player:reconnected': (data: { playerId: string }) => void;
  // Communities
  'community:joined': (data: { communityState: CommunityState; memberId: string }) => void;
  'community:state': (data: { communityState: CommunityState }) => void;
  'community:error': (data: { message: string }) => void;
  'community:message': (data: ChatMessage) => void;
  'community:list': (data: { communities: Community[] }) => void;
}
