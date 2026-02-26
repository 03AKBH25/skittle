'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSocket } from '@/hooks/useSocket';
import { useGameStore } from '@/stores/gameStore';
import { getSocket } from '@/socket/client';

import { LobbyView } from '@/components/lobby/LobbyView';
import { DrawingCanvas } from '@/components/canvas/DrawingCanvas';
import { ToolPalette } from '@/components/canvas/ToolPalette';
import { ChatPanel } from '@/components/chat/ChatPanel';
import { PlayersSidebar } from '@/components/game/PlayersSidebar';
import { GameHeader } from '@/components/game/GameHeader';
import { WordSelector } from '@/components/game/WordSelector';
import { RoundResults } from '@/components/game/RoundResults';
import { WinnerScreen } from '@/components/game/WinnerScreen';
import { ThemeSwitcher } from '@/components/theme/ThemeSwitcher';

export default function RoomPage({ params }: { params: { code: string } }) {
    const { code } = params;

    const [color, setColor] = useState('#000000');
    const [brushSize, setBrushSize] = useState(6);
    const [isEraser, setIsEraser] = useState(false);
    const [showRoundResults, setShowRoundResults] = useState(false);

    const { roomState, gameState, playerId } = useGameStore();

    // Initialize socket listeners (idempotent)
    useSocket();

    const phase = gameState?.phase ?? roomState?.game?.phase ?? 'LOBBY';
    const amDrawer = roomState?.players.find(p => p.id === playerId)?.isDrawing ?? false;

    // Show round results overlay when phase transitions to ROUND_END
    useEffect(() => {
        if (phase === 'ROUND_END') {
            setShowRoundResults(true);
            const t = setTimeout(() => setShowRoundResults(false), 5000);
            return () => clearTimeout(t);
        } else {
            setShowRoundResults(false);
        }
    }, [phase]);

    const handleStart = () => {
        getSocket().emit('game:start');
    };

    // Not in a room yet (e.g. direct URL access) — redirect guidance
    if (!roomState) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="card text-center space-y-4 max-w-sm mx-4">
                    <div className="text-5xl">🎨</div>
                    <h2 className="text-xl font-bold">Joining room {code}...</h2>
                    <p style={{ color: 'var(--text-muted)' }}>
                        If this persists, go back to the home page to join properly.
                    </p>
                    <a href="/" className="btn-primary block">← Back to Home</a>
                </div>
            </div>
        );
    }

    if (phase === 'GAME_END') {
        return <WinnerScreen />;
    }

    if (phase === 'LOBBY') {
        return (
            <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>
                {/* Top bar */}
                <header
                    className="flex-shrink-0 flex items-center justify-between px-6 py-3"
                    style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)' }}
                >
                    <span className="text-xl font-black gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>🎨 Skittle</span>
                    <ThemeSwitcher />
                </header>

                {/* Body: Lobby + Chat side by side */}
                <div className="flex-1 flex overflow-hidden">
                    {/* Lobby content (scrollable) */}
                    <div className="flex-1 overflow-y-auto">
                        <LobbyView onStart={handleStart} />
                    </div>

                    {/* Live Chat sidebar */}
                    <div
                        className="flex-shrink-0 w-72 border-l flex flex-col"
                        style={{
                            borderColor: 'var(--border-color)',
                            background: 'var(--chat-bg)',
                        }}
                    >
                        <ChatPanel />
                    </div>
                </div>
            </div>
        );
    }

    // WORD_SELECT or DRAWING or ROUND_END
    return (
        <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-primary)' }}>
            {/* Top bar */}
            <header
                className="flex-shrink-0 flex items-center justify-between px-4 py-2"
                style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border-color)' }}
            >
                <span className="text-lg font-black gradient-text" style={{ fontFamily: 'Poppins, sans-serif' }}>🎨 Skittle</span>
                <ThemeSwitcher />
            </header>

            {/* Game header bar */}
            <div className="flex-shrink-0 px-4 py-2 relative">
                <GameHeader />
            </div>

            {/* Main game area */}
            <div className="flex-1 flex gap-3 px-4 pb-4 min-h-0">
                {/* Left: Players */}
                <div
                    className="flex-shrink-0 w-48 rounded-2xl overflow-hidden"
                    style={{ border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)' }}
                >
                    <PlayersSidebar />
                </div>

                {/* Center: Canvas + Tools */}
                <div className="flex-1 flex flex-col gap-2 min-w-0">
                    <DrawingCanvas
                        isDrawer={amDrawer}
                        color={color}
                        brushSize={brushSize}
                        isEraser={isEraser}
                    />
                    {amDrawer && (
                        <ToolPalette
                            color={color}
                            brushSize={brushSize}
                            isEraser={isEraser}
                            onColorChange={setColor}
                            onBrushSizeChange={setBrushSize}
                            onEraserToggle={() => setIsEraser(e => !e)}
                        />
                    )}
                </div>

                {/* Right: Chat */}
                <div
                    className="flex-shrink-0 w-64 rounded-2xl overflow-hidden"
                    style={{ border: '1px solid var(--border-color)', boxShadow: 'var(--card-shadow)' }}
                >
                    <ChatPanel />
                </div>
            </div>

            {/* Overlays */}
            <AnimatePresence>
                <WordSelector key="word-selector" />
                {showRoundResults && gameState && (
                    <RoundResults
                        key="round-results"
                        results={gameState.roundResults}
                        word={null}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}
