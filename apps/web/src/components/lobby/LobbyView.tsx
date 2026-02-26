'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { getSocket } from '@/socket/client';
import { useGameStore } from '@/stores/gameStore';
import type { Player } from '@skittle/shared';

function PlayerAvatar({ player }: { player: Player }) {
    const initials = player.name.slice(0, 2).toUpperCase();
    const colors = ['#6366f1', '#a855f7', '#ec4899', '#f59e0b', '#10b981', '#00f5ff'];
    const color = colors[player.name.charCodeAt(0) % colors.length];

    return (
        <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 relative"
            style={{ background: color, boxShadow: `0 0 12px ${color}60` }}
        >
            {initials}
            {player.isHost && (
                <span className="absolute -top-1 -right-1 text-xs">👑</span>
            )}
            {player.isDrawing && (
                <span className="absolute -bottom-1 -right-1 text-xs">✏️</span>
            )}
        </div>
    );
}

interface LobbyViewProps {
    onStart: () => void;
}

export function LobbyView({ onStart }: LobbyViewProps) {
    const { roomState, playerId } = useGameStore();
    if (!roomState) return null;

    const myPlayer = roomState.players.find(p => p.id === playerId);
    const isHost = myPlayer?.isHost ?? false;
    const canStart = roomState.players.filter(p => p.isConnected).length >= 2;

    const kickPlayer = (targetId: string) => {
        getSocket().emit('player:kick', { playerId: targetId });
    };

    const copyCode = () => {
        navigator.clipboard.writeText(roomState.code);
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center mb-8 space-y-2"
            >
                <h1 className="text-4xl font-black gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>
                    🎨 Skittle Lobby
                </h1>
                <p style={{ color: 'var(--text-muted)' }}>Waiting for players to join...</p>
            </motion.div>

            <div className="w-full max-w-2xl space-y-6">
                {/* Room Code */}
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="card text-center space-y-3"
                >
                    <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                        Room Code — Share with friends
                    </p>
                    <div className="flex items-center justify-center gap-4">
                        <span
                            className="text-4xl font-black tracking-widest font-mono gradient-text"
                            style={{ fontFamily: 'Poppins, sans-serif' }}
                        >
                            {roomState.code}
                        </span>
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={copyCode}
                            className="btn-secondary px-4 py-2 rounded-xl text-sm"
                        >
                            📋 Copy
                        </motion.button>
                    </div>
                </motion.div>

                {/* Player List */}
                <div className="card space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="font-bold text-sm uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                            Players ({roomState.players.filter(p => p.isConnected).length}/{roomState.settings.maxPlayers})
                        </h2>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        {roomState.players.map((player, i) => (
                            <motion.div
                                key={player.id}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: i * 0.05 }}
                                className="flex items-center justify-between p-3 rounded-xl"
                                style={{
                                    background: 'var(--bg-secondary)',
                                    border: player.id === playerId ? '2px solid var(--accent-primary)' : '2px solid transparent',
                                    opacity: player.isConnected ? 1 : 0.5,
                                }}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <PlayerAvatar player={player} />
                                    <div className="min-w-0">
                                        <p className="font-semibold text-sm truncate">{player.name}</p>
                                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                            {player.isHost ? 'Host' : player.isConnected ? 'Ready' : 'Disconnected'}
                                        </p>
                                    </div>
                                </div>
                                {isHost && player.id !== playerId && player.isConnected && (
                                    <button
                                        onClick={() => kickPlayer(player.id)}
                                        className="text-xs px-2 py-1 rounded-lg transition-colors"
                                        style={{ color: 'var(--timer-low)' }}
                                        title="Kick player"
                                    >
                                        ✕
                                    </button>
                                )}
                            </motion.div>
                        ))}

                        {/* Empty slots */}
                        {Array.from({ length: Math.max(0, roomState.settings.maxPlayers - roomState.players.length) }).map((_, i) => (
                            <div
                                key={`empty-${i}`}
                                className="flex items-center gap-3 p-3 rounded-xl"
                                style={{
                                    background: 'var(--bg-secondary)',
                                    border: '2px dashed var(--border-color)',
                                    opacity: 0.4,
                                }}
                            >
                                <div className="w-10 h-10 rounded-full" style={{ background: 'var(--border-color)' }} />
                                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Waiting...</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Game Settings Display */}
                <div className="card flex items-center justify-around text-center">
                    <div>
                        <p className="text-2xl font-black gradient-text">{roomState.settings.rounds}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Rounds</p>
                    </div>
                    <div style={{ width: 1, height: 40, background: 'var(--border-color)' }} />
                    <div>
                        <p className="text-2xl font-black gradient-text">{roomState.settings.roundDuration}s</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Per Round</p>
                    </div>
                    <div style={{ width: 1, height: 40, background: 'var(--border-color)' }} />
                    <div>
                        <p className="text-2xl font-black gradient-text">{roomState.settings.maxPlayers}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Max Players</p>
                    </div>
                </div>

                {/* Start Button */}
                {isHost ? (
                    <motion.button
                        onClick={onStart}
                        whileHover={{ scale: canStart ? 1.02 : 1 }}
                        whileTap={{ scale: canStart ? 0.98 : 1 }}
                        disabled={!canStart}
                        className="btn-primary w-full py-5 rounded-2xl text-lg disabled:opacity-40 disabled:cursor-not-allowed"
                        animate={canStart ? { boxShadow: ['0 4px 14px rgba(99,102,241,0.3)', '0 4px 24px rgba(99,102,241,0.6)', '0 4px 14px rgba(99,102,241,0.3)'] } : {}}
                        transition={{ duration: 2, repeat: Infinity }}
                    >
                        {canStart ? '🚀 Start Game!' : '⏳ Waiting for players...'}
                    </motion.button>
                ) : (
                    <div className="card text-center py-6">
                        <motion.div
                            animate={{ opacity: [0.4, 1, 0.4] }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                            className="text-4xl mb-3"
                        >
                            ⏳
                        </motion.div>
                        <p className="font-semibold">Waiting for host to start the game...</p>
                    </div>
                )}
            </div>
        </div>
    );
}
