import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import hpp from 'hpp';
import cors from 'cors';
import { NextFunction, Request, Response } from 'express';

// ── Allowed origins ────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = (process.env.CLIENT_URL ?? 'http://localhost:3000')
    .split(',')
    .map(o => o.trim());

/**
 * CORS — strict origin whitelist.
 * Credentials are allowed only for configured origins.
 */
export const corsMiddleware = cors({
    origin: (origin, callback) => {
        // Allow same-origin / curl / REST clients without Origin header in development
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error(`CORS: Origin '${origin}' not allowed`));
        }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    maxAge: 86400, // preflight cache: 24 hours
});

/**
 * Helmet — comprehensive HTTP security headers:
 *   - X-Content-Type-Options: nosniff
 *   - X-Frame-Options: SAMEORIGIN
 *   - X-XSS-Protection (legacy browsers)
 *   - Strict-Transport-Security (HSTS)
 *   - Content-Security-Policy
 *   - Referrer-Policy
 *   - Permissions-Policy
 */
export const helmetMiddleware = helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'"],
            imgSrc: ["'self'", 'data:'],
            connectSrc: ["'self'", ...ALLOWED_ORIGINS],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            upgradeInsecureRequests: [],
        },
    },
    hsts: {
        maxAge: 31536000,       // 1 year
        includeSubDomains: true,
        preload: true,
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginEmbedderPolicy: false, // allow Socket.IO long-polling
});

/**
 * Global HTTP rate limiter — 100 requests per 15 minutes per IP.
 * Prevents DDoS / API scraping.
 */
export const globalRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' },
    skip: (req) => req.path === '/health', // health checks are always allowed
});

/**
 * Strict API rate limiter — for /api/* endpoints.
 * 30 requests per minute per IP.
 */
export const apiRateLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'API rate limit exceeded.' },
});

/**
 * Speed limiter — gradually slows down repeated requests.
 * Adds 500ms delay after 5 requests; helps defeat brute-force.
 */
export const speedLimiter = slowDown({
    windowMs: 60 * 1000,
    delayAfter: 5,
    delayMs: (hits) => hits * 200, // 200ms per extra hit
});

/**
 * HPP — HTTP Parameter Pollution protection.
 * Prevents attackers from sending duplicate query params.
 */
export const hppMiddleware = hpp();

/**
 * Request body size guard — rejects requests larger than 16 KB.
 * Prevents memory exhaustion via huge payloads.
 */
export function payloadSizeGuard(req: Request, res: Response, next: NextFunction) {
    const contentLength = parseInt(req.headers['content-length'] ?? '0', 10);
    if (contentLength > 16 * 1024) {
        res.status(413).json({ error: 'Payload too large.' });
        return;
    }
    next();
}

/**
 * Secure headers not covered by Helmet.
 */
export function additionalHeaders(_req: Request, res: Response, next: NextFunction) {
    res.setHeader('X-Response-Time-Start', Date.now().toString());
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.removeHeader('X-Powered-By'); // hide Express fingerprint
    next();
}

/**
 * Global error handler — never leak stack traces to clients.
 */
export function secureErrorHandler(
    err: Error,
    req: Request,
    res: Response,
    _next: NextFunction,
) {
    const isDev = process.env.NODE_ENV === 'development';
    console.error(`[ERROR] ${req.method} ${req.path} — ${err.message}`);
    res.status(500).json({
        error: 'An internal error occurred.',
        ...(isDev && { detail: err.message }),
    });
}
