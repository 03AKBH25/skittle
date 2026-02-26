'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const EMOJIS = ['🎮', '🎨', '🎭', '🏆', '🌍', '🦄', '🔥', '⚡', '🎵', '🍕', '🌈', '🚀', '🎯', '🌸', '💎', '🐉', '🌙', '🎪', '🏄', '🎲'];
const CATEGORIES = ['Gaming', 'Art', 'Creative', 'Friends', 'Competition', 'Fun'];

interface Props {
    playerName: string;
    onClose: () => void;
    onCreate: (data: {
        playerName: string;
        name: string;
        description: string;
        emoji: string;
        category: string;
        isPublic: boolean;
        maxMembers: number;
    }) => void;
}

export function CreateCommunityModal({ playerName, onClose, onCreate }: Props) {
    const [step, setStep] = useState(1);
    const [selectedCategory, setSelectedCategory] = useState('Gaming');
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [emoji, setEmoji] = useState('🎮');
    const [isPublic, setIsPublic] = useState(true);
    const [maxMembers, setMaxMembers] = useState(100);

    const canProceed = step === 1
        ? selectedCategory !== ''
        : name.trim().length >= 2;

    const handleCreate = () => {
        onCreate({ playerName, name: name.trim(), description: description.trim(), emoji, category: selectedCategory, isPublic, maxMembers });
        onClose();
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)' }}
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <motion.div
                initial={{ scale: 0.8, y: 40 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.8, y: 40 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                className="card w-full max-w-md overflow-hidden"
                style={{ boxShadow: 'var(--glow), 0 35px 80px rgba(0,0,0,0.4)' }}
            >
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-xl font-black gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>
                            Create a Community
                        </h2>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Step {step} of 2</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-lg hover:opacity-70 transition-opacity"
                        style={{ background: 'var(--bg-secondary)' }}
                    >
                        ✕
                    </button>
                </div>

                {/* Progress */}
                <div className="flex gap-1.5 mb-6">
                    {[1, 2].map(s => (
                        <div
                            key={s}
                            className="h-1 rounded-full flex-1 transition-all duration-300"
                            style={{ background: s <= step ? 'var(--accent-grad)' : 'var(--bg-secondary)' }}
                        />
                    ))}
                </div>

                <AnimatePresence mode="wait">
                    {/* Step 1: Category */}
                    {step === 1 && (
                        <motion.div
                            key="step1"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-4"
                        >
                            <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                                What kind of community is it?
                            </p>
                            <div className="grid grid-cols-2 gap-2.5">
                                {CATEGORIES.map(cat => (
                                    <motion.button
                                        key={cat}
                                        whileHover={{ scale: 1.03 }}
                                        whileTap={{ scale: 0.97 }}
                                        onClick={() => setSelectedCategory(cat)}
                                        className="py-3 px-4 rounded-xl text-sm font-semibold text-left transition-all"
                                        style={{
                                            background: selectedCategory === cat ? 'var(--accent-grad)' : 'var(--bg-secondary)',
                                            color: selectedCategory === cat ? 'white' : 'var(--text-primary)',
                                            border: `2px solid ${selectedCategory === cat ? 'transparent' : 'var(--border-color)'}`,
                                        }}
                                    >
                                        {cat === 'Gaming' ? '🎮' : cat === 'Art' ? '🎨' : cat === 'Creative' ? '✨' : cat === 'Friends' ? '👥' : cat === 'Competition' ? '🏆' : '🎉'} {cat}
                                    </motion.button>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* Step 2: Details */}
                    {step === 2 && (
                        <motion.div
                            key="step2"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-4"
                        >
                            {/* Emoji picker */}
                            <div>
                                <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>COMMUNITY ICON</p>
                                <div className="flex flex-wrap gap-2">
                                    {EMOJIS.map(e => (
                                        <button
                                            key={e}
                                            onClick={() => setEmoji(e)}
                                            className="w-9 h-9 text-xl rounded-xl flex items-center justify-center transition-all"
                                            style={{
                                                background: emoji === e ? 'var(--accent-grad)' : 'var(--bg-secondary)',
                                                border: `2px solid ${emoji === e ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                                                transform: emoji === e ? 'scale(1.15)' : 'scale(1)',
                                            }}
                                        >
                                            {e}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Name */}
                            <div>
                                <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>COMMUNITY NAME *</p>
                                <input
                                    className="input w-full"
                                    placeholder={`My ${selectedCategory} Community`}
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    maxLength={40}
                                    autoFocus
                                />
                                <p className="text-xs mt-1 text-right" style={{ color: 'var(--text-muted)' }}>{name.length}/40</p>
                            </div>

                            {/* Description */}
                            <div>
                                <p className="text-xs font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>DESCRIPTION (optional)</p>
                                <textarea
                                    className="input w-full resize-none"
                                    rows={2}
                                    placeholder="What happens in this community?"
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                    maxLength={200}
                                />
                            </div>

                            {/* Visibility */}
                            <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                                <div>
                                    <p className="font-semibold text-sm">Public Community</p>
                                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Anyone can find and join</p>
                                </div>
                                <button
                                    onClick={() => setIsPublic(p => !p)}
                                    className="relative w-12 h-6 rounded-full transition-colors"
                                    style={{ background: isPublic ? 'var(--accent-primary)' : 'var(--bg-overlay)' }}
                                >
                                    <motion.div
                                        animate={{ x: isPublic ? 24 : 2 }}
                                        className="absolute top-1 w-4 h-4 rounded-full bg-white shadow"
                                    />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Footer */}
                <div className="flex gap-3 mt-6">
                    {step > 1 && (
                        <button
                            onClick={() => setStep(s => s - 1)}
                            className="flex-1 py-3 rounded-xl font-semibold transition-all"
                            style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                        >
                            ← Back
                        </button>
                    )}
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        disabled={!canProceed}
                        onClick={() => step < 2 ? setStep(s => s + 1) : handleCreate()}
                        className="flex-1 btn-primary py-3 rounded-xl disabled:opacity-40"
                    >
                        {step < 2 ? 'Continue →' : '🚀 Create Community'}
                    </motion.button>
                </div>
            </motion.div>
        </motion.div>
    );
}
