const STORAGE_KEY = 'tesabar_fp';

export function getFingerprint(): string {
    try {
        const cached = localStorage.getItem(STORAGE_KEY);
        if (cached && cached.length >= 16) {
            return cached;
        }

        const fp = generate();
        localStorage.setItem(STORAGE_KEY, fp);
        return fp;
    } catch {
        return generate();
    }
}

function generate(): string {
    const parts = [
        navigator.userAgent || '',
        navigator.language || '',
        String(screen.width) + 'x' + String(screen.height),
        String(screen.colorDepth || 24),
        String(new Date().getTimezoneOffset()),
        String(navigator.hardwareConcurrency || 0),
        String(navigator.maxTouchPoints || 0),
    ];

    const seed = parts.join('|') + '|' + randomChunk();
    return hash32(seed) + hash32(seed.split('').reverse().join(''));
}

function randomChunk(): string {
    const buf = new Uint32Array(2);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        crypto.getRandomValues(buf);
    } else {
        buf[0] = Math.floor(Math.random() * 0xffffffff);
        buf[1] = Math.floor(Math.random() * 0xffffffff);
    }
    return buf[0].toString(36) + buf[1].toString(36);
}

function hash32(input: string): string {
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36).padStart(7, '0');
}

export function detectDevice(): 'desktop' | 'mobile' | 'tablet' {
    const ua = navigator.userAgent.toLowerCase();
    if (/ipad|tablet/.test(ua)) return 'tablet';
    if (/mobi|iphone|ipod|android.+mobile/.test(ua)) return 'mobile';
    return 'desktop';
}
