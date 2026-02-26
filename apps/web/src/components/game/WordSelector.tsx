'use client';

import { motion } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { getSocket } from '@/socket/client';

export function WordSelector() {
    const { wordOptions, clearWordOptions } = useGameStore();

    const choose = (word: string) => {
        getSocket().emit('game:word-chosen', { word });
        clearWordOptions();
    };

    if (!wordOptions) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)' }}
        >
            <motion.div
                initial={{ scale: 0.7, opacity: 0, y: 40 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                className="card max-w-md w-full mx-4 text-center space-y-6"
                style={{ boxShadow: 'var(--glow), 0 25px 60px rgba(0,0,0,0.3)' }}
            >
                <div>
                    <div className="text-5xl mb-3">✏️</div>
                    <h2 className="text-2xl font-black gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        Choose a Word
                    </h2>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                        You are drawing! Pick a word to draw.
                    </p>
                </div>

                <div className="space-y-3">
                    {wordOptions.map((word, i) => (
                        <motion.button
                            key={word}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            whileHover={{ scale: 1.04, x: 4 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => choose(word)}
                            className="w-full py-4 px-6 rounded-2xl font-bold text-lg text-left transition-all"
                            style={{
                                background: 'var(--bg-secondary)',
                                border: '2px solid var(--border-color)',
                                color: 'var(--text-primary)',
                            }}
                            onMouseEnter={(e) => {
                                (e.target as HTMLElement).style.background = 'var(--accent-grad)';
                                (e.target as HTMLElement).style.color = 'white';
                                (e.target as HTMLElement).style.borderColor = 'transparent';
                            }}
                            onMouseLeave={(e) => {
                                (e.target as HTMLElement).style.background = 'var(--bg-secondary)';
                                (e.target as HTMLElement).style.color = 'var(--text-primary)';
                                (e.target as HTMLElement).style.borderColor = 'var(--border-color)';
                            }}
                        >
                            {word}
                        </motion.button>
                    ))}
                </div>

                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    ⏱ Auto-picks if you don't choose in 15s
                </p>
            </motion.div>
        </motion.div>
    );
}
