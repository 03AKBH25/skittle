import { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents, ChatMessage, StrokeData } from '@skittle/shared';
import { gameManager } from '../game/GameManager';
import {
    sanitizeString,
    sanitizePlayerName,
    sanitizeRoomCode,
    sanitizeWord,
    isValidMessageContent,
    isValidSettings,
} from '../security/socketSecurity';
import { v4 as uuidv4 } from 'uuid';

type SkittleSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type SkittleServer = Server<ClientToServerEvents, ServerToClientEvents>;

// ── Chat Rate Limiter ─────────────────────────────────────────────────────
// Allows max 5 chat messages per 3 seconds per player (server-side).
const chatRateLimits = new Map<string, number[]>();

function isChatRateLimited(playerId: string): boolean {
    const now = Date.now();
    const window = 3000; // 3-second sliding window
    const maxMessages = 5;
    const timestamps = (chatRateLimits.get(playerId) ?? []).filter(t => now - t < window);
    if (timestamps.length >= maxMessages) return true;
    chatRateLimits.set(playerId, [...timestamps, now]);
    return false;
}

// ── Helpers ───────────────────────────────────────────────────────────────
function broadcastRoomState(io: SkittleServer, roomCode: string) {
    const room = gameManager.getRoom(roomCode);
    if (!room) return;
    io.to(roomCode).emit('room:state', { roomState: room.getRoomState() });
}

function broadcastGameState(io: SkittleServer, roomCode: string) {
    const room = gameManager.getRoom(roomCode);
    if (!room) return;
    io.to(roomCode).emit('game:state', { gameState: room.getGameState() });
}

function buildSystemMessage(content: string): ChatMessage {
    return {
        id: uuidv4(), type: 'system', senderId: 'system',
        senderName: 'System', content, timestamp: Date.now(),
    };
}

// ── Main Handler Registration ─────────────────────────────────────────────
export function registerSocketHandlers(io: SkittleServer, socket: SkittleSocket) {
    const { id: socketId } = socket;

    // ── Room Events ──────────────────────────────────────────────────────
    socket.on('room:create', ({ playerName, settings }) => {
        try {
            // Validate + sanitize player name
            const safeName = sanitizePlayerName(playerName);
            if (!safeName) {
                return socket.emit('room:error', { message: 'Invalid player name (2–20 chars, letters/numbers only).' });
            }

            // Validate room settings object
            if (!isValidSettings(settings)) {
                return socket.emit('room:error', { message: 'Invalid room settings.' });
            }

            // Sanitize custom words array if provided
            const rawSettings = settings as Record<string, unknown>;
            if (Array.isArray(rawSettings.customWords)) {
                rawSettings.customWords = (rawSettings.customWords as unknown[])
                    .filter((w): w is string => typeof w === 'string')
                    .map(w => sanitizeString(w, 50))
                    .filter(w => w.length >= 2);
            }

            const room = gameManager.createRoom(settings);
            room.addPlayer(socketId, safeName);
            gameManager.registerPlayer(socketId, room.code);
            socket.join(room.code);
            wireRoomCallbacks(io, room);
            socket.emit('room:joined', { roomState: room.getRoomState(), playerId: socketId });
        } catch {
            socket.emit('room:error', { message: 'Failed to create room.' });
        }
    });

    socket.on('room:join', ({ roomCode, playerName }) => {
        try {
            // Validate inputs
            const safeCode = sanitizeRoomCode(roomCode);
            if (!safeCode) {
                return socket.emit('room:error', { message: 'Invalid room code.' });
            }

            const safeName = sanitizePlayerName(playerName);
            if (!safeName) {
                return socket.emit('room:error', { message: 'Invalid player name.' });
            }

            const room = gameManager.getRoom(safeCode);
            if (!room) return socket.emit('room:error', { message: 'Room not found.' });
            if (room.getActivePlayers().length >= room.settings.maxPlayers) {
                return socket.emit('room:error', { message: 'Room is full.' });
            }
            if (room.phase !== 'LOBBY') {
                return socket.emit('room:error', { message: 'Game already in progress.' });
            }

            const player = room.addPlayer(socketId, safeName);
            gameManager.registerPlayer(socketId, safeCode);
            socket.join(safeCode);

            socket.emit('room:joined', { roomState: room.getRoomState(), playerId: socketId });
            socket.to(safeCode).emit('room:state', { roomState: room.getRoomState() });

            const joinMsg = buildSystemMessage(`${player.name} joined the room!`);
            io.to(safeCode).emit('chat:message', joinMsg);
        } catch {
            socket.emit('room:error', { message: 'Failed to join room.' });
        }
    });

    socket.on('room:leave', () => handleDisconnect(io, socket));

    // ── Game Events ──────────────────────────────────────────────────────
    socket.on('game:start', () => {
        const room = gameManager.getRoomByPlayerId(socketId);
        if (!room) return;
        const player = room.players.get(socketId);
        if (!player?.isHost) return; // Anti-cheat: only host can start

        const started = room.startGame();
        if (!started) {
            socket.emit('room:error', { message: 'Need at least 2 players to start.' });
        }
    });

    socket.on('game:word-chosen', ({ word }) => {
        const room = gameManager.getRoomByPlayerId(socketId);
        if (!room) return;

        // Anti-cheat: only the current drawer may choose
        if (room.getDrawerId() !== socketId) return;

        const safeWord = sanitizeWord(word);
        if (!safeWord) return; // silently reject malformed words

        room.chooseWord(socketId, safeWord);
    });

    socket.on('game:draw-stroke', (data: StrokeData) => {
        const room = gameManager.getRoomByPlayerId(socketId);
        if (!room) return;

        // Anti-cheat: only the current drawer may send strokes
        if (room.getDrawerId() !== socketId) return;

        // Only allow during DRAWING phase
        if (room.phase !== 'DRAWING') return;

        // Validate stroke payload structure (no arbitrary data injection)
        const safeStroke = sanitizeStroke(data);
        if (!safeStroke) return;

        socket.to(room.code).emit('game:draw-stroke', safeStroke);
    });

    socket.on('game:clear', () => {
        const room = gameManager.getRoomByPlayerId(socketId);
        if (!room || room.getDrawerId() !== socketId || room.phase !== 'DRAWING') return;
        io.to(room.code).emit('game:canvas-clear');
    });

    socket.on('game:undo', () => {
        const room = gameManager.getRoomByPlayerId(socketId);
        if (!room || room.getDrawerId() !== socketId || room.phase !== 'DRAWING') return;
        socket.to(room.code).emit('game:canvas-clear');
    });

    // ── Chat / Guess Events ──────────────────────────────────────────────
    socket.on('chat:send', ({ message }) => {
        const room = gameManager.getRoomByPlayerId(socketId);
        if (!room) return;

        const player = room.players.get(socketId);
        if (!player || !player.isConnected) return;

        // Validate & sanitize message (XSS + length)
        if (!isValidMessageContent(message)) return;
        const trimmed = sanitizeString(message, 200);
        if (!trimmed) return;

        // Server-side chat rate limit
        if (isChatRateLimited(socketId)) {
            socket.emit('room:error', { message: 'You are sending messages too fast.' });
            return;
        }

        if (room.phase === 'DRAWING') {
            const result = room.checkGuess(socketId, trimmed);

            if (result === 'correct') {
                const correctMsg = buildSystemMessage(`🎉 ${player.name} guessed the word!`);
                io.to(room.code).emit('chat:message', correctMsg);
                io.to(room.code).emit('chat:correct', { playerName: player.name } as never);
                broadcastGameState(io, room.code);
                return;
            }

            if (result === 'close') {
                const closeMsg: ChatMessage = {
                    id: uuidv4(), type: 'close', senderId: socketId,
                    senderName: player.name, content: `${trimmed} — so close! 🔥`, timestamp: Date.now(),
                };
                socket.emit('chat:message', closeMsg);
                return;
            }

            // Drawer cannot chat during DRAWING
            if (socketId === room.getDrawerId()) return;

            // Already guessed — cannot chat to avoid leaking the word
            if (player.hasGuessed) return;
        }

        const chatMsg: ChatMessage = {
            id: uuidv4(), type: 'chat', senderId: socketId,
            senderName: player.name, content: trimmed, timestamp: Date.now(),
        };
        io.to(room.code).emit('chat:message', chatMsg);
    });

    // ── Player Kick ──────────────────────────────────────────────────────
    socket.on('player:kick', ({ playerId }) => {
        const room = gameManager.getRoomByPlayerId(socketId);
        if (!room) return;

        // Anti-cheat: can't kick yourself, must be host
        if (playerId === socketId) return;
        const requester = room.players.get(socketId);
        if (!requester?.isHost) return;

        const kicked = room.kickPlayer(playerId, socketId);
        if (kicked) {
            io.to(playerId).emit('player:kicked');
            io.to(playerId).socketsLeave(room.code);
            broadcastRoomState(io, room.code);
        }
    });

    // ── Disconnect ───────────────────────────────────────────────────────
    socket.on('disconnect', () => handleDisconnect(io, socket));
}

// ── Stroke payload sanitization ───────────────────────────────────────────
function sanitizeStroke(data: StrokeData): StrokeData | null {
    if (!data || typeof data !== 'object') return null;

    const allowedTypes = new Set(['begin', 'move', 'end', 'clear', 'undo']);
    if (!allowedTypes.has(data.type)) return null;

    const safe: StrokeData = { type: data.type };

    if (data.color !== undefined) {
        // Validate hex color or named CSS color
        if (typeof data.color !== 'string' || !/^#[0-9a-fA-F]{3,6}$|^[a-zA-Z]+$/.test(data.color)) return null;
        safe.color = data.color;
    }

    if (data.brushSize !== undefined) {
        const size = Number(data.brushSize);
        if (!Number.isFinite(size) || size < 1 || size > 80) return null;
        safe.brushSize = size;
    }

    if (data.isEraser !== undefined) {
        if (typeof data.isEraser !== 'boolean') return null;
        safe.isEraser = data.isEraser;
    }

    if (data.points !== undefined) {
        if (!Array.isArray(data.points) || data.points.length > 500) return null;
        safe.points = data.points
            .filter(p => p && typeof p.x === 'number' && typeof p.y === 'number')
            .map(p => ({
                x: Math.round(p.x * 100) / 100,  // 2 decimal precision
                y: Math.round(p.y * 100) / 100,
            }))
            .filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));

        if (safe.points.length === 0 && data.type !== 'end') return null;
    }

    return safe;
}

// ── Disconnect Handler ────────────────────────────────────────────────────
function handleDisconnect(io: SkittleServer, socket: SkittleSocket) {
    const room = gameManager.getRoomByPlayerId(socket.id);
    if (!room) return;

    const player = room.players.get(socket.id);
    room.removePlayer(socket.id);
    gameManager.unregisterPlayer(socket.id);
    socket.leave(room.code);

    if (player) {
        const leaveMsg = buildSystemMessage(`${player.name} left the game.`);
        io.to(room.code).emit('chat:message', leaveMsg);
        io.to(room.code).emit('player:disconnected', { playerId: socket.id });
    }

    broadcastRoomState(io, room.code);
    gameManager.cleanup(room.code);
}

// ── Room Callbacks ────────────────────────────────────────────────────────
function wireRoomCallbacks(io: SkittleServer, room: import('../game/GameRoom').GameRoom) {
    room.onPhaseChange = (r) => {
        if (r.phase === 'WORD_SELECT' && r.getDrawerId()) {
            io.to(r.getDrawerId()!).emit('game:word-options', { words: r.getWordOptions() });
        }
        io.to(r.code).emit('room:state', { roomState: r.getRoomState() });
        if (r.phase === 'DRAWING') {
            io.to(r.code).emit('game:canvas-clear');
        }
    };

    room.onTick = (r) => {
        io.to(r.code).emit('game:state', { gameState: r.getGameState() });
    };

    room.onHint = (hint) => {
        io.to(room.code).emit('game:hint', { hint });
    };

    room.onRoundEnd = (r) => {
        const word = r.getCurrentWord();
        if (word) {
            const msg = buildSystemMessage(`The word was: ${word.toUpperCase()}`);
            io.to(r.code).emit('chat:message', msg);
        }
    };
}
