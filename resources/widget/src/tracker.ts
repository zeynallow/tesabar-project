import type { WidgetApi } from './api';
import type { TrackEvent } from './types';

const FLUSH_INTERVAL_MS = 4000;
const MAX_BUFFER = 20;

export class EventTracker {
    private buffer: TrackEvent[] = [];
    private timer: number | null = null;
    private sessionId: string;
    private participantToken: string | null = null;
    private campaignId: number | null = null;
    private bound = false;

    constructor(private readonly api: WidgetApi) {
        this.sessionId = newSessionId();
    }

    setContext(participantToken: string | null, campaignId: number | null): void {
        this.participantToken = participantToken;
        this.campaignId = campaignId;
        this.bindUnloadHandlers();
    }

    push(event: string, payload: Record<string, unknown> = {}): void {
        this.buffer.push({
            event,
            payload,
            participant_token: this.participantToken,
            campaign_id: this.campaignId,
            session_id: this.sessionId,
            occurred_at: new Date().toISOString(),
        });

        if (this.buffer.length >= MAX_BUFFER) {
            void this.flush();
            return;
        }

        this.scheduleFlush();
    }

    async flush(): Promise<void> {
        if (this.timer !== null) {
            window.clearTimeout(this.timer);
            this.timer = null;
        }
        if (this.buffer.length === 0) return;

        const batch = this.buffer;
        this.buffer = [];
        try {
            await this.api.trackBatch(batch);
        } catch {
            /* drop on failure to avoid unbounded growth */
        }
    }

    private scheduleFlush(): void {
        if (this.timer !== null) return;
        this.timer = window.setTimeout(() => {
            this.timer = null;
            void this.flush();
        }, FLUSH_INTERVAL_MS);
    }

    private bindUnloadHandlers(): void {
        if (this.bound || typeof window === 'undefined') return;
        this.bound = true;

        const flushBeacon = () => {
            if (this.buffer.length === 0) return;
            const sent = this.api.sendBeacon(this.buffer);
            if (sent) {
                this.buffer = [];
            }
        };

        window.addEventListener('pagehide', flushBeacon);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                flushBeacon();
            }
        });
    }
}

function newSessionId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return 'sid_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
