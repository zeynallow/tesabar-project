export interface TesabarInitOptions {
    key: string;
    apiUrl?: string;
    debug?: boolean;
    locale?: string;
}

export interface WheelSlice {
    label: string;
    color: string;
}

export interface WheelConfig {
    slices: WheelSlice[];
    spin_button_label: string;
    intro_title: string;
    intro_description: string;
}

export interface ScratchPrize {
    label: string;
    color: string;
}

export interface ScratchConfig {
    prizes: ScratchPrize[];
    cover_color: string;
    cover_label: string;
    reveal_threshold: number;
    reveal_button_label: string;
    intro_title: string;
    intro_description: string;
}

export interface CampaignTrigger {
    type:
        | 'page_load'
        | 'exit_intent'
        | 'scroll_50'
        | 'add_to_cart'
        | 'checkout_start'
        | 'purchase_complete'
        | 'delay';
    config: Record<string, string | number | boolean | null>;
}

export type GamePayload =
    | { id: number; type: 'fortune_wheel'; config: WheelConfig }
    | { id: number; type: 'scratch_card'; config: ScratchConfig };

export interface CampaignPayload {
    id: number;
    slug: string;
    name: string;
    triggers: CampaignTrigger[];
    game: GamePayload | null;
}

export interface StorePayload {
    id: number;
    name: string;
    brand_primary: string;
    brand_secondary: string;
    currency: string;
}

export interface BootstrapResponse {
    participant_token: string;
    store: StorePayload;
    campaign: CampaignPayload | null;
}

export interface TrackEvent {
    event: string;
    payload?: Record<string, unknown>;
    participant_token?: string | null;
    campaign_id?: number | null;
    session_id?: string | null;
    occurred_at: string;
}

export interface SpinResponse {
    index: number;
    slice: { label: string; color: string };
    is_winning: boolean;
    reward: { id: number; name: string; type: string; config: Record<string, unknown> } | null;
    grant: { id: number; code: string | null; expires_at: string | null } | null;
}
