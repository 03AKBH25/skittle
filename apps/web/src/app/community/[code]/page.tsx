'use client';

import { use, useEffect } from 'react';
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCommunity } from '@/hooks/useCommunity';
import { getSocket } from '@/socket/client';
import { ThemeSwitcher } from '@/components/theme/ThemeSwitcher';

export default function CommunityPage({ params }: { params: { code: string } }) {
    const { code } = params;
    const [message, setMessage] = useState('');
    const [tab, setTab] = useState<'chat' | 'members'>('chat');
    const bottomRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    const {
        communityState,
        memberId,
        communityMessages,
        communityError,
        sendMessage,
        leaveCommunity,
    } = useCommunity();

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [communityMessages]);

    const handleSend = () => {
        const t = message.trim();
        if (!t) return;
        sendMessage(t);
        setMessage('');
    };

    if (!communityState) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="card text-center space-y-4 max-w-sm mx-4">
                    <div className="text-5xl">{code ? '🔗' : '🌐'}</div>
                    <h2 className="text-xl font-bold">Joining community...</h2>
                    <p style={{ color: 'var(--text-muted)' }}>
                        {communityError ?? `If this persists, go back to the home page.`}
                    </p>
                    <a href="/" className="btn-primary block py-3 rounded-xl">← Back to Home</a>
                </div>
            </div>
        );
    }

    const myMember = communityState.members.find(m => m.id === memberId);
    const onlineCount = communityState.members.filter(m => m.isOnline).length;

    return (
        <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>
            {/* Header */}
            <header
                className="flex-shrink-0 flex items-center gap-3 px-5 py-3"
                style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)' }}
            >
                <button onClick={leaveCommunity} className="text-xl opacity-60 hover:opacity-100 transition-opacity">←</button>

                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                    style={{ background: 'var(--accent-grad)' }}>
                    {communityState.emoji}
                </div>

                <div className="flex-1 min-w-0">
                    <h1 className="font-black text-sm truncate gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        {communityState.name}
                    </h1>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        <span className="text-green-400">●</span> {onlineCount} online · {communityState.category}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="text-xs px-3 py-1.5 rounded-full font-mono" style={{ background: 'var(--bg-secondary)', color: 'var(--text-muted)' }}>
                        #{communityState.code}
                    </div>
                    <ThemeSwitcher />
                </div>
            </header>

            {/* Body */}
            <div className="flex-1 flex overflow-hidden">

                {/* Sidebar — Members */}
                <div
                    className="hidden md:flex flex-col flex-shrink-0 w-56 border-r"
                    style={{ borderColor: 'var(--border-color)', background: 'var(--scoreboard-bg)' }}
                >
                    {/* Community info */}
                    <div className="p-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
                        <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>About</p>
                        <p className="text-xs" style={{ color: 'var(--text-primary)' }}>
                            {communityState.description || 'No description provided.'}
                        </p>
                        <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                            Owner: <span style={{ color: 'var(--accent-primary)' }}>{communityState.ownerName}</span>
                        </p>
                    </div>

                    {/* Members list */}
                    <div className="flex-1 overflow-y-auto p-3 space-y-1 scrollbar-thin">
                        <p className="text-xs font-semibold uppercase tracking-wider px-1 mb-2" style={{ color: 'var(--text-muted)' }}>
                            Members — {communityState.memberCount}
                        </p>
                        <AnimatePresence>
                            {[...communityState.members]
                                .sort((a, b) => (b.isOwner ? 1 : 0) - (a.isOwner ? 1 : 0))
                                .map(m => (
                                    <motion.div
                                        key={m.id}
                                        initial={{ opacity: 0, x: -8 }}
                                        animate={{ opacity: m.isOnline ? 1 : 0.45, x: 0 }}
                                        className="flex items-center gap-2 p-2 rounded-xl"
                                        style={{ background: m.id === memberId ? 'var(--bg-overlay)' : 'transparent' }}
                                    >
                                        <div className="relative">
                                            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                                                style={{ background: `hsl(${m.name.charCodeAt(0) * 20 % 360},60%,50%)` }}>
                                                {m.name.slice(0, 2).toUpperCase()}
                                            </div>
                                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2"
                                                style={{ background: m.isOnline ? '#22c55e' : '#6b7280', borderColor: 'var(--bg-card)' }} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-semibold truncate">
                                                {m.name} {m.id === memberId && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(you)</span>}
                                            </p>
                                            {m.isOwner && <p className="text-xs" style={{ color: 'var(--accent-primary)' }}>👑 Owner</p>}
                                        </div>
                                    </motion.div>
                                ))}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Main — Chat */}
                <div className="flex-1 flex flex-col min-w-0">
                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin min-h-0">
                        {communityMessages.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full gap-3 opacity-40">
                                <span className="text-6xl">{communityState.emoji}</span>
                                <p className="font-semibold">Welcome to <strong>{communityState.name}</strong>!</p>
                                <p className="text-sm text-center" style={{ color: 'var(--text-muted)' }}>
                                    This is the beginning of this community. Say hello! 👋
                                </p>
                            </div>
                        ) : (
                            communityMessages.map(msg => {
                                const isMe = msg.senderId === memberId;
                                const isSystem = msg.type === 'system';

                                if (isSystem) return (
                                    <motion.div
                                        key={msg.id}
                                        initial={{ opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        className="text-center"
                                    >
                                        <span className="text-xs px-3 py-1.5 rounded-full inline-block"
                                            style={{ background: 'var(--bg-overlay)', color: 'var(--text-muted)' }}>
                                            {msg.content}
                                        </span>
                                    </motion.div>
                                );

                                return (
                                    <motion.div
                                        key={msg.id}
                                        initial={{ opacity: 0, x: isMe ? 12 : -12 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} gap-1`}
                                    >
                                        {!isMe && (
                                            <span className="text-xs font-bold ml-1" style={{ color: 'var(--accent-primary)' }}>
                                                {msg.senderName}
                                            </span>
                                        )}
                                        <div
                                            className="max-w-[70%] px-4 py-2.5 rounded-2xl text-sm break-words"
                                            style={{
                                                background: isMe ? 'var(--accent-grad)' : 'var(--bg-secondary)',
                                                color: isMe ? 'white' : 'var(--text-primary)',
                                                borderBottomRightRadius: isMe ? 4 : undefined,
                                                borderBottomLeftRadius: !isMe ? 4 : undefined,
                                            }}
                                        >
                                            {msg.content}
                                        </div>
                                        <span className="text-xs px-1" style={{ color: 'var(--text-muted)' }}>
                                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </motion.div>
                                );
                            })
                        )}
                        <div ref={bottomRef} />
                    </div>

                    {/* Input */}
                    <div className="flex-shrink-0 p-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="flex gap-3 items-end">
                            <input
                                className="input flex-1 py-3 text-sm rounded-2xl"
                                placeholder={`Message #${communityState.name}...`}
                                value={message}
                                onChange={e => setMessage(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSend()}
                                autoComplete="off"
                                maxLength={200}
                            />
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                disabled={!message.trim()}
                                onClick={handleSend}
                                className="btn-primary px-5 py-3 rounded-2xl disabled:opacity-40"
                            >
                                ↑
                            </motion.button>
                        </div>
                        <p className="text-xs mt-1.5 text-right" style={{ color: 'var(--text-muted)' }}>
                            {message.length}/200 · Press Enter to send
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
