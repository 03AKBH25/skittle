import { create } from 'zustand';
import type { RoomState, GameState, ChatMessage, Player, StrokeData } from '@skittle/shared';

interface GameStore {
    // Identity
    playerId: string | null;
    playerName: string;

    // Room
    roomState: RoomState | null;

    // Game
    gameState: GameState | null;

    // Chat
    messages: ChatMessage[];

    // Canvas
    pendingStrokes: StrokeData[];

    // UI
    wordOptions: string[] | null;
    isConnecting: boolean;
    connectionError: string | null;

    // Actions
    setPlayerId: (id: string) => void;
    setPlayerName: (name: string) => void;
    setRoomState: (state: RoomState) => void;
    setGameState: (state: GameState) => void;
    addMessage: (msg: ChatMessage) => void;
    clearMessages: () => void;
    addStroke: (stroke: StrokeData) => void;
    flushStrokes: () => StrokeData[];
    setWordOptions: (words: string[]) => void;
    clearWordOptions: () => void;
    setConnecting: (v: boolean) => void;
    setConnectionError: (err: string | null) => void;
    reset: () => void;
}

const initialState = {
    playerId: null,
    playerName: '',
    roomState: null,
    gameState: null,
    messages: [],
    pendingStrokes: [],
    wordOptions: null,
    isConnecting: false,
    connectionError: null,
};

export const useGameStore = create<GameStore>((set, get) => ({
    ...initialState,

    setPlayerId: (playerId) => set({ playerId }),
    setPlayerName: (playerName) => set({ playerName }),
    setRoomState: (roomState) => set({ roomState, gameState: roomState.game }),
    setGameState: (gameState) => set({ gameState }),
    addMessage: (msg) =>
        set((s) => ({
            messages: [...s.messages.slice(-200), msg], // cap at 200
        })),
    clearMessages: () => set({ messages: [] }),
    addStroke: (stroke) =>
        set((s) => ({ pendingStrokes: [...s.pendingStrokes, stroke] })),
    flushStrokes: () => {
        const strokes = get().pendingStrokes;
        set({ pendingStrokes: [] });
        return strokes;
    },
    setWordOptions: (wordOptions) => set({ wordOptions }),
    clearWordOptions: () => set({ wordOptions: null }),
    setConnecting: (isConnecting) => set({ isConnecting }),
    setConnectionError: (connectionError) => set({ connectionError }),
    reset: () => set(initialState),
}));
