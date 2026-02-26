'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import type { RoundResult } from '@skittle/shared';

interface RoundResultsProps {
    results: RoundResult[];
    word: string | null;
}

export function RoundResults({ results, word }: RoundResultsProps) {
    const sorted = [...results].sort((a, b) => (b.pointsEarned ?? 0) - (a.pointsEarned ?? 0));

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)' }}
        >
            <motion.div
                initial={{ scale: 0.7, y: 60 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.7, y: 60 }}
                transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                className="card max-w-lg w-full mx-4 space-y-5"
                style={{ boxShadow: 'var(--glow), 0 30px 70px rgba(0,0,0,0.35)' }}
            >
                <div className="text-center">
                    <div className="text-5xl mb-2">🎉</div>
                    <h2 className="text-2xl font-black gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        Round Over!
                    </h2>
                    {word && (
                        <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
                            The word was: <span className="font-bold" style={{ color: 'var(--accent-primary)' }}>{word}</span>
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    {sorted.map((r, i) => (
                        <motion.div
                            key={r.playerId}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.08 }}
                            className="flex items-center justify-between p-3 rounded-xl"
                            style={{ background: 'var(--bg-secondary)' }}
                        >
                            <div className="flex items-center gap-3">
                                <span className="text-lg">
                                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                                </span>
                                <div>
                                    <p className="font-semibold text-sm">{r.playerName}</p>
                                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                        Total: {r.totalScore} pts
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p
                                    className="font-black text-lg"
                                    style={{ color: r.pointsEarned > 0 ? 'var(--timer-high)' : 'var(--text-muted)' }}
                                >
                                    {r.pointsEarned > 0 ? `+${r.pointsEarned}` : '0'}
                                </p>
                                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>pts</p>
                            </div>
                        </motion.div>
                    ))}
                </div>

                <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    Next round starting soon...
                </p>
            </motion.div>
        </motion.div>
    );
}
