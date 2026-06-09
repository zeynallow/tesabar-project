import { useEffect, useRef, useState } from 'react';

import { ScratchPrize } from '@/types';

interface Props {
    prizes: ScratchPrize[];
    coverColor: string;
    coverLabel: string;
    width?: number;
    height?: number;
}

const FALLBACK_COLOR = '#475569';

export function ScratchCardPreview({ prizes, coverColor, coverLabel, width = 280, height = 180 }: Props) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [showHint, setShowHint] = useState(true);
    const featured = prizes[0];

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, coverColor);
        gradient.addColorStop(1, shade(coverColor, -18));
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);

        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '600 14px ui-sans-serif, system-ui, -apple-system';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(coverLabel, width / 2, height / 2);
        setShowHint(true);
    }, [coverColor, coverLabel, width, height]);

    const startScratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
        setShowHint(false);
        scratchAt(e);
    };

    const scratchAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (e.buttons === 0) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * width;
        const y = ((e.clientY - rect.top) / rect.height) * height;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fill();
    };

    return (
        <div className="relative inline-block overflow-hidden rounded-xl border border-border" style={{ width, height }}>
            <div className="absolute inset-0 flex items-center justify-center text-center" style={{ background: featured?.color || FALLBACK_COLOR }}>
                <div className="px-4">
                    <p className="text-xs uppercase tracking-[0.15em] text-white/70">Preview prize</p>
                    <p className="mt-1 text-lg font-semibold text-white">{featured?.label ?? 'Add prizes'}</p>
                </div>
            </div>
            <canvas
                ref={canvasRef}
                className="absolute inset-0 h-full w-full cursor-grab touch-none"
                style={{ width, height }}
                onPointerDown={startScratch}
                onPointerMove={scratchAt}
            />
            {showHint ? (
                <div className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-black/40 px-2 py-1 text-[10px] text-white/80">
                    Drag to scratch
                </div>
            ) : null}
        </div>
    );
}

function shade(hex: string, percent: number): string {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return hex;
    const num = parseInt(m[1], 16);
    let r = (num >> 16) & 0xff;
    let g = (num >> 8) & 0xff;
    let b = num & 0xff;
    const t = percent < 0 ? 0 : 255;
    const p = Math.abs(percent) / 100;
    r = Math.round((t - r) * p + r);
    g = Math.round((t - g) * p + g);
    b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
