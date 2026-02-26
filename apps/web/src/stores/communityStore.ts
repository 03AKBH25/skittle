import { create } from 'zustand';
import type { CommunityState, ChatMessage, Community } from '@skittle/shared';

interface CommunityStoreState {
    communityState: CommunityState | null;
    memberId: string | null;
    communityMessages: ChatMessage[];
    publicCommunities: Community[];
    communityError: string | null;

    // Actions
    setCommunityState: (state: CommunityState, memberId: string) => void;
    updateCommunityState: (state: CommunityState) => void;
    addCommunityMessage: (msg: ChatMessage) => void;
    setPublicCommunities: (list: Community[]) => void;
    setCommunityError: (err: string | null) => void;
    clearCommunity: () => void;
}

export const useCommunityStore = create<CommunityStoreState>((set) => ({
    communityState: null,
    memberId: null,
    communityMessages: [],
    publicCommunities: [],
    communityError: null,

    setCommunityState: (communityState, memberId) =>
        set({ communityState, memberId, communityMessages: communityState.messages, communityError: null }),

    updateCommunityState: (communityState) =>
        set((s) => ({ communityState, communityMessages: s.communityMessages })),

    addCommunityMessage: (msg) =>
        set((s) => ({ communityMessages: [...s.communityMessages.slice(-199), msg] })),

    setPublicCommunities: (publicCommunities) => set({ publicCommunities }),

    setCommunityError: (communityError) => set({ communityError }),

    clearCommunity: () => set({
        communityState: null,
        memberId: null,
        communityMessages: [],
        communityError: null,
    }),
}));
