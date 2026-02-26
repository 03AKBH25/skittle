'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getSocket, connectSocket } from '@/socket/client';
import { useGameStore } from '@/stores/gameStore';

export function useSocket() {
    const router = useRouter();
    const {
        setPlayerId, setRoomState, setGameState, addMessage,
        setWordOptions, setConnecting, setConnectionError,
    } = useGameStore();

    useEffect(() => {
        const socket = getSocket();
        connectSocket();
        setConnecting(true);

        socket.on('connect', () => {
            setConnecting(false);
            setConnectionError(null);
        });

        socket.on('connect_error', (err) => {
            setConnecting(false);
            setConnectionError('Cannot connect to server. Is it running?');
        });

        socket.on('disconnect', () => {
            // Handled gracefully — show reconnecting UI
        });

        socket.on('room:joined', ({ roomState, playerId }) => {
            setPlayerId(playerId);
            setRoomState(roomState);
            router.push(`/room/${roomState.code}`);
        });

        socket.on('room:state', ({ roomState }) => {
            setRoomState(roomState);
        });

        socket.on('room:error', ({ message }) => {
            setConnectionError(message);
        });

        socket.on('game:state', ({ gameState }) => {
            setGameState(gameState);
        });

        socket.on('game:word-options', ({ words }) => {
            setWordOptions(words);
        });

        socket.on('chat:message', (msg) => {
            addMessage(msg);
        });

        socket.on('player:kicked', () => {
            router.push('/?kicked=true');
        });

        socket.on('game:hint', ({ hint }) => {
            // Update word hint in game state
            const gs = useGameStore.getState().gameState;
            if (gs) useGameStore.getState().setGameState({ ...gs, wordHint: hint });
        });

        return () => {
            socket.off('connect');
            socket.off('connect_error');
            socket.off('disconnect');
            socket.off('room:joined');
            socket.off('room:state');
            socket.off('room:error');
            socket.off('game:state');
            socket.off('game:word-options');
            socket.off('chat:message');
            socket.off('player:kicked');
            socket.off('game:hint');
        };
    }, []);

    const createRoom = useCallback((playerName: string, settings: Record<string, unknown> = {}) => {
        setConnectionError(null);
        getSocket().emit('room:create', { playerName, settings });
    }, []);

    const joinRoom = useCallback((roomCode: string, playerName: string) => {
        setConnectionError(null);
        getSocket().emit('room:join', { roomCode: roomCode.toUpperCase(), playerName });
    }, []);

    return { createRoom, joinRoom, socket: getSocket() };
}
