import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket } from '@/socket/client';
import { useCommunityStore } from '@/stores/communityStore';
import type { Community, CommunityState, ChatMessage } from '@skittle/shared';

export function useCommunity() {
    const store = useCommunityStore();
    const router = useRouter();

    useEffect(() => {
        const socket = getSocket();

        socket.on('community:joined', ({ communityState, memberId }: { communityState: CommunityState; memberId: string }) => {
            store.setCommunityState(communityState, memberId);
            router.push(`/community/${communityState.code}`);
        });

        socket.on('community:state', ({ communityState }: { communityState: CommunityState }) => {
            store.updateCommunityState(communityState);
        });

        socket.on('community:message', (msg: ChatMessage) => {
            store.addCommunityMessage(msg);
        });

        socket.on('community:error', ({ message }: { message: string }) => {
            store.setCommunityError(message);
        });

        socket.on('community:list', ({ communities }: { communities: Community[] }) => {
            store.setPublicCommunities(communities);
        });

        return () => {
            socket.off('community:joined');
            socket.off('community:state');
            socket.off('community:message');
            socket.off('community:error');
            socket.off('community:list');
        };
    }, []);

    const createCommunity = (data: {
        playerName: string;
        name: string;
        description: string;
        emoji: string;
        category: string;
        isPublic: boolean;
        maxMembers: number;
    }) => {
        const socket = getSocket();
        if (!socket.connected) socket.connect();
        socket.emit('community:create', {
            playerName: data.playerName,
            name: data.name,
            description: data.description,
            emoji: data.emoji,
            category: data.category,
            settings: { isPublic: data.isPublic, maxMembers: data.maxMembers },
        });
    };

    const joinCommunity = (playerName: string, communityCode: string) => {
        const socket = getSocket();
        if (!socket.connected) socket.connect();
        socket.emit('community:join', { playerName, communityCode });
    };

    const sendMessage = (message: string) => {
        getSocket().emit('community:send', { message });
    };

    const leaveCommunity = () => {
        getSocket().emit('community:leave');
        store.clearCommunity();
        router.push('/');
    };

    return {
        ...store,
        createCommunity,
        joinCommunity,
        sendMessage,
        leaveCommunity,
    };
}
