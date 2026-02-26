'use client';

import { useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { getSocket } from '@/socket/client';
import { useGameStore } from '@/stores/gameStore';
import type { StrokeData } from '@skittle/shared';

// We use vanilla Canvas2D API for maximum performance and compatibility
// Fabric.js is heavy; direct canvas API gives us 60fps smoothly

interface DrawingCanvasProps {
    isDrawer: boolean;
    color: string;
    brushSize: number;
    isEraser: boolean;
    onClear?: () => void;
}

export function DrawingCanvas({ isDrawer, color, brushSize, isEraser, onClear }: DrawingCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const isDrawingRef = useRef(false);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);
    const historyRef = useRef<ImageData[]>([]);
    const socket = getSocket();

    const getCtx = () => canvasRef.current?.getContext('2d') ?? null;

    const getPos = (e: PointerEvent | MouseEvent, canvas: HTMLCanvasElement) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: ((e as PointerEvent).clientX - rect.left) * scaleX,
            y: ((e as PointerEvent).clientY - rect.top) * scaleY,
        };
    };

    const drawStroke = useCallback((x: number, y: number, brushColor: string, size: number, eraser: boolean, startNew = false) => {
        const ctx = getCtx();
        if (!ctx) return;
        ctx.lineWidth = eraser ? size * 3 : size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = eraser ? '#FFFFFF' : brushColor;
        ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';

        if (startNew || !lastPosRef.current) {
            ctx.beginPath();
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
            ctx.stroke();
        }
        lastPosRef.current = { x, y };
    }, []);

    const clearCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        const ctx = getCtx();
        if (!canvas || !ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        historyRef.current = [];
    }, []);

    const saveHistory = useCallback(() => {
        const canvas = canvasRef.current;
        const ctx = getCtx();
        if (!canvas || !ctx) return;
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        historyRef.current = [...historyRef.current.slice(-19), img]; // keep last 20
    }, []);

    const undo = useCallback(() => {
        if (historyRef.current.length === 0) return;
        const ctx = getCtx();
        if (!ctx) return;
        const prev = historyRef.current.pop()!;
        ctx.putImageData(prev, 0, 0);
        getSocket().emit('game:undo');
    }, []);

    // Handle incoming strokes from other players
    useEffect(() => {
        const sock = getSocket();
        const handleIncoming = (data: StrokeData) => {
            if (data.type === 'clear') { clearCanvas(); return; }
            if (!data.points?.length) return;
            const ctx = getCtx();
            if (!ctx) return;
            const [first, ...rest] = data.points;
            ctx.lineWidth = data.isEraser ? (data.brushSize ?? 10) * 3 : (data.brushSize ?? 5);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = data.isEraser ? '#FFFFFF' : (data.color ?? '#000000');
            ctx.globalCompositeOperation = data.isEraser ? 'destination-out' : 'source-over';
            ctx.beginPath();
            ctx.moveTo(first.x, first.y);
            rest.forEach(p => { ctx.lineTo(p.x, p.y); ctx.stroke(); });
        };
        const handleClear = () => clearCanvas();

        sock.on('game:draw-stroke', handleIncoming);
        sock.on('game:canvas-clear', handleClear);
        return () => {
            sock.off('game:draw-stroke', handleIncoming);
            sock.off('game:canvas-clear', handleClear);
        };
    }, [clearCanvas]);

    // Pointer event handlers for the drawer
    useEffect(() => {
        if (!isDrawer) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        let strokePoints: { x: number; y: number }[] = [];

        const onPointerDown = (e: PointerEvent) => {
            canvas.setPointerCapture(e.pointerId);
            isDrawingRef.current = true;
            saveHistory();
            const pos = getPos(e, canvas);
            strokePoints = [pos];
            drawStroke(pos.x, pos.y, color, brushSize, isEraser, true);
            socket.emit('game:draw-stroke', {
                type: 'begin', points: [pos], color, brushSize, isEraser,
            });
        };

        const onPointerMove = (e: PointerEvent) => {
            if (!isDrawingRef.current) return;
            const pos = getPos(e, canvas);
            strokePoints.push(pos);
            drawStroke(pos.x, pos.y, color, brushSize, isEraser, false);
            // Throttle send: emit every 4 points
            if (strokePoints.length % 4 === 0) {
                socket.emit('game:draw-stroke', {
                    type: 'move', points: strokePoints.slice(-4), color, brushSize, isEraser,
                });
            }
        };

        const onPointerUp = () => {
            isDrawingRef.current = false;
            lastPosRef.current = null;
            socket.emit('game:draw-stroke', { type: 'end' });
            strokePoints = [];
        };

        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointerleave', onPointerUp);

        return () => {
            canvas.removeEventListener('pointerdown', onPointerDown);
            canvas.removeEventListener('pointermove', onPointerMove);
            canvas.removeEventListener('pointerup', onPointerUp);
            canvas.removeEventListener('pointerleave', onPointerUp);
        };
    }, [isDrawer, color, brushSize, isEraser, drawStroke, saveHistory]);

    // Initialize canvas
    useEffect(() => {
        clearCanvas();
    }, [clearCanvas]);

    const handleClear = () => {
        clearCanvas();
        socket.emit('game:clear');
        onClear?.();
    };

    return (
        <div className="flex flex-col gap-3 w-full">
            <div className="canvas-container-wrapper w-full">
                <canvas
                    ref={canvasRef}
                    width={800}
                    height={520}
                    className="w-full h-full block"
                    style={{
                        cursor: isDrawer ? (isEraser ? 'crosshair' : 'crosshair') : 'default',
                        touchAction: 'none',
                        backgroundColor: '#FFFFFF',
                    }}
                />
            </div>
            {isDrawer && (
                <div className="flex gap-2">
                    <motion.button
                        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        onClick={undo} className="btn-secondary px-4 py-2 text-sm rounded-xl"
                    >↩ Undo</motion.button>
                    <motion.button
                        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                        onClick={handleClear} className="btn-danger px-4 py-2 text-sm rounded-xl"
                    >🗑 Clear</motion.button>
                </div>
            )}
        </div>
    );
}
