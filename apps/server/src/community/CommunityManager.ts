import { CommunityRoom } from './CommunityRoom';

class CommunityManager {
    private communities = new Map<string, CommunityRoom>(); // code → room
    private memberToCommunity = new Map<string, string>();   // socketId → code

    createCommunity(
        ownerId: string,
        ownerName: string,
        opts: ConstructorParameters<typeof CommunityRoom>[2]
    ): CommunityRoom {
        const community = new CommunityRoom(ownerId, ownerName, opts);
        // Ensure unique code
        while (this.communities.has(community.code)) {
            (community as any).code = (community.constructor as any).randomCode?.() ?? Math.random().toString(36).slice(2, 8).toUpperCase();
        }
        this.communities.set(community.code, community);
        this.memberToCommunity.set(ownerId, community.code);
        return community;
    }

    getCommunity(code: string): CommunityRoom | undefined {
        return this.communities.get(code.toUpperCase());
    }

    getCommunityByMemberId(memberId: string): CommunityRoom | undefined {
        const code = this.memberToCommunity.get(memberId);
        return code ? this.communities.get(code) : undefined;
    }

    registerMember(memberId: string, code: string) {
        this.memberToCommunity.set(memberId, code);
    }

    unregisterMember(memberId: string) {
        this.memberToCommunity.delete(memberId);
    }

    listPublic() {
        return [...this.communities.values()]
            .filter(c => c.settings.isPublic)
            .sort((a, b) => b.memberCount - a.memberCount)
            .slice(0, 50)
            .map(c => c.getPublicInfo());
    }

    cleanup(code: string) {
        const community = this.communities.get(code);
        if (community?.isEmpty()) {
            this.communities.delete(code);
        }
    }

    get totalCount() {
        return this.communities.size;
    }
}

export const communityManager = new CommunityManager();
