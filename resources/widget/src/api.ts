import type { BootstrapResponse, SpinResponse, TrackEvent } from './types';

export class WidgetApiError extends Error {
    constructor(
        public readonly status: number,
        public readonly code: string,
        public readonly body: Record<string, unknown>,
    ) {
        super(`Tesabar API ${status}: ${code}`);
    }
}

export class WidgetApi {
    constructor(
        private readonly key: string,
        private readonly baseUrl: string,
    ) {}

    bootstrap(payload: Record<string, unknown>): Promise<BootstrapResponse> {
        return this.post('/widget/bootstrap', payload);
    }

    spin(campaignId: number, participantToken: string): Promise<SpinResponse> {
        return this.post('/widget/spin', {
            campaign_id: campaignId,
            participant_token: participantToken,
        });
    }

    claim(grantId: number, participantToken: string, email: string): Promise<{ ok: boolean }> {
        return this.post('/widget/claim', {
            grant_id: grantId,
            participant_token: participantToken,
            email,
        });
    }

    trackBatch(events: TrackEvent[]): Promise<void> {
        if (events.length === 0) return Promise.resolve();
        return this.post('/widget/track', { events }).then(() => undefined);
    }

    sendBeacon(events: TrackEvent[]): boolean {
        if (events.length === 0) return true;
        if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') {
            return false;
        }
        const body = new Blob(
            [JSON.stringify({ events, snippet_key: this.key })],
            { type: 'application/json' },
        );
        return navigator.sendBeacon(this.baseUrl + '/widget/track', body);
    }

    private async post<T>(path: string, body: Record<string, unknown>): Promise<T> {
        const res = await fetch(this.baseUrl + path, {
            method: 'POST',
            mode: 'cors',
            credentials: 'omit',
            headers: {
                'Content-Type': 'application/json',
                'X-Tesabar-Key': this.key,
            },
            body: JSON.stringify({ ...body, snippet_key: this.key }),
        });

        if (!res.ok) {
            let parsed: Record<string, unknown> = {};
            try {
                parsed = (await res.json()) as Record<string, unknown>;
            } catch {
                parsed = {};
            }
            const code = typeof parsed.error === 'string' ? parsed.error : 'http_error';
            throw new WidgetApiError(res.status, code, parsed);
        }

        return (await res.json()) as T;
    }
}
