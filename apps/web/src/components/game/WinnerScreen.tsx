'use client';

import { motion } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { useRouter } from 'next/navigation';

export function WinnerScreen() {
    const { roomState } = useGameStore();
    const router = useRouter();

    if (!roomState) return null;

    const sorted = [...roomState.players].sort((a, b) => b.score - a.score);
    const winner = sorted[0];
    const podium = sorted.slice(0, 3);

    const podiumOrder = [podium[1], podium[0], podium[2]].filter(Boolean);
    const podiumHeights = [120, 160, 100];
    const podiumMedals = ['🥈', '🥇', '🥉'];

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4 overflow-auto"
            style={{ background: 'var(--bg-primary)' }}
        >
            {/* Confetti effect via CSS */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                {Array.from({ length: 20 }).map((_, i) => (
                    <motion.div
                        key={i}
                        className="absolute w-3 h-3 rounded-full"
                        style={{
                            left: `${Math.random() * 100}%`,
                            background: ['#6366f1', '#a855f7', '#f59e0b', '#22c55e', '#ef4444'][i % 5],
                        }}
                        animate={{
                            y: ['0vh', '110vh'],
                            x: [0, (Math.random() - 0.5) * 200],
                            rotate: [0, Math.random() * 720],
                            opacity: [1, 0],
                        }}
                        transition={{
                            duration: Math.random() * 3 + 2,
                            delay: Math.random() * 2,
                            repeat: Infinity,
                            ease: 'easeIn',
                        }}
                    />
                ))}
            </div>

            <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="text-7xl mb-4"
            >
                🏆
            </motion.div>

            <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-5xl font-black gradient-text mb-2"
                style={{ fontFamily: 'Poppins, sans-serif' }}
            >
                {winner?.name} Wins!
            </motion.h1>

            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mb-10"
                style={{ color: 'var(--text-muted)' }}
            >
                Final Scores
            </motion.p>

            {/* Podium */}
            <div className="flex items-end gap-4 mb-10">
                {podiumOrder.map((player, i) => (
                    player && (
                        <motion.div
                            key={player.id}
                            initial={{ opacity: 0, y: 60 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 + i * 0.15, type: 'spring' }}
                            className="flex flex-col items-center"
                        >
                            <div className="text-2xl mb-2">{podiumMedals[i]}</div>
                            <p className="font-bold text-sm mb-2 whitespace-nowrap">{player.name}</p>
                            <p className="font-black gradient-text text-lg mb-2">{player.score} pts</p>
                            <div
                                className="w-24 rounded-t-xl flex items-end justify-center pb-3 text-white font-bold text-2xl"
                                style={{
                                    height: podiumHeights[i],
                                    background: 'var(--accent-grad)',
                                    opacity: i === 1 ? 1 : 0.65,
                                }}
                            >
                                {i === 0 ? '2' : i === 1 ? '1' : '3'}
                            </div>
                        </motion.div>
                    )
                ))}
            </div>

            {/* All players */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="card w-full max-w-md space-y-2 mb-8"
            >
                {sorted.map((p, i) => (
                    <div key={p.id} className="flex items-center justify-between py-1">
                        <div className="flex items-center gap-3">
                            <span className="text-sm w-6">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}</span>
                            <span className="font-semibold text-sm">{p.name}</span>
                        </div>
                        <span className="font-black gradient-text">{p.score} pts</span>
                    </div>
                ))}
            </motion.div>

            <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => router.push('/')}
                className="btn-primary py-4 px-10 rounded-2xl text-lg"
            >
                🏠 Back to Home
            </motion.button>
        </motion.div>
    );
}
