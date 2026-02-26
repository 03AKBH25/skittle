import xss from 'xss';
import validator from 'validator';
import { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@skittle/shared';

type SkittleSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type SkittleServer = Server<ClientToServerEvents, ServerToClientEvents>;

// ── Constants ────────────────────────────────────────────────────────────
const MAX_CONNECTIONS_PER_IP = 5;       // max parallel sockets per client IP
const MAX_MESSAGE_LENGTH = 200;     // chat / guess max chars
const MAX_PLAYER_NAME_LENGTH = 20;
const MIN_PLAYER_NAME_LENGTH = 2;
const MAX_EVENTS_PER_SECOND = 20;      // socket event flood guard
const MAX_ROOM_CODE_LENGTH = 6;

// ── Per-IP connection tracker ─────────────────────────────────────────────
const ipConnectionCount = new Map<string, number>();

// ── Per-socket event rate tracker ─────────────────────────────────────────
const socketEventLog = new Map<string, number[]>();

// ── Helpers ───────────────────────────────────────────────────────────────

/** Extract best-effort client IP (respects X-Forwarded-For when trusted) */
function getClientIP(socket: SkittleSocket): string {
    const forwarded = socket.handshake.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
    return socket.handshake.address ?? 'unknown';
}

/** Strip HTML/script injection from any string (XSS sanitize) */
export function sanitizeString(input: unknown, maxLen = MAX_MESSAGE_LENGTH): string {
    if (typeof input !== 'string') return '';
    return xss(input.trim()).slice(0, maxLen);
}

/** Sanitize player name: alphanum + spaces + common chars, no HTML */
export function sanitizePlayerName(name: unknown): string | null {
    const s = sanitizeString(name, MAX_PLAYER_NAME_LENGTH).trim();
    if (s.length < MIN_PLAYER_NAME_LENGTH) return null;
    // Allow letters, numbers, spaces, hyphens, apostrophes, underscores
    if (!/^[\w\s'\-\.]+$/u.test(s)) return null;
    return s;
}

/** Sanitize a room code: only uppercase alphanumeric */
export function sanitizeRoomCode(code: unknown): string | null {
    if (typeof code !== 'string') return null;
    const s = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.length !== MAX_ROOM_CODE_LENGTH) return null;
    return s;
}

/** Sanitize a word choice: letters and hyphens only */
export function sanitizeWord(word: unknown): string | null {
    if (typeof word !== 'string') return null;
    const s = word.trim().toLowerCase();
    if (s.length < 2 || s.length > 50) return null;
    if (!/^[a-z\s\-']+$/.test(s)) return null;
    return s;
}

/** Event rate limiter per socket — prevents socket flood/DDoS */
function isSocketEventFlooding(socketId: string): boolean {
    const now = Date.now();
    const log = (socketEventLog.get(socketId) ?? []).filter(t => now - t < 1000);
    if (log.length >= MAX_EVENTS_PER_SECOND) return true;
    socketEventLog.set(socketId, [...log, now]);
    return false;
}

// ── Socket.IO Connection Guard ────────────────────────────────────────────

/**
 * Registers connection-level security guards on the Socket.IO server:
 *  1. IP-based connection limit (max 5 sockets per IP)
 *  2. Event-level flood protection (20 events/sec per socket)
 *  3. Origin validation on WebSocket handshake
 *  4. Cleanup on disconnect
 */
export function registerSocketSecurity(io: SkittleServer): void {
    const allowedOrigins = (process.env.CLIENT_URL ?? 'http://localhost:3000')
        .split(',')
        .map(o => o.trim());

    // ── Handshake validation (middleware) ───────────────────────────────
    io.use((socket, next) => {
        const origin = socket.handshake.headers.origin;
        const ip = getClientIP(socket);

        // 1. Origin check (skip for same-origin / REST pollers without origin)
        if (origin && !allowedOrigins.includes(origin)) {
            console.warn(`[SECURITY] Rejected socket from unauthorized origin: ${origin}`);
            return next(new Error('Origin not allowed'));
        }

        // 2. IP connection limit
        const count = (ipConnectionCount.get(ip) ?? 0) + 1;
        if (count > MAX_CONNECTIONS_PER_IP) {
            console.warn(`[SECURITY] Too many connections from IP ${ip}: ${count}`);
            return next(new Error('Too many connections from your IP address'));
        }
        ipConnectionCount.set(ip, count);

        // 3. Validate handshake auth object (basic type safety)
        const auth = socket.handshake.auth;
        if (auth && typeof auth !== 'object') {
            return next(new Error('Invalid handshake'));
        }

        next();
    });

    // ── Per-connection event flood guard ────────────────────────────────
    io.on('connection', (socket) => {
        const ip = getClientIP(socket);

        // Wrap onAny to intercept ALL events with flood check
        socket.onAny((_event, ..._args) => {
            if (isSocketEventFlooding(socket.id)) {
                console.warn(`[SECURITY] Event flood detected — disconnecting socket ${socket.id} (IP: ${ip})`);
                socket.emit('room:error', { message: 'Event rate limit exceeded. Please slow down.' });
                socket.disconnect(true);
            }
        });

        // Cleanup on disconnect
        socket.on('disconnect', () => {
            // Decrement IP connection count
            const current = ipConnectionCount.get(ip) ?? 1;
            if (current <= 1) ipConnectionCount.delete(ip);
            else ipConnectionCount.set(ip, current - 1);

            // Clean up event log
            socketEventLog.delete(socket.id);
        });
    });
}

// ── Input Validation Helpers (for use in handlers) ───────────────────────

export function isValidMessageContent(content: unknown): boolean {
    if (typeof content !== 'string') return false;
    const s = content.trim();
    return s.length > 0 && s.length <= MAX_MESSAGE_LENGTH;
}

export function isValidSettings(settings: unknown): boolean {
    if (!settings || typeof settings !== 'object') return true; // empty is fine
    const s = settings as Record<string, unknown>;
    if (s.rounds !== undefined && (typeof s.rounds !== 'number' || s.rounds < 1 || s.rounds > 10)) return false;
    if (s.roundDuration !== undefined && (typeof s.roundDuration !== 'number' || s.roundDuration < 30 || s.roundDuration > 180)) return false;
    if (s.maxPlayers !== undefined && (typeof s.maxPlayers !== 'number' || s.maxPlayers < 2 || s.maxPlayers > 12)) return false;
    if (s.customWords !== undefined) {
        if (!Array.isArray(s.customWords)) return false;
        if (s.customWords.length > 100) return false;
        if (s.customWords.some((w: unknown) => typeof w !== 'string' || w.length > 50)) return false;
    }
    return true;
}
