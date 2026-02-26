'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Community } from '@skittle/shared';

interface Props {
    playerName: string;
    onJoin: (code: string) => void;
    onOpenCreate: () => void;
}

export function CommunityBrowser({ playerName, onJoin, onOpenCreate }: Props) {
    const [communities, setCommunities] = useState<Community[]>([]);
    const [joinCode, setJoinCode] = useState('');
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('All');
    const [loading, setLoading] = useState(true);

    const categories = ['All', 'Gaming', 'Art', 'Creative', 'Friends', 'Competition', 'Fun'];

    useEffect(() => {
        fetch(`${process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:4000'}/api/communities`)
            .then(r => r.json())
            .then(data => { setCommunities(Array.isArray(data) ? data : []); setLoading(false); })
            .catch(() => setLoading(false));
    }, []);

    const filtered = communities.filter(c => {
        const matchesSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase());
        const matchesCat = filter === 'All' || c.category === filter;
        return matchesSearch && matchesCat;
    });

    return (
        <div className="space-y-5">
            {/* Header actions */}
            <div className="flex gap-3">
                <input
                    className="input flex-1 py-2.5 text-sm"
                    placeholder="🔍 Search communities..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
                <div className="flex gap-2">
                    <input
                        className="input text-sm py-2.5 w-32 uppercase tracking-wider"
                        placeholder="Code…"
                        value={joinCode}
                        onChange={e => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                        onKeyDown={e => e.key === 'Enter' && joinCode.length === 6 && onJoin(joinCode)}
                    />
                    <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => joinCode.length === 6 && onJoin(joinCode)}
                        disabled={joinCode.length !== 6}
                        className="btn-primary px-4 rounded-xl text-sm disabled:opacity-40"
                    >
                        Join
                    </motion.button>
                </div>
            </div>

            {/* Category filter chips */}
            <div className="flex gap-2 flex-wrap">
                {categories.map(cat => (
                    <button
                        key={cat}
                        onClick={() => setFilter(cat)}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold transition-all"
                        style={{
                            background: filter === cat ? 'var(--accent-grad)' : 'var(--bg-secondary)',
                            color: filter === cat ? 'white' : 'var(--text-muted)',
                            border: `1px solid ${filter === cat ? 'transparent' : 'var(--border-color)'}`,
                        }}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Community cards */}
            {loading ? (
                <div className="grid grid-cols-1 gap-3">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-24 rounded-2xl animate-pulse" style={{ background: 'var(--bg-secondary)' }} />
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-12">
                    <div className="text-5xl mb-3">🌐</div>
                    <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {communities.length === 0 ? 'No communities yet!' : 'No communities match'}
                    </p>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                        {communities.length === 0 ? 'Be the first to create one!' : 'Try a different search or filter'}
                    </p>
                    {communities.length === 0 && (
                        <motion.button
                            whileHover={{ scale: 1.04 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={onOpenCreate}
                            className="btn-primary mt-4 px-6 py-2.5 rounded-xl"
                        >
                            + Create First Community
                        </motion.button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-3 max-h-80 overflow-y-auto scrollbar-thin pr-1">
                    <AnimatePresence>
                        {filtered.map((community, i) => (
                            <CommunityCard
                                key={community.id}
                                community={community}
                                index={i}
                                onJoin={() => onJoin(community.code)}
                            />
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </div>
    );
}

function CommunityCard({ community, index, onJoin }: { community: Community; index: number; onJoin: () => void }) {
    const [hovered, setHovered] = useState(false);

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
            onHoverStart={() => setHovered(true)}
            onHoverEnd={() => setHovered(false)}
            className="flex items-center gap-4 p-4 rounded-2xl transition-all cursor-pointer"
            style={{
                background: hovered ? 'var(--bg-overlay)' : 'var(--bg-secondary)',
                border: `2px solid ${hovered ? 'var(--accent-primary)' : 'var(--border-color)'}`,
            }}
            onClick={onJoin}
        >
            {/* Icon */}
            <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl flex-shrink-0"
                style={{ background: 'var(--accent-grad)' }}
            >
                {community.emoji}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <p className="font-bold text-sm truncate">{community.name}</p>
                    <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                        style={{ background: 'var(--bg-overlay)', color: 'var(--text-muted)' }}>
                        {community.category}
                    </span>
                </div>
                <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {community.description || 'No description provided'}
                </p>
                <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs flex items-center gap-1" style={{ color: 'var(--timer-high)' }}>
                        <span className="w-1.5 h-1.5 rounded-full bg-current inline-block" />
                        {community.memberCount} online
                    </span>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        by {community.ownerName}
                    </span>
                </div>
            </div>

            {/* Join button */}
            <motion.button
                animate={{ opacity: hovered ? 1 : 0, x: hovered ? 0 : 8 }}
                transition={{ duration: 0.15 }}
                className="btn-primary px-4 py-2 rounded-xl text-sm flex-shrink-0"
                onClick={e => { e.stopPropagation(); onJoin(); }}
            >
                Join →
            </motion.button>
        </motion.div>
    );
}
