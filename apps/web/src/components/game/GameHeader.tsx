'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';

export function GameHeader() {
    const { gameState, roomState, playerId } = useGameStore();
    const [timerColor, setTimerColor] = useState('var(--timer-high)');

    useEffect(() => {
        if (!gameState) return;
        const ratio = gameState.timeLeft / gameState.roundDuration;
        if (ratio > 0.5) setTimerColor('var(--timer-high)');
        else if (ratio > 0.25) setTimerColor('var(--timer-mid)');
        else setTimerColor('var(--timer-low)');
    }, [gameState?.timeLeft]);

    if (!gameState || !roomState) return null;

    const amDrawer = roomState.players.find(p => p.id === playerId)?.isDrawing;
    const currentWord = amDrawer
        ? (roomState as any)._currentWord  // only visible to drawer via server
        : null;

    return (
        <div
            className="flex items-center gap-4 px-4 py-3 rounded-2xl"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)' }}
        >
            {/* Round info */}
            <div className="flex-shrink-0 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Round</p>
                <p className="text-xl font-black gradient-text">
                    {gameState.round}/{gameState.maxRounds}
                </p>
            </div>

            <div style={{ width: 1, height: 36, background: 'var(--border-color)' }} />

            {/* Drawer */}
            <div className="flex-shrink-0 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Drawing</p>
                <p className="text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>
                    ✏️ {gameState.drawerName ?? 'Unknown'}
                </p>
            </div>

            <div style={{ width: 1, height: 36, background: 'var(--border-color)' }} />

            {/* Word display */}
            <div className="flex-1 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    {amDrawer ? 'Your Word' : 'Guess this!'}
                </p>
                <div className="flex items-center justify-center gap-1 flex-wrap">
                    <AnimatePresence mode="popLayout">
                        {(gameState.wordHint ?? '')
                            .split('')
                            .map((ch, i) => (
                                <motion.span
                                    key={`${i}-${ch}`}
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    className="font-black"
                                    style={{
                                        fontSize: ch === ' ' ? '8px' : '18px',
                                        color: ch !== '_' && ch !== ' ' ? 'var(--accent-primary)' : 'var(--text-primary)',
                                        width: ch === ' ' ? '10px' : '16px',
                                        display: 'inline-block',
                                        textAlign: 'center',
                                        borderBottom: ch === '_' ? '2px solid var(--text-primary)' : 'none',
                                        lineHeight: '1.5',
                                        fontFamily: 'Poppins, sans-serif',
                                    }}
                                >
                                    {ch === '_' ? '\u00A0' : ch}
                                </motion.span>
                            ))}
                    </AnimatePresence>
                </div>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {gameState.wordLength} letters
                </p>
            </div>

            <div style={{ width: 1, height: 36, background: 'var(--border-color)' }} />

            {/* Timer */}
            <div className="flex-shrink-0 text-center min-w-[60px]">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Time</p>
                <motion.p
                    key={gameState.timeLeft}
                    animate={gameState.timeLeft <= 10 ? { scale: [1, 1.15, 1] } : {}}
                    transition={{ duration: 0.5 }}
                    className="text-2xl font-black"
                    style={{ color: timerColor, fontFamily: 'Poppins, sans-serif' }}
                >
                    {gameState.timeLeft}
                </motion.p>
            </div>

            {/* Timer bar */}
            <div className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl overflow-hidden" style={{ opacity: 0.6 }}>
                <motion.div
                    style={{ height: '100%', background: timerColor, originX: 0 }}
                    animate={{ scaleX: gameState.timeLeft / gameState.roundDuration }}
                    transition={{ duration: 0.8, ease: 'linear' }}
                />
            </div>
        </div>
    );
}
