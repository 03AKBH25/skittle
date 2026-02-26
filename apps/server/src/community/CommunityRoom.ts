import { v4 as uuidv4 } from 'uuid';
import type { CommunityMember, CommunitySettings, CommunityState, ChatMessage } from '@skittle/shared';

function randomCode(len = 6): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export class CommunityRoom {
    readonly id: string;
    readonly code: string;

    name: string;
    description: string;
    emoji: string;
    category: string;
    ownerId: string;
    ownerName: string;
    settings: Required<CommunitySettings>;
    createdAt: number;

    members = new Map<string, CommunityMember>();
    messages: ChatMessage[] = [];

    constructor(ownerId: string, ownerName: string, opts: {
        name: string;
        description: string;
        emoji: string;
        category: string;
        settings?: Partial<CommunitySettings>;
    }) {
        this.id = uuidv4();
        this.code = randomCode();
        this.ownerId = ownerId;
        this.ownerName = ownerName;
        this.name = opts.name.trim().slice(0, 40);
        this.description = opts.description.trim().slice(0, 200);
        this.emoji = opts.emoji ?? '🎮';
        this.category = opts.category ?? 'Gaming';
        this.createdAt = Date.now();

        this.settings = {
            isPublic: opts.settings?.isPublic ?? true,
            maxMembers: Math.min(opts.settings?.maxMembers ?? 100, 500),
        };

        // Auto-add owner
        this.members.set(ownerId, {
            id: ownerId,
            name: ownerName,
            joinedAt: Date.now(),
            isOwner: true,
            isOnline: true,
        });
    }

    addMember(id: string, name: string): CommunityMember {
        const existing = this.members.get(id);
        if (existing) {
            existing.isOnline = true;
            return existing;
        }
        const member: CommunityMember = {
            id, name, joinedAt: Date.now(), isOwner: false, isOnline: true,
        };
        this.members.set(id, member);
        return member;
    }

    removeMember(id: string): boolean {
        const m = this.members.get(id);
        if (!m) return false;
        if (m.isOwner) {
            this.members.delete(id);
            // Transfer ownership to next member
            const next = [...this.members.values()][0];
            if (next) {
                next.isOwner = true;
                this.ownerId = next.id;
                this.ownerName = next.name;
            }
        } else {
            this.members.delete(id);
        }
        return true;
    }

    setOnline(id: string, online: boolean) {
        const m = this.members.get(id);
        if (m) m.isOnline = online;
    }

    addMessage(msg: ChatMessage) {
        this.messages.push(msg);
        // Keep only last 200 messages in memory
        if (this.messages.length > 200) this.messages.shift();
    }

    get memberCount() {
        return this.members.size;
    }

    getCommunityState(): CommunityState {
        return {
            id: this.id,
            code: this.code,
            name: this.name,
            description: this.description,
            emoji: this.emoji,
            category: this.category,
            ownerId: this.ownerId,
            ownerName: this.ownerName,
            memberCount: this.memberCount,
            settings: this.settings,
            createdAt: this.createdAt,
            members: [...this.members.values()],
            messages: this.messages,
        };
    }

    getPublicInfo() {
        return {
            id: this.id,
            code: this.code,
            name: this.name,
            description: this.description,
            emoji: this.emoji,
            category: this.category,
            ownerId: this.ownerId,
            ownerName: this.ownerName,
            memberCount: this.memberCount,
            settings: this.settings,
            createdAt: this.createdAt,
        };
    }

    isEmpty() {
        return this.members.size === 0;
    }
}
