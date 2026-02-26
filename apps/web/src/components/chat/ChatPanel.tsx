'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import { getSocket } from '@/socket/client';
import type { ChatMessage } from '@skittle/shared';

function MessageBubble({ msg, myId }: { msg: ChatMessage; myId: string | null }) {
    const isMe = msg.senderId === myId;
    const isSystem = msg.type === 'system';
    const isCorrect = msg.type === 'correct';
    const isClose = msg.type === 'close';

    if (isSystem || isCorrect) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-1"
            >
                <span
                    className="text-xs px-3 py-1.5 rounded-full font-medium"
                    style={{
                        background: isCorrect ? 'rgba(34,197,94,0.15)' : 'var(--bg-overlay)',
                        color: isCorrect ? 'var(--timer-high)' : 'var(--text-muted)',
                        border: isCorrect ? '1px solid rgba(34,197,94,0.3)' : '1px solid var(--border-color)',
                    }}
                >
                    {msg.content}
                </span>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, x: isMe ? 10 : -10 }}
            animate={{ opacity: 1, x: 0 }}
            className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} gap-0.5`}
        >
            {!isMe && (
                <span className="text-xs font-semibold ml-1" style={{ color: 'var(--accent-primary)' }}>
                    {msg.senderName}
                </span>
            )}
            <div
                className="max-w-[85%] px-3 py-2 rounded-2xl text-sm break-words"
                style={{
                    background: isMe ? 'var(--accent-grad)' : 'var(--bg-secondary)',
                    color: isMe ? 'white' : isClose ? 'var(--timer-mid)' : 'var(--text-primary)',
                    borderBottomRightRadius: isMe ? 4 : undefined,
                    borderBottomLeftRadius: !isMe ? 4 : undefined,
                }}
            >
                {msg.content}
            </div>
        </motion.div>
    );
}

export function ChatPanel() {
    const { messages, playerId, gameState, roomState } = useGameStore();
    const [input, setInput] = useState('');
    const bottomRef = useRef<HTMLDivElement>(null);

    // Derive phase safely from either gameState or roomState
    const phase = gameState?.phase ?? roomState?.game?.phase ?? 'LOBBY';
    const isDrawingPhase = phase === 'DRAWING';

    const myPlayer = useGameStore(s => s.roomState?.players.find(p => p.id === s.playerId));
    const amDrawer = myPlayer?.isDrawing ?? false;
    const hasGuessed = myPlayer?.hasGuessed ?? false;

    // During DRAWING: drawer can't chat, guessed players can't reveal the word.
    // Every other phase (LOBBY, WORD_SELECT, ROUND_END, GAME_END): chat freely.
    const canChat = isDrawingPhase ? (!amDrawer && !hasGuessed) : true;

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = () => {
        const trimmed = input.trim();
        if (!trimmed || !canChat) return;
        getSocket().emit('chat:send', { message: trimmed });
        setInput('');
    };

    const placeholder =
        phase === 'LOBBY' ? '💬 Say something...' :
            phase === 'WORD_SELECT' ? '⏳ Waiting for drawer...' :
                phase === 'ROUND_END' ? '🎉 Chat freely...' :
                    amDrawer ? "✏️ You're drawing! No cheating 🎨" :
                        hasGuessed ? '🎉 You guessed it! Sit tight...' :
                            '🔍 Type your guess...';

    // Dynamic badge shown next to "Chat" header
    const badge =
        isDrawingPhase && !amDrawer && !hasGuessed
            ? { text: 'Guess!', bg: 'var(--bg-overlay)', color: 'var(--accent-primary)', border: 'var(--border-focus)' }
            : phase === 'LOBBY'
                ? { text: '🟢 Live', bg: 'rgba(34,197,94,0.12)', color: 'var(--timer-high)', border: 'rgba(34,197,94,0.3)' }
                : hasGuessed
                    ? { text: '✓ Got it', bg: 'rgba(34,197,94,0.12)', color: 'var(--timer-high)', border: 'rgba(34,197,94,0.3)' }
                    : null;

    return (
        <div className="flex flex-col h-full" style={{ background: 'var(--chat-bg)' }}>
            {/* Header */}
            <div
                className="px-4 py-3 flex items-center gap-2 border-b flex-shrink-0"
                style={{ borderColor: 'var(--border-color)' }}
            >
                <span className="text-lg">💬</span>
                <h3 className="font-bold text-sm">Chat</h3>
                {badge && (
                    <span
                        className="ml-auto text-xs px-2.5 py-1 rounded-full font-semibold"
                        style={{
                            background: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                        }}
                    >
                        {badge.text}
                    </span>
                )}
            </div>

            {/* Messages list */}
            <div className="flex-1 overflow-y-auto p-3 scrollbar-thin min-h-0">
                {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full gap-2 opacity-35">
                        <span className="text-4xl">💬</span>
                        <p className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                            {phase === 'LOBBY' ? 'Say hi to your\nteammates!' : 'No messages yet'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <AnimatePresence initial={false}>
                            {messages.map((msg) => (
                                <MessageBubble key={msg.id} msg={msg} myId={playerId} />
                            ))}
                        </AnimatePresence>
                        <div ref={bottomRef} />
                    </div>
                )}
            </div>

            {/* Input */}
            <div
                className="p-3 border-t flex-shrink-0"
                style={{ borderColor: 'var(--border-color)' }}
            >
                <div className="flex gap-2">
                    <input
                        className="input flex-1 py-2.5 text-sm rounded-xl"
                        placeholder={placeholder}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                        disabled={!canChat}
                        autoComplete="off"
                    />
                    <motion.button
                        whileHover={{ scale: canChat ? 1.05 : 1 }}
                        whileTap={{ scale: canChat ? 0.95 : 1 }}
                        onClick={sendMessage}
                        disabled={!canChat || !input.trim()}
                        className="btn-primary px-4 rounded-xl disabled:opacity-40 flex-shrink-0"
                    >
                        ↑
                    </motion.button>
                </div>
            </div>
        </div>
    );
}
