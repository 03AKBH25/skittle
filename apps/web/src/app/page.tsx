'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '@/hooks/useSocket';
import { useCommunity } from '@/hooks/useCommunity';
import { useGameStore } from '@/stores/gameStore';
import { ThemeSwitcher } from '@/components/theme/ThemeSwitcher';
import { CreateCommunityModal } from '@/components/community/CreateCommunityModal';
import { CommunityBrowser } from '@/components/community/CommunityBrowser';

type Tab = 'home' | 'create' | 'join' | 'communities';

export default function HomePage() {
    const [playerName, setPlayerName] = useState('');
    const [roomCode, setRoomCode] = useState('');
    const [tab, setTab] = useState<Tab>('home');
    const [rounds, setRounds] = useState(3);
    const [roundTime, setRoundTime] = useState(80);
    const [showCreateCommunity, setShowCreateCommunity] = useState(false);

    const { createRoom, joinRoom } = useSocket();
    const { connectionError, isConnecting, setConnectionError } = useGameStore();
    const { createCommunity, joinCommunity, communityError } = useCommunity();

    const handleCreate = () => {
        if (!playerName.trim()) return;
        createRoom(playerName.trim(), { rounds, roundDuration: roundTime });
    };

    const handleJoin = () => {
        if (!playerName.trim() || !roomCode.trim()) return;
        joinRoom(roomCode.trim(), playerName.trim());
    };

    const handleCommunityCreate = (data: Parameters<typeof createCommunity>[0]) => {
        createCommunity(data);
    };

    const handleCommunityJoin = (code: string) => {
        const name = playerName.trim() || 'Anonymous';
        joinCommunity(name, code);
    };

    useEffect(() => { setConnectionError(null); }, [tab]);

    const nameValid = playerName.trim().length >= 2;

    const NAV_TABS = [
        { id: 'home' as const, label: '🏠 Home' },
        { id: 'communities' as const, label: '🌐 Communities' },
    ];

    return (
        <main className="min-h-screen flex flex-col items-center justify-center p-4 overflow-hidden relative">
            {/* Animated background blobs */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
                <motion.div
                    animate={{ scale: [1, 1.1, 1], rotate: [0, 15, 0] }}
                    transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full opacity-20"
                    style={{ background: 'var(--accent-grad)' }}
                />
                <motion.div
                    animate={{ scale: [1, 1.15, 1], rotate: [0, -15, 0] }}
                    transition={{ duration: 25, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
                    className="absolute -bottom-40 -right-40 w-[600px] h-[600px] rounded-full opacity-15"
                    style={{ background: 'var(--accent-grad)' }}
                />
            </div>

            {/* Header */}
            <motion.header
                initial={{ y: -40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="fixed top-0 left-0 right-0 flex items-center gap-4 px-6 py-3 z-50"
                style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', backdropFilter: 'blur(12px)' }}
            >
                <span className="text-xl font-black gradient-text mr-2" style={{ fontFamily: 'Poppins, sans-serif' }}>🎨 Skittle</span>

                {/* Nav pills */}
                <div className="flex gap-1">
                    {NAV_TABS.map(t => (
                        <button
                            key={t.id}
                            onClick={() => setTab(t.id)}
                            className="px-4 py-1.5 rounded-full text-sm font-semibold transition-all"
                            style={{
                                background: tab === t.id || (tab !== 'communities' && t.id === 'home' && (tab === 'home' || tab === 'create' || tab === 'join'))
                                    ? 'var(--accent-grad)'
                                    : 'transparent',
                                color: (tab === t.id || (tab !== 'communities' && t.id === 'home'))
                                    ? 'white'
                                    : 'var(--text-muted)',
                            }}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="ml-auto">
                    <ThemeSwitcher />
                </div>
            </motion.header>

            {/* Main content */}
            <div className={`w-full mt-16 ${tab === 'communities' ? 'max-w-2xl' : 'max-w-md'}`}>
                <AnimatePresence mode="wait">

                    {/* ── Home tab ──────────────────────────────────────────── */}
                    {tab === 'home' && (
                        <motion.div
                            key="home"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="text-center space-y-8"
                        >
                            <div className="space-y-3">
                                <motion.div
                                    animate={{ y: [-5, 5, -5] }}
                                    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                                    className="text-7xl"
                                >
                                    🎨
                                </motion.div>
                                <h1 className="text-5xl font-black gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>Skittle</h1>
                                <p className="text-lg" style={{ color: 'var(--text-muted)' }}>
                                    Draw. Guess. Win! Play with friends in real-time.
                                </p>
                            </div>

                            <div className="flex gap-2 flex-wrap justify-center">
                                {['🎮 Multiplayer', '⚡ Real-time', '🏆 Leaderboard', '🌐 Communities', '🎨 3 Themes'].map((f) => (
                                    <span key={f} className="badge">{f}</span>
                                ))}
                            </div>

                            <div className="space-y-3">
                                <motion.button
                                    onClick={() => setTab('create')}
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.97 }}
                                    className="btn-primary w-full text-base py-4 rounded-2xl"
                                >
                                    🚀 Create a Room
                                </motion.button>
                                <motion.button
                                    onClick={() => setTab('join')}
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.97 }}
                                    className="btn-secondary w-full text-base py-4 rounded-2xl"
                                >
                                    🔑 Join with Code
                                </motion.button>
                                <motion.button
                                    onClick={() => setTab('communities')}
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.97 }}
                                    className="w-full text-base py-4 rounded-2xl font-semibold transition-all"
                                    style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '2px solid var(--border-color)' }}
                                >
                                    🌐 Browse Communities
                                </motion.button>
                            </div>
                        </motion.div>
                    )}

                    {/* ── Create / Join room forms ───────────────────────────── */}
                    {(tab === 'create' || tab === 'join') && (
                        <motion.div
                            key={tab}
                            initial={{ opacity: 0, x: 30 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -30 }}
                            className="card space-y-5"
                            style={{ boxShadow: 'var(--card-shadow)' }}
                        >
                            <div className="flex items-center gap-3">
                                <button onClick={() => setTab('home')} className="btn-secondary px-3 py-2 text-xs rounded-lg">← Back</button>
                                <h2 className="text-xl font-bold" style={{ fontFamily: 'Poppins, sans-serif' }}>
                                    {tab === 'create' ? '🚀 Create Room' : '🔑 Join Room'}
                                </h2>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Your Name</label>
                                <input
                                    className="input"
                                    placeholder="Enter your name..."
                                    value={playerName}
                                    onChange={(e) => setPlayerName(e.target.value)}
                                    maxLength={20}
                                    autoFocus
                                    onKeyDown={(e) => e.key === 'Enter' && (tab === 'create' ? handleCreate() : handleJoin())}
                                />
                                {playerName && !nameValid && (
                                    <p className="text-xs mt-1" style={{ color: 'var(--timer-low)' }}>Name must be at least 2 characters</p>
                                )}
                            </div>

                            {tab === 'join' && (
                                <div>
                                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Room Code</label>
                                    <input
                                        className="input uppercase tracking-widest text-center font-mono text-lg"
                                        placeholder="XXXXXX"
                                        value={roomCode}
                                        onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 6))}
                                        maxLength={6}
                                        onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                                    />
                                </div>
                            )}

                            {tab === 'create' && (
                                <div className="space-y-4 p-4 rounded-xl" style={{ background: 'var(--bg-secondary)' }}>
                                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Room Settings</p>
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium">Rounds</label>
                                        <div className="flex items-center gap-2">
                                            {[2, 3, 5, 7].map((n) => (
                                                <button key={n} onClick={() => setRounds(n)}
                                                    className={`w-9 h-9 rounded-lg text-sm font-bold transition-all ${rounds === n ? 'btn-primary text-white px-0 py-0' : 'btn-secondary px-0 py-0'}`}>
                                                    {n}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <label className="text-sm font-medium">Time per Round</label>
                                        <div className="flex items-center gap-2">
                                            {[60, 80, 100, 120].map((t) => (
                                                <button key={t} onClick={() => setRoundTime(t)}
                                                    className={`w-12 h-9 rounded-lg text-xs font-bold transition-all ${roundTime === t ? 'btn-primary text-white px-0 py-0' : 'btn-secondary px-0 py-0'}`}>
                                                    {t}s
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {connectionError && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="p-3 rounded-xl text-sm"
                                    style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--timer-low)', border: '1px solid rgba(239,68,68,0.3)' }}
                                >
                                    ⚠️ {connectionError}
                                </motion.div>
                            )}

                            <motion.button
                                onClick={tab === 'create' ? handleCreate : handleJoin}
                                whileHover={{ scale: nameValid ? 1.02 : 1 }}
                                whileTap={{ scale: nameValid ? 0.98 : 1 }}
                                disabled={!nameValid || (tab === 'join' && roomCode.length < 6) || isConnecting}
                                className="btn-primary w-full py-4 rounded-2xl text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isConnecting ? '⏳ Connecting...' : tab === 'create' ? '🚀 Create Room' : '🔑 Join Room'}
                            </motion.button>
                        </motion.div>
                    )}

                    {/* ── Communities tab ───────────────────────────────────── */}
                    {tab === 'communities' && (
                        <motion.div
                            key="communities"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="space-y-5"
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-2xl font-black gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>🌐 Communities</h2>
                                    <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                        Join a group of players who share your vibe
                                    </p>
                                </div>
                                <motion.button
                                    whileHover={{ scale: 1.04 }}
                                    whileTap={{ scale: 0.96 }}
                                    onClick={() => setShowCreateCommunity(true)}
                                    className="btn-primary px-5 py-2.5 rounded-xl text-sm flex-shrink-0"
                                >
                                    + Create
                                </motion.button>
                            </div>

                            {/* Name input (shared for joining) */}
                            {!playerName && (
                                <div className="card flex items-center gap-3 py-3">
                                    <span className="text-xl">👤</span>
                                    <input
                                        className="input flex-1 py-2 text-sm"
                                        placeholder="Enter your name to join communities..."
                                        value={playerName}
                                        onChange={e => setPlayerName(e.target.value)}
                                        maxLength={20}
                                    />
                                </div>
                            )}

                            {communityError && (
                                <motion.div
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                    className="p-3 rounded-xl text-sm"
                                    style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--timer-low)', border: '1px solid rgba(239,68,68,0.3)' }}
                                >
                                    ⚠️ {communityError}
                                </motion.div>
                            )}

                            {/* Browser */}
                            <div className="card">
                                <CommunityBrowser
                                    playerName={playerName || 'Anonymous'}
                                    onJoin={handleCommunityJoin}
                                    onOpenCreate={() => setShowCreateCommunity(true)}
                                />
                            </div>
                        </motion.div>
                    )}

                </AnimatePresence>
            </div>

            {/* Footer */}
            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="fixed bottom-4 text-xs"
                style={{ color: 'var(--text-muted)' }}
            >
                Made with ❤️ — Skittle v1.0
            </motion.p>

            {/* Create Community Modal */}
            <AnimatePresence>
                {showCreateCommunity && (
                    <CreateCommunityModal
                        playerName={playerName || 'Anonymous'}
                        onClose={() => setShowCreateCommunity(false)}
                        onCreate={handleCommunityCreate}
                    />
                )}
            </AnimatePresence>
        </main>
    );
}
