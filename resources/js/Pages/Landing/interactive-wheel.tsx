import { useRef, useState } from 'react';

const SLICES = [
    { label: '20% OFF', color: '#6366f1', winning: true },
    { label: 'FREE SHIP', color: '#22d3ee', winning: true },
    { label: 'TRY AGAIN', color: '#1f2937', winning: false },
    { label: '10% OFF', color: '#a855f7', winning: true },
    { label: 'GIFT 🎁', color: '#f59e0b', winning: true },
    { label: '5% OFF', color: '#1f2937', winning: true },
    { label: '50% OFF', color: '#ef4444', winning: true },
    { label: 'POINTS', color: '#10b981', winning: true },
];

const WEIGHTS = [18, 16, 8, 16, 6, 16, 4, 16];

function pickIndex(): number {
    const total = WEIGHTS.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < WEIGHTS.length; i += 1) {
        r -= WEIGHTS[i];
        if (r <= 0) return i;
    }
    return WEIGHTS.length - 1;
}

export function InteractiveWheel() {
    const size = 360;
    const radius = size / 2;
    const slices = SLICES.length;
    const angle = (2 * Math.PI) / slices;
    const sliceDeg = 360 / slices;

    const [rotation, setRotation] = useState(0);
    const [spinning, setSpinning] = useState(false);
    const [result, setResult] = useState<{ label: string; winning: boolean } | null>(null);
    const spinsRef = useRef(0);

    const polar = (r: number, a: number) => [
        radius + r * Math.cos(a),
        radius + r * Math.sin(a),
    ];

    const spin = () => {
        if (spinning) return;
        setResult(null);
        setSpinning(true);

        const winner = pickIndex();
        const targetCenterDeg = winner * sliceDeg + sliceDeg / 2;
        const turns = 6 + Math.floor(Math.random() * 3);
        spinsRef.current += 1;
        const next = rotation + turns * 360 + (360 - targetCenterDeg);
        setRotation(next);

        window.setTimeout(() => {
            setResult({ label: SLICES[winner].label, winning: SLICES[winner].winning });
            setSpinning(false);
        }, 4200);
    };

    return (
        <div className="relative mx-auto w-full max-w-[420px]">
            <div className="absolute inset-0 -z-10 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-500/10 blur-3xl" />

            <div className="relative aspect-square">
                <svg
                    viewBox={`0 0 ${size} ${size}`}
                    className="h-full w-full drop-shadow-[0_20px_60px_rgba(99,102,241,0.25)]"
                    style={{
                        transform: `rotate(${rotation}deg)`,
                        transition: spinning ? 'transform 4s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
                    }}
                >
                    <defs>
                        <radialGradient id="rim" cx="50%" cy="50%" r="50%">
                            <stop offset="92%" stopColor="rgba(255,255,255,0)" />
                            <stop offset="98%" stopColor="rgba(255,255,255,0.5)" />
                            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                        </radialGradient>
                    </defs>
                    {SLICES.map((s, i) => {
                        const a0 = i * angle - Math.PI / 2;
                        const a1 = (i + 1) * angle - Math.PI / 2;
                        const [x0, y0] = polar(radius - 6, a0);
                        const [x1, y1] = polar(radius - 6, a1);
                        const path = `M${radius},${radius} L${x0},${y0} A${radius - 6},${radius - 6} 0 0 1 ${x1},${y1} Z`;
                        const labelAngle = a0 + angle / 2;
                        const [lx, ly] = polar(radius * 0.66, labelAngle);
                        const rot = (labelAngle * 180) / Math.PI + (Math.cos(labelAngle) < 0 ? 180 : 0);
                        return (
                            <g key={i}>
                                <path d={path} fill={s.color} stroke="#0a0a0a" strokeWidth="2" />
                                <text
                                    x={lx}
                                    y={ly}
                                    fill="#fff"
                                    fontSize="14"
                                    fontWeight="700"
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    transform={`rotate(${rot} ${lx} ${ly})`}
                                    style={{ letterSpacing: '0.04em' }}
                                >
                                    {s.label}
                                </text>
                            </g>
                        );
                    })}
                    <circle cx={radius} cy={radius} r={radius - 2} fill="none" stroke="url(#rim)" strokeWidth="4" />
                    <circle cx={radius} cy={radius} r="32" fill="#0a0a0a" stroke="#fff" strokeWidth="3" />
                    <circle cx={radius} cy={radius} r="6" fill="#fff" />
                </svg>

                <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1">
                    <div className="h-0 w-0 border-x-[14px] border-t-[24px] border-x-transparent border-t-white drop-shadow-lg" />
                </div>

                <button
                    type="button"
                    onClick={spin}
                    disabled={spinning}
                    className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground shadow-lg ring-2 ring-white/80 transition-transform hover:scale-105 disabled:opacity-60"
                    aria-label="Spin the wheel"
                >
                    {spinning ? '…' : 'Spin'}
                </button>
            </div>

            <div className="mt-5 h-10 text-center">
                {result ? (
                    <div
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
                            result.winning
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                : 'border-border bg-secondary/40 text-muted-foreground'
                        }`}
                    >
                        {result.winning ? '🎉' : '😶'}
                        {result.winning ? `You'd win: ${result.label}` : 'No luck — try again!'}
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground">
                        Click <span className="text-foreground">Spin</span> — this is what your visitors see.
                    </p>
                )}
            </div>
        </div>
    );
}
