import { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents, ChatMessage } from '@skittle/shared';
import { communityManager } from '../community/CommunityManager';
import { sanitizeString, sanitizePlayerName } from '../security/socketSecurity';
import { v4 as uuidv4 } from 'uuid';

type SkittleSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type SkittleServer = Server<ClientToServerEvents, ServerToClientEvents>;

// Simple chat rate limiter for community chat
const chatRateLimits = new Map<string, number[]>();
function isChatRateLimited(id: string): boolean {
    const now = Date.now();
    const log = (chatRateLimits.get(id) ?? []).filter(t => now - t < 3000);
    if (log.length >= 5) return true;
    chatRateLimits.set(id, [...log, now]);
    return false;
}

function systemMsg(content: string): ChatMessage {
    return { id: uuidv4(), type: 'system', senderId: 'system', senderName: 'System', content, timestamp: Date.now() };
}

export function registerCommunityHandlers(io: SkittleServer, socket: SkittleSocket) {
    const { id: socketId } = socket;

    // ── Create Community ────────────────────────────────────────────────
    socket.on('community:create', ({ playerName, name, description, emoji, category, settings }) => {
        try {
            const safeName = sanitizePlayerName(playerName);
            const safeTitle = sanitizeString(name, 40);
            const safeDesc = sanitizeString(description, 200);
            const safeEmoji = typeof emoji === 'string' ? emoji.slice(0, 4) : '🎮';
            const safeCat = sanitizeString(category, 30) || 'Gaming';

            if (!safeName) return socket.emit('community:error', { message: 'Invalid player name.' });
            if (!safeTitle) return socket.emit('community:error', { message: 'Community name required.' });

            // Validate settings
            const safeSettings = {
                isPublic: typeof settings?.isPublic === 'boolean' ? settings.isPublic : true,
                maxMembers: Math.min(Math.max(Number(settings?.maxMembers ?? 100), 2), 500),
            };

            const community = communityManager.createCommunity(socketId, safeName, {
                name: safeTitle, description: safeDesc, emoji: safeEmoji, category: safeCat, settings: safeSettings,
            });
            communityManager.registerMember(socketId, community.code);
            socket.join(`community:${community.code}`);

            socket.emit('community:joined', { communityState: community.getCommunityState(), memberId: socketId });
        } catch {
            socket.emit('community:error', { message: 'Failed to create community.' });
        }
    });

    // ── Join Community ──────────────────────────────────────────────────
    socket.on('community:join', ({ playerName, communityCode }) => {
        try {
            const safeName = sanitizePlayerName(playerName);
            const safeCode = typeof communityCode === 'string' ? communityCode.trim().toUpperCase().slice(0, 6) : '';

            if (!safeName) return socket.emit('community:error', { message: 'Invalid player name.' });
            if (!safeCode) return socket.emit('community:error', { message: 'Invalid community code.' });

            const community = communityManager.getCommunity(safeCode);
            if (!community) return socket.emit('community:error', { message: 'Community not found.' });
            if (community.memberCount >= community.settings.maxMembers) {
                return socket.emit('community:error', { message: 'Community is full.' });
            }

            const member = community.addMember(socketId, safeName);
            communityManager.registerMember(socketId, community.code);
            socket.join(`community:${community.code}`);

            const joinMsg = systemMsg(`👋 ${member.name} joined the community!`);
            community.addMessage(joinMsg);

            socket.emit('community:joined', { communityState: community.getCommunityState(), memberId: socketId });
            socket.to(`community:${community.code}`).emit('community:state', { communityState: community.getCommunityState() });
            io.to(`community:${community.code}`).emit('community:message', joinMsg);
        } catch {
            socket.emit('community:error', { message: 'Failed to join community.' });
        }
    });

    // ── Leave Community ─────────────────────────────────────────────────
    socket.on('community:leave', () => handleCommunityLeave(io, socket));

    // ── Community Chat ──────────────────────────────────────────────────
    socket.on('community:send', ({ message }) => {
        const community = communityManager.getCommunityByMemberId(socketId);
        if (!community) return;

        const member = community.members.get(socketId);
        if (!member) return;

        const trimmed = sanitizeString(message, 200);
        if (!trimmed) return;
        if (isChatRateLimited(socketId)) {
            socket.emit('community:error', { message: 'You are sending messages too fast.' });
            return;
        }

        const chatMsg: ChatMessage = {
            id: uuidv4(), type: 'chat', senderId: socketId,
            senderName: member.name, content: trimmed, timestamp: Date.now(),
        };
        community.addMessage(chatMsg);
        io.to(`community:${community.code}`).emit('community:message', chatMsg);
    });

    // ── Disconnect ──────────────────────────────────────────────────────
    socket.on('disconnect', () => handleCommunityLeave(io, socket));
}

function handleCommunityLeave(io: SkittleServer, socket: SkittleSocket) {
    const community = communityManager.getCommunityByMemberId(socket.id);
    if (!community) return;

    const member = community.members.get(socket.id);
    community.removeMember(socket.id);
    communityManager.unregisterMember(socket.id);
    socket.leave(`community:${community.code}`);

    if (member) {
        const leaveMsg = systemMsg(`${member.name} left the community.`);
        community.addMessage(leaveMsg);
        io.to(`community:${community.code}`).emit('community:message', leaveMsg);
        if (!community.isEmpty()) {
            io.to(`community:${community.code}`).emit('community:state', { communityState: community.getCommunityState() });
        }
    }
    communityManager.cleanup(community.code);
}
