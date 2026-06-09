import type { WheelSlice } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function renderWheel(slices: WheelSlice[]): SVGElement {
    const size = 280;
    const radius = size / 2;
    const sliceAngle = 360 / slices.length;

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('class', 'wheel-svg');

    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('transform', `translate(${radius} ${radius})`);
    svg.appendChild(g);

    slices.forEach((slice, index) => {
        const startAngle = index * sliceAngle - 90 - sliceAngle / 2;
        const endAngle = startAngle + sliceAngle;
        const path = arcPath(radius - 2, startAngle, endAngle);

        const sectorEl = document.createElementNS(SVG_NS, 'path');
        sectorEl.setAttribute('d', path);
        sectorEl.setAttribute('fill', slice.color);
        sectorEl.setAttribute('stroke', 'rgba(0,0,0,0.18)');
        sectorEl.setAttribute('stroke-width', '1');
        g.appendChild(sectorEl);

        const labelAngle = startAngle + sliceAngle / 2;
        const labelR = radius * 0.62;
        const labelX = Math.cos((labelAngle * Math.PI) / 180) * labelR;
        const labelY = Math.sin((labelAngle * Math.PI) / 180) * labelR;

        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('x', String(labelX));
        text.setAttribute('y', String(labelY));
        text.setAttribute('fill', readableTextColor(slice.color));
        text.setAttribute('font-size', '12');
        text.setAttribute('font-weight', '600');
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('dominant-baseline', 'middle');
        text.setAttribute('transform', `rotate(${labelAngle + 90} ${labelX} ${labelY})`);
        text.textContent = truncate(slice.label, 14);
        g.appendChild(text);
    });

    return svg;
}

export function spinTo(svg: SVGElement, sliceCount: number, winningIndex: number): Promise<void> {
    const sliceAngle = 360 / sliceCount;
    const fullSpins = 5;
    const jitter = (Math.random() - 0.5) * (sliceAngle * 0.6);
    const target = fullSpins * 360 + (360 - winningIndex * sliceAngle) + jitter;

    return new Promise((resolve) => {
        requestAnimationFrame(() => {
            svg.style.transform = `rotate(${target}deg)`;
        });
        window.setTimeout(() => resolve(), 4100);
    });
}

function arcPath(r: number, startDeg: number, endDeg: number): string {
    const start = polar(r, startDeg);
    const end = polar(r, endDeg);
    const largeArc = endDeg - startDeg <= 180 ? 0 : 1;

    return [
        `M 0 0`,
        `L ${start.x} ${start.y}`,
        `A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`,
        'Z',
    ].join(' ');
}

function polar(r: number, deg: number): { x: number; y: number } {
    const rad = (deg * Math.PI) / 180;
    return { x: Math.cos(rad) * r, y: Math.sin(rad) * r };
}

function truncate(value: string, max: number): string {
    if (value.length <= max) return value;
    return value.slice(0, max - 1) + '…';
}

function readableTextColor(hex: string): string {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    if (!m) return '#0f172a';
    const r = parseInt(m[1].slice(0, 2), 16);
    const g = parseInt(m[1].slice(2, 4), 16);
    const b = parseInt(m[1].slice(4, 6), 16);
    const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    return luma > 0.6 ? '#0f172a' : '#ffffff';
}
