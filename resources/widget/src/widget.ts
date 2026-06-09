import { WidgetApi, WidgetApiError } from './api';
import { detectDevice, getFingerprint } from './fingerprint';
import { detectLocale, makeT, type WidgetLocale } from './i18n';
import { attachScratchHandlers, fadeOutCover, renderScratchCard, revealPrize } from './scratch';
import { styles } from './styles';
import { EventTracker } from './tracker';
import { TriggerEngine } from './triggers';
import type { BootstrapResponse, CampaignPayload, SpinResponse, TesabarInitOptions } from './types';
import { renderWheel, spinTo } from './wheel';

export class TesabarWidget {
    private readonly api: WidgetApi;
    private readonly tracker: EventTracker;
    private readonly debug: boolean;
    private readonly locale: WidgetLocale;
    private readonly t: ReturnType<typeof makeT>;
    private participantToken: string | null = null;
    private campaign: CampaignPayload | null = null;
    private shown = false;
    private spinning = false;
    private triggers: TriggerEngine | null = null;
    private hostElement: HTMLDivElement | null = null;
    private root: ShadowRoot | null = null;

    constructor(opts: TesabarInitOptions) {
        const apiUrl = (opts.apiUrl ?? defaultApiUrl()).replace(/\/$/, '');
        this.api = new WidgetApi(opts.key, apiUrl + '/api');
        this.tracker = new EventTracker(this.api);
        this.debug = Boolean(opts.debug);
        this.locale = detectLocale(opts.locale ?? null);
        this.t = makeT(this.locale);
    }

    async init(): Promise<void> {
        try {
            const bootstrap = await this.api.bootstrap(this.bootstrapPayload());
            this.consumeBootstrap(bootstrap);
        } catch (err) {
            this.log('bootstrap failed', err);
        }
    }

    private bootstrapPayload(): Record<string, unknown> {
        return {
            fingerprint: getFingerprint(),
            url: location.href,
            device: detectDevice(),
            country: null,
            cart_value: 0,
        };
    }

    private consumeBootstrap(res: BootstrapResponse): void {
        this.participantToken = res.participant_token;
        this.campaign = res.campaign;
        this.tracker.setContext(this.participantToken, this.campaign?.id ?? null);
        this.tracker.push('widget_loaded', { url: location.href });

        if (!this.campaign || !this.campaign.game) {
            this.log('no campaign matched');
            return;
        }

        this.triggers = new TriggerEngine(this.campaign.triggers, () => this.show());
        this.triggers.start();
    }

    private show(): void {
        if (this.shown || !this.campaign || !this.campaign.game) return;
        this.shown = true;

        this.hostElement = document.createElement('div');
        this.hostElement.setAttribute('data-tesabar', '');
        document.body.appendChild(this.hostElement);
        this.root = this.hostElement.attachShadow({ mode: 'closed' });

        const styleEl = document.createElement('style');
        styleEl.textContent = styles;
        this.root.appendChild(styleEl);

        this.renderIntro();
        this.tracker.push('widget_shown', { url: location.href });
    }

    private close(): void {
        if (this.hostElement) {
            this.hostElement.remove();
            this.hostElement = null;
            this.root = null;
        }
        this.tracker.push('widget_closed', {});
        void this.tracker.flush();
    }

    private renderIntro(): void {
        if (!this.root || !this.campaign || !this.campaign.game) return;
        const game = this.campaign.game;

        const overlay = document.createElement('div');
        overlay.className = 'overlay';

        const wrap = document.createElement('div');
        wrap.className = 'modal-wrap';

        const modal = document.createElement('div');
        modal.className = 'modal';

        const close = document.createElement('button');
        close.className = 'close';
        close.textContent = '×';
        close.addEventListener('click', () => this.close());

        const title = document.createElement('h2');
        title.className = 'title';
        title.textContent = game.config.intro_title;

        const subtitle = document.createElement('p');
        subtitle.className = 'subtitle';
        subtitle.textContent = game.config.intro_description;

        modal.appendChild(title);
        modal.appendChild(subtitle);

        if (game.type === 'scratch_card') {
            this.renderScratch(modal, game.config);
        } else {
            this.renderWheel(modal, game.config);
        }

        wrap.appendChild(close);
        wrap.appendChild(modal);
        overlay.appendChild(wrap);
        this.root.appendChild(overlay);
    }

    private renderWheel(modal: HTMLDivElement, config: import('./types').WheelConfig): void {
        const wheelWrap = document.createElement('div');
        wheelWrap.className = 'wheel-wrap';
        const svg = renderWheel(config.slices);
        const pointer = document.createElement('div');
        pointer.className = 'pointer';
        const hub = document.createElement('div');
        hub.className = 'hub';
        wheelWrap.appendChild(svg);
        wheelWrap.appendChild(pointer);
        wheelWrap.appendChild(hub);

        const btn = document.createElement('button');
        btn.className = 'btn';
        btn.textContent = config.spin_button_label;
        btn.addEventListener('click', () => this.handleSpinWheel(svg, btn, modal, config.slices.length));

        modal.appendChild(wheelWrap);
        modal.appendChild(btn);
    }

    private renderScratch(modal: HTMLDivElement, config: import('./types').ScratchConfig): void {
        const { container, canvas, prizeEl } = renderScratchCard(config);

        const hint = document.createElement('p');
        hint.className = 'scratch-hint';
        hint.textContent = 'Drag to scratch the foil.';

        const btn = document.createElement('button');
        btn.className = 'btn';
        btn.textContent = config.reveal_button_label;
        btn.style.display = 'none';
        btn.addEventListener('click', () => this.close());

        modal.appendChild(container);
        modal.appendChild(hint);
        modal.appendChild(btn);

        let started = false;
        const start = async () => {
            if (started || !this.campaign || !this.participantToken) return;
            started = true;
            try {
                const outcome = await this.api.spin(this.campaign.id, this.participantToken);
                revealPrize(prizeEl, outcome.slice.label, outcome.slice.color);
                attachScratchHandlers(canvas, config.reveal_threshold, async () => {
                    await fadeOutCover(canvas);
                    btn.style.display = '';
                    this.renderResult(modal, outcome);
                });
            } catch (err) {
                this.log('scratch spin failed', err);
                started = false;
                this.renderApiError(modal, err);
                btn.style.display = '';
            }
        };

        canvas.addEventListener('pointerdown', start, { once: true });
    }

    private async handleSpinWheel(svg: SVGElement, btn: HTMLButtonElement, modal: HTMLDivElement, sliceCount: number): Promise<void> {
        if (this.spinning || !this.campaign || !this.participantToken) return;
        this.spinning = true;
        btn.disabled = true;

        try {
            const outcome = await this.api.spin(this.campaign.id, this.participantToken);
            await spinTo(svg, sliceCount, outcome.index);
            this.renderResult(modal, outcome);
        } catch (err) {
            this.log('spin failed', err);
            this.renderApiError(modal, err);
            btn.disabled = false;
            this.spinning = false;
        }
    }

    private renderApiError(modal: HTMLDivElement, err: unknown): void {
        const message = formatApiError(err, this.t);
        const banner = document.createElement('div');
        banner.className = 'result lose';
        const p = document.createElement('p');
        p.className = 'result-label';
        p.textContent = message;
        banner.appendChild(p);
        modal.appendChild(banner);
    }

    private renderResult(modal: HTMLDivElement, outcome: SpinResponse): void {
        const result = document.createElement('div');
        result.className = 'result' + (outcome.is_winning ? '' : ' lose');

        const label = document.createElement('p');
        label.className = 'result-label';
        label.textContent = outcome.is_winning ? `🎉 You won: ${outcome.slice.label}` : 'Better luck next time!';
        result.appendChild(label);

        if (outcome.is_winning && outcome.reward) {
            const detail = document.createElement('p');
            detail.className = 'result-detail';
            detail.textContent = outcome.reward.name;
            result.appendChild(detail);
            this.tracker.push('reward_won', { reward_id: outcome.reward.id });

            if (outcome.grant?.code) {
                result.appendChild(this.codeBlock(outcome.grant.code));
            }

            if (outcome.grant?.id) {
                result.appendChild(this.emailCaptureForm(outcome.grant.id));
            }
        }

        modal.appendChild(result);
    }

    private emailCaptureForm(grantId: number): HTMLElement {
        const wrap = document.createElement('div');
        wrap.className = 'claim-form';

        const label = document.createElement('p');
        label.className = 'claim-label';
        label.textContent = this.t('claim_label');
        wrap.appendChild(label);

        const row = document.createElement('div');
        row.className = 'claim-row';

        const input = document.createElement('input');
        input.type = 'email';
        input.placeholder = this.t('email_placeholder');
        input.className = 'claim-input';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'claim-btn';
        btn.textContent = this.t('send');

        const status = document.createElement('p');
        status.className = 'claim-status';

        btn.addEventListener('click', async () => {
            const email = input.value.trim();
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                status.textContent = this.t('error_generic');
                status.className = 'claim-status claim-error';
                return;
            }
            if (!this.participantToken) return;
            btn.disabled = true;
            input.disabled = true;
            status.textContent = '…';
            status.className = 'claim-status';
            try {
                await this.api.claim(grantId, this.participantToken, email);
                status.textContent = this.t('sent');
                status.className = 'claim-status claim-ok';
                row.style.display = 'none';
            } catch {
                status.textContent = this.t('error_generic');
                status.className = 'claim-status claim-error';
                btn.disabled = false;
                input.disabled = false;
            }
        });

        row.appendChild(input);
        row.appendChild(btn);
        wrap.appendChild(row);
        wrap.appendChild(status);
        return wrap;
    }

    private codeBlock(code: string): HTMLElement {
        const wrap = document.createElement('div');
        wrap.className = 'code';
        const span = document.createElement('span');
        span.textContent = code;
        const copy = document.createElement('button');
        copy.className = 'copy';
        copy.textContent = this.t('copy');
        copy.addEventListener('click', () => {
            navigator.clipboard?.writeText(code).then(() => {
                copy.textContent = this.t('copied');
                this.tracker.push('coupon_copied', { code });
                window.setTimeout(() => (copy.textContent = this.t('copy')), 1500);
            });
        });
        wrap.appendChild(span);
        wrap.appendChild(copy);
        return wrap;
    }

    private log(...args: unknown[]): void {
        if (this.debug) {
            console.warn('[tesabar]', ...args);
        }
    }
}

function formatApiError(err: unknown, t: ReturnType<typeof makeT>): string {
    if (err instanceof WidgetApiError) {
        if (err.code === 'rate_limited') {
            const retry = typeof err.body.retry_after === 'number' ? err.body.retry_after : 0;
            return retry > 0
                ? t('error_rate_limited_seconds', { s: retry })
                : t('error_rate_limited');
        }
        if (err.code === 'limit_exceeded') {
            const scope = err.body.scope;
            if (scope === 'blocked') return t('error_blocked');
            if (scope === 'global') return t('error_global');
            if (scope === 'plan_quota') return t('error_plan_quota');
            return t('error_per_user');
        }
    }
    return t('error_generic');
}

function defaultApiUrl(): string {
    if (typeof location !== 'undefined') {
        const script = document.currentScript as HTMLScriptElement | null;
        if (script?.src) {
            try {
                return new URL(script.src).origin;
            } catch {
                /* fallthrough */
            }
        }
    }
    return '';
}
