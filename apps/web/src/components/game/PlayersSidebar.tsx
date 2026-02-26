'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';

export function PlayersSidebar() {
    const { roomState, playerId, gameState } = useGameStore();
    if (!roomState) return null;

    const sorted = [...roomState.players].sort((a, b) => b.score - a.score);

    return (
        <div
            className="flex flex-col h-full"
            style={{ background: 'var(--scoreboard-bg)' }}
        >
            {/* Header */}
            <div
                className="px-4 py-3 border-b flex items-center gap-2"
                style={{ borderColor: 'var(--border-color)' }}
            >
                <span className="text-lg">🏆</span>
                <h3 className="font-bold text-sm">Players</h3>
                <span className="badge ml-auto">{sorted.filter(p => p.isConnected).length}</span>
            </div>

            {/* Players */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
                <AnimatePresence>
                    {sorted.map((player, index) => {
                        const isMe = player.id === playerId;
                        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : null;
                        const initials = player.name.slice(0, 2).toUpperCase();
                        const colors = ['#6366f1', '#a855f7', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'];
                        const avatarColor = colors[player.name.charCodeAt(0) % colors.length];

                        return (
                            <motion.div
                                key={player.id}
                                layout
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: player.isConnected ? 1 : 0.4, x: 0 }}
                                className="flex items-center gap-2.5 p-2.5 rounded-xl transition-all"
                                style={{
                                    background: isMe ? 'var(--bg-overlay)' : 'transparent',
                                    border: isMe ? '2px solid var(--accent-primary)' : '2px solid transparent',
                                }}
                            >
                                {/* Rank */}
                                <span className="text-sm w-6 text-center flex-shrink-0">
                                    {medal ?? <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>#{index + 1}</span>}
                                </span>

                                {/* Avatar */}
                                <div
                                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 relative"
                                    style={{ background: avatarColor }}
                                >
                                    {initials}
                                    {player.isHost && <span className="absolute -top-1 -right-1 text-xs">👑</span>}
                                    {player.isDrawing && <span className="absolute -bottom-1 -right-1 text-xs">✏️</span>}
                                    {player.hasGuessed && !player.isDrawing && (
                                        <span className="absolute -bottom-1 -right-1 text-xs">✅</span>
                                    )}
                                </div>

                                {/* Name + score */}
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-xs truncate">
                                        {player.name} {isMe && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>(you)</span>}
                                    </p>
                                    <p className="text-xs font-bold gradient-text">{player.score} pts</p>
                                </div>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>
        </div>
    );
}
