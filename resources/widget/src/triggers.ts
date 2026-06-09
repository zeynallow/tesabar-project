import type { CampaignTrigger } from './types';

export type TriggerHandler = (trigger: CampaignTrigger) => void;

export class TriggerEngine {
    private fired = new Set<string>();
    private cleanups: Array<() => void> = [];

    constructor(
        private readonly triggers: CampaignTrigger[],
        private readonly onFire: TriggerHandler,
    ) {}

    start(): void {
        this.triggers.forEach((trigger) => this.bind(trigger));
    }

    stop(): void {
        this.cleanups.forEach((fn) => fn());
        this.cleanups = [];
    }

    private fire(trigger: CampaignTrigger): void {
        if (this.fired.has(trigger.type)) return;
        this.fired.add(trigger.type);
        this.onFire(trigger);
    }

    private bind(trigger: CampaignTrigger): void {
        switch (trigger.type) {
            case 'page_load':
                this.cleanups.push(this.bindPageLoad(trigger));
                break;
            case 'delay':
                this.cleanups.push(this.bindDelay(trigger));
                break;
            case 'scroll_50':
                this.cleanups.push(this.bindScroll(trigger));
                break;
            case 'exit_intent':
                this.cleanups.push(this.bindExitIntent(trigger));
                break;
        }
    }

    private bindPageLoad(trigger: CampaignTrigger): () => void {
        const timer = window.setTimeout(() => this.fire(trigger), 300);
        return () => window.clearTimeout(timer);
    }

    private bindDelay(trigger: CampaignTrigger): () => void {
        const seconds = Number(trigger.config.seconds ?? 10);
        const timer = window.setTimeout(() => this.fire(trigger), Math.max(1, seconds) * 1000);
        return () => window.clearTimeout(timer);
    }

    private bindScroll(trigger: CampaignTrigger): () => void {
        const handler = () => {
            const doc = document.documentElement;
            const total = Math.max(1, doc.scrollHeight - window.innerHeight);
            const ratio = window.scrollY / total;
            if (ratio >= 0.5) {
                this.fire(trigger);
            }
        };
        window.addEventListener('scroll', handler, { passive: true });
        return () => window.removeEventListener('scroll', handler);
    }

    private bindExitIntent(trigger: CampaignTrigger): () => void {
        const handler = (event: MouseEvent) => {
            if (event.clientY <= 0) {
                this.fire(trigger);
            }
        };
        document.addEventListener('mouseout', handler);
        return () => document.removeEventListener('mouseout', handler);
    }
}
