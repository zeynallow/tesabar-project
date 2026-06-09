import { WheelSlice } from '@/types';

interface Props {
    slices: WheelSlice[];
    size?: number;
}

export function WheelPreview({ slices, size = 240 }: Props) {
    const radius = size / 2;
    const cx = radius;
    const cy = radius;

    const totalWeight = slices.reduce((sum, s) => sum + Math.max(0, Number(s.weight) || 0), 0);

    if (slices.length === 0 || totalWeight === 0) {
        return (
            <div
                className="flex items-center justify-center rounded-full border border-dashed border-border text-xs text-muted-foreground"
                style={{ width: size, height: size }}
            >
                Add slices to preview
            </div>
        );
    }

    let cursorAngle = -Math.PI / 2;

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow">
            <circle cx={cx} cy={cy} r={radius - 1} fill="#0b0b0d" stroke="rgba(255,255,255,0.1)" />
            {slices.map((slice, i) => {
                const weight = Math.max(0, Number(slice.weight) || 0);
                const angle = (weight / totalWeight) * Math.PI * 2;
                const start = cursorAngle;
                const end = cursorAngle + angle;
                cursorAngle = end;

                const x1 = cx + Math.cos(start) * radius;
                const y1 = cy + Math.sin(start) * radius;
                const x2 = cx + Math.cos(end) * radius;
                const y2 = cy + Math.sin(end) * radius;

                const largeArc = angle > Math.PI ? 1 : 0;
                const path = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

                const mid = start + angle / 2;
                const labelR = radius * 0.62;
                const lx = cx + Math.cos(mid) * labelR;
                const ly = cy + Math.sin(mid) * labelR;
                const rotation = (mid * 180) / Math.PI;
                const label = slice.label.length > 14 ? slice.label.slice(0, 13) + '…' : slice.label;

                return (
                    <g key={i}>
                        <path d={path} fill={slice.color || '#475569'} stroke="rgba(0,0,0,0.4)" strokeWidth={1} />
                        <text
                            x={lx}
                            y={ly}
                            fill="#fff"
                            fontSize={size * 0.045}
                            fontWeight={600}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${rotation} ${lx} ${ly})`}
                        >
                            {label}
                        </text>
                    </g>
                );
            })}
            <circle cx={cx} cy={cy} r={radius * 0.12} fill="#fff" stroke="rgba(0,0,0,0.4)" />
            <polygon
                points={`${cx - 8},${0} ${cx + 8},${0} ${cx},${18}`}
                fill="#ef4444"
                stroke="#000"
                strokeWidth={1}
            />
        </svg>
    );
}
