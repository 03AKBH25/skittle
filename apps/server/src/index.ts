import 'dotenv/config';
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@skittle/shared';

import {
    corsMiddleware,
    helmetMiddleware,
    globalRateLimiter,
    apiRateLimiter,
    speedLimiter,
    hppMiddleware,
    payloadSizeGuard,
    additionalHeaders,
    secureErrorHandler,
} from './security/httpSecurity';
import { registerSocketSecurity } from './security/socketSecurity';
import { registerSocketHandlers } from './socket/handlers';
import { registerCommunityHandlers } from './community/communityHandlers';
import { gameManager } from './game/GameManager';
import { communityManager } from './community/CommunityManager';

// ── Validate required environment ─────────────────────────────────────────
const PORT = process.env.PORT ?? 4000;
const CLIENT_URL = process.env.CLIENT_URL ?? 'http://localhost:3000';
const NODE_ENV = process.env.NODE_ENV ?? 'development';

if (NODE_ENV === 'production' && !process.env.CLIENT_URL) {
    console.error('[FATAL] CLIENT_URL must be set in production!');
    process.exit(1);
}

// ── Express App ───────────────────────────────────────────────────────────
const app = express();

// 1. Security headers (Helmet — must be first)
app.use(helmetMiddleware);

// 2. Additional custom headers
app.use(additionalHeaders);

// 3. CORS — strict origin whitelist
app.use(corsMiddleware);

// 4. HTTP Parameter Pollution protection
app.use(hppMiddleware);

// 5. Body parsing with size limits
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: false, limit: '16kb' }));

// 6. Payload size guard (Content-Length header check before body is read)
app.use(payloadSizeGuard);

// 7. Global rate limiter
app.use(globalRateLimiter);

// 8. Speed limiter (brute-force mitigation)
app.use(speedLimiter);

// ── Routes ────────────────────────────────────────────────────────────────

// Health check — no rate limit, no auth required
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: Math.floor(process.uptime()), env: NODE_ENV });
});

// Public rooms list — stricter rate limit on API routes
app.use('/api', apiRateLimiter);
app.get('/api/rooms', (_req, res) => {
    res.json(gameManager.listPublicRooms());
});
app.get('/api/communities', (_req, res) => {
    res.json(communityManager.listPublic());
});

// 404 for unknown routes
app.use((_req, res) => {
    res.status(404).json({ error: 'Not found.' });
});

// 9. Secure error handler (must be last Express middleware)
app.use(secureErrorHandler);

// ── HTTP Server ───────────────────────────────────────────────────────────
const server = http.createServer(app);

// ── Socket.IO ─────────────────────────────────────────────────────────────
const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
    cors: {
        origin: CLIENT_URL.split(',').map(o => o.trim()),
        methods: ['GET', 'POST'],
        credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 20000,
    pingInterval: 10000,
    maxHttpBufferSize: 1e5,   // 100 KB max per message (blocks oversized payloads)
    connectTimeout: 10000, // kick unresponsive clients after 10s handshake
    allowEIO3: false, // only Engine.IO v4 (latest)
});

// 10. Socket security: IP limits, event flood guard, origin validation
registerSocketSecurity(io);

// 11. Game event handlers
io.on('connection', (socket) => {
    if (NODE_ENV !== 'production') {
        console.log(`[+] Connected: ${socket.id}`);
    }
    registerSocketHandlers(io, socket);
    registerCommunityHandlers(io, socket);
    socket.on('disconnect', (reason) => {
        if (NODE_ENV !== 'production') {
            console.log(`[-] Disconnected: ${socket.id} (${reason})`);
        }
    });
});

// ── Start ─────────────────────────────────────────────────────────────────
server.listen(PORT, () => {
    console.log(`🎮 Skittle server running on port ${PORT} [${NODE_ENV}]`);
    console.log(`🔒 Security: Helmet ✓ | CORS ✓ | Rate-limit ✓ | Socket guard ✓`);
});

// ── Graceful shutdown ─────────────────────────────────────────────────────
process.on('SIGTERM', () => {
    console.log('[SERVER] SIGTERM received — shutting down gracefully');
    server.close(() => process.exit(0));
});
process.on('SIGINT', () => {
    server.close(() => process.exit(0));
});
// Catch unhandled promises — never crash silently
process.on('unhandledRejection', (reason) => {
    console.error('[UNHANDLED REJECTION]', reason);
});
process.on('uncaughtException', (err) => {
    console.error('[UNCAUGHT EXCEPTION]', err);
    process.exit(1); // hard crash — let process manager restart
});
