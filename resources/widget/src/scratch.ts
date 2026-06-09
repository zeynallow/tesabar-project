import type { ScratchConfig } from './types';

interface RenderResult {
    container: HTMLDivElement;
    canvas: HTMLCanvasElement;
    prizeEl: HTMLDivElement;
}

const CARD_W = 300;
const CARD_H = 180;
const BRUSH_RADIUS = 22;

export function renderScratchCard(config: ScratchConfig): RenderResult {
    const container = document.createElement('div');
    container.className = 'scratch-wrap';
    container.style.width = CARD_W + 'px';
    container.style.height = CARD_H + 'px';

    const prizeEl = document.createElement('div');
    prizeEl.className = 'scratch-prize';
    prizeEl.style.background = '#6366f1';
    prizeEl.innerHTML = '<span class="scratch-prize-label">?</span>';
    container.appendChild(prizeEl);

    const canvas = document.createElement('canvas');
    canvas.className = 'scratch-canvas';
    paintCover(canvas, config.cover_color, config.cover_label);
    container.appendChild(canvas);

    return { container, canvas, prizeEl };
}

export function revealPrize(prizeEl: HTMLDivElement, label: string, color: string): void {
    prizeEl.style.background = color;
    prizeEl.innerHTML = '';
    const span = document.createElement('span');
    span.className = 'scratch-prize-label';
    span.textContent = label;
    prizeEl.appendChild(span);
}

export function attachScratchHandlers(
    canvas: HTMLCanvasElement,
    threshold: number,
    onReveal: () => void,
): () => void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    let drawing = false;
    let revealed = false;
    let sampleCounter = 0;

    const point = (e: PointerEvent): { x: number; y: number } => {
        const rect = canvas.getBoundingClientRect();
        return {
            x: ((e.clientX - rect.left) / rect.width) * CARD_W,
            y: ((e.clientY - rect.top) / rect.height) * CARD_H,
        };
    };

    const erase = (e: PointerEvent) => {
        if (!drawing || revealed) return;
        const { x, y } = point(e);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(x, y, BRUSH_RADIUS, 0, Math.PI * 2);
        ctx.fill();

        sampleCounter++;
        if (sampleCounter % 4 === 0 && scratchedRatio(ctx) >= threshold / 100) {
            revealed = true;
            onReveal();
        }
    };

    const onDown = (e: PointerEvent) => {
        drawing = true;
        canvas.setPointerCapture(e.pointerId);
        erase(e);
    };
    const onMove = (e: PointerEvent) => erase(e);
    const onUp = (e: PointerEvent) => {
        drawing = false;
        try { canvas.releasePointerCapture(e.pointerId); } catch { /* noop */ }
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return () => {
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
    };
}

export function fadeOutCover(canvas: HTMLCanvasElement): Promise<void> {
    return new Promise((resolve) => {
        canvas.style.transition = 'opacity 400ms ease-out';
        canvas.style.opacity = '0';
        window.setTimeout(() => {
            canvas.style.pointerEvents = 'none';
            resolve();
        }, 420);
    });
}

function paintCover(canvas: HTMLCanvasElement, color: string, label: string): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CARD_W * dpr;
    canvas.height = CARD_H * dpr;
    canvas.style.width = CARD_W + 'px';
    canvas.style.height = CARD_H + 'px';

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gradient = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, shade(color, -22));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, CARD_W / 2, CARD_H / 2);
}

function scratchedRatio(ctx: CanvasRenderingContext2D): number {
    const sampleW = 40;
    const sampleH = 24;
    const data = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
    const stepX = Math.max(1, Math.floor(ctx.canvas.width / sampleW));
    const stepY = Math.max(1, Math.floor(ctx.canvas.height / sampleH));
    let total = 0;
    let cleared = 0;
    for (let y = 0; y < ctx.canvas.height; y += stepY) {
        for (let x = 0; x < ctx.canvas.width; x += stepX) {
            const idx = (y * ctx.canvas.width + x) * 4 + 3;
            total++;
            if (data[idx] < 32) cleared++;
        }
    }
    return total === 0 ? 0 : cleared / total;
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
