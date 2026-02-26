'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

const COLORS = [
    '#000000', '#ffffff', '#ef4444', '#f59e0b', '#22c55e',
    '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
    '#f97316', '#6366f1', '#78716c', '#94a3b8', '#0f172a',
];

const BRUSH_SIZES = [3, 6, 12, 20];

interface ToolPaletteProps {
    color: string;
    brushSize: number;
    isEraser: boolean;
    onColorChange: (c: string) => void;
    onBrushSizeChange: (s: number) => void;
    onEraserToggle: () => void;
}

export function ToolPalette({
    color, brushSize, isEraser,
    onColorChange, onBrushSizeChange, onEraserToggle,
}: ToolPaletteProps) {
    return (
        <div
            className="card flex flex-wrap items-center gap-4 py-3 px-4"
            style={{ gap: '12px' }}
        >
            {/* Color Swatches */}
            <div className="flex flex-wrap gap-1.5">
                {COLORS.map((c) => (
                    <motion.button
                        key={c}
                        whileHover={{ scale: 1.2 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => { onColorChange(c); if (isEraser) onEraserToggle(); }}
                        className="rounded-full transition-all"
                        style={{
                            width: 24, height: 24,
                            background: c,
                            border: color === c && !isEraser
                                ? '3px solid var(--accent-primary)'
                                : '2px solid var(--border-color)',
                            boxShadow: color === c && !isEraser ? '0 0 6px var(--accent-primary)' : undefined,
                        }}
                    />
                ))}
            </div>

            <div style={{ width: 1, height: 28, background: 'var(--border-color)' }} />

            {/* Brush Sizes */}
            <div className="flex items-center gap-2">
                {BRUSH_SIZES.map((s) => (
                    <motion.button
                        key={s}
                        whileHover={{ scale: 1.15 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onBrushSizeChange(s)}
                        className="rounded-full flex items-center justify-center transition-all"
                        style={{
                            width: 32, height: 32,
                            background: brushSize === s && !isEraser ? 'var(--accent-grad)' : 'var(--bg-secondary)',
                            border: `2px solid ${brushSize === s && !isEraser ? 'transparent' : 'var(--border-color)'}`,
                        }}
                    >
                        <div
                            className="rounded-full"
                            style={{
                                width: Math.max(4, s * 0.8),
                                height: Math.max(4, s * 0.8),
                                background: brushSize === s && !isEraser ? 'white' : 'var(--text-primary)',
                            }}
                        />
                    </motion.button>
                ))}
            </div>

            <div style={{ width: 1, height: 28, background: 'var(--border-color)' }} />

            {/* Eraser */}
            <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onEraserToggle}
                className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                style={{
                    background: isEraser ? 'var(--accent-grad)' : 'var(--bg-secondary)',
                    color: isEraser ? 'white' : 'var(--text-primary)',
                    border: `2px solid ${isEraser ? 'transparent' : 'var(--border-color)'}`,
                }}
            >
                🧹 Eraser
            </motion.button>
        </div>
    );
}
