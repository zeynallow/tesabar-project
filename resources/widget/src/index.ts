import type { TesabarInitOptions } from './types';
import { TesabarWidget } from './widget';

declare global {
    interface Window {
        Tesabar?: TesabarGlobal;
    }
}

interface TesabarGlobal {
    init: (opts: TesabarInitOptions) => void;
}

let instance: TesabarWidget | null = null;

const api: TesabarGlobal = {
    init(opts: TesabarInitOptions) {
        if (instance) return;
        if (!opts || typeof opts.key !== 'string' || opts.key === '') {
            console.warn('[tesabar] init() requires a valid key');
            return;
        }
        instance = new TesabarWidget(opts);
        const start = () => instance?.init();
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', start, { once: true });
        } else {
            start();
        }
    },
};

if (typeof window !== 'undefined') {
    window.Tesabar = api;
    autoInit();
}

function autoInit(): void {
    const script = document.currentScript as HTMLScriptElement | null;
    const key = script?.dataset?.key;
    if (!key) return;
    const apiUrl = script?.dataset?.apiUrl;
    api.init({ key, apiUrl, debug: script?.dataset?.debug === 'true' });
}

export { api as Tesabar };
