interface SparklineProps {
    values: number[];
    width?: number;
    height?: number;
    stroke?: string;
    fill?: string;
}

export function Sparkline({
    values,
    width = 120,
    height = 36,
    stroke = 'currentColor',
    fill = 'currentColor',
}: SparklineProps) {
    if (values.length === 0) {
        return <svg width={width} height={height} />;
    }

    const max = Math.max(1, ...values);
    const stepX = values.length > 1 ? width / (values.length - 1) : 0;
    const pad = 2;
    const usableHeight = height - pad * 2;

    const points = values.map((v, i) => {
        const x = values.length === 1 ? width / 2 : i * stepX;
        const y = pad + usableHeight - (v / max) * usableHeight;
        return [x, y] as const;
    });

    const linePath = points
        .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`)
        .join(' ');

    const areaPath =
        points.length > 1
            ? `${linePath} L${(points.length - 1) * stepX},${height} L0,${height} Z`
            : null;

    return (
        <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            className="overflow-visible"
        >
            {areaPath ? (
                <path d={areaPath} fill={fill} fillOpacity={0.12} stroke="none" />
            ) : null}
            <path
                d={linePath}
                fill="none"
                stroke={stroke}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
