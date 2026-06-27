export interface User {
    id: number;
    tenant_id: number | null;
    name: string;
    email: string;
    role: 'owner' | 'admin' | 'member';
    is_super_admin?: boolean;
    email_verified_at?: string;
}

export interface Plan {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    monthly_price_cents: number;
    yearly_price_cents: number | null;
    currency: string;
    features: string[];
    limits: Record<string, number | null>;
    is_active: boolean;
    is_public: boolean;
    sort_order: number;
    subscriber_count?: number;
}

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'cancelled' | 'expired';
export type BillingCycle = 'monthly' | 'yearly';

export interface Subscription {
    id: number;
    plan_id: number;
    status: SubscriptionStatus;
    billing_cycle: BillingCycle;
    trial_ends_at: string | null;
    current_period_start: string | null;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
    cancelled_at: string | null;
    payment_provider: string;
}

export interface PaymentRow {
    id: number;
    amount_cents: number;
    currency: string;
    status: string;
    description: string | null;
    paid_at: string | null;
    created_at: string | null;
}

export interface Tenant {
    id: number;
    name: string;
    slug: string;
    plan: string;
    status: string;
}

export type RewardType =
    | 'coupon'
    | 'free_shipping'
    | 'gift_product'
    | 'cashback'
    | 'points'
    | 'external_url'
    | 'none';

export interface RewardTypeOption {
    value: RewardType;
    label: string;
    description: string;
}

export interface Reward {
    id: number;
    name: string;
    type: RewardType;
    config: Record<string, unknown>;
    usage_limit: number | null;
    per_user_limit: number | null;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
    grants_count?: number;
}

export type GameType = 'fortune_wheel' | 'scratch_card' | 'mystery_box' | 'daily_reward' | 'quiz' | 'referral';

export interface GameTypeOption {
    value: GameType;
    label: string;
    description: string;
}

export interface Game {
    id: number;
    name: string;
    type: GameType;
    config: Record<string, unknown>;
    is_active: boolean;
    updated_at?: string;
}

export interface WheelSlice {
    label: string;
    reward_id: number | null;
    weight: number;
    color: string;
    is_winning: boolean;
}

export interface FortuneWheelConfig {
    slices: WheelSlice[];
    spin_button_label: string;
    intro_title: string;
    intro_description: string;
}

export interface ScratchPrize {
    label: string;
    reward_id: number | null;
    weight: number;
    color: string;
    is_winning: boolean;
}

export interface ScratchCardConfig {
    prizes: ScratchPrize[];
    cover_color: string;
    cover_label: string;
    reveal_threshold: number;
    reveal_button_label: string;
    intro_title: string;
    intro_description: string;
}

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'ended';

export type CampaignRuleType =
    | 'audience'
    | 'device'
    | 'geo'
    | 'page_url'
    | 'cart_value'
    | 'first_visit';

export type CampaignTriggerType =
    | 'page_load'
    | 'exit_intent'
    | 'scroll_50'
    | 'add_to_cart'
    | 'checkout_start'
    | 'purchase_complete'
    | 'delay';

export type CampaignFieldValue = string | number | boolean | string[] | null;

export interface CampaignRulePayload {
    rule_type: CampaignRuleType;
    operator: string;
    value: Record<string, CampaignFieldValue>;
}

export interface CampaignTriggerPayload {
    trigger_type: CampaignTriggerType;
    config: Record<string, CampaignFieldValue>;
}

export interface CampaignListItem {
    id: number;
    name: string;
    slug: string;
    status: CampaignStatus;
    priority: number;
    starts_at: string | null;
    ends_at: string | null;
    store: { id: number; name: string } | null;
    game: { id: number; name: string; type: string } | null;
}

export interface DictOption {
    value: string;
    label: string;
    description?: string;
}

export type RewardGrantStatus = 'issued' | 'used' | 'expired' | 'revoked';

export interface RewardGrantRow {
    id: number;
    code: string | null;
    status: RewardGrantStatus;
    issued_at: string | null;
    used_at: string | null;
    expires_at: string | null;
    is_expired: boolean;
    reward: { id: number; name: string; type: RewardType } | null;
    campaign: { id: number; name: string } | null;
    participant: { id: number; country: string | null } | null;
}

export interface PaginatorLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginatorLink[];
}

export interface Store {
    id: number;
    tenant_id: number;
    name: string;
    domain: string | null;
    logo_url: string | null;
    brand_primary: string;
    brand_secondary: string;
    currency: string;
    timezone: string;
    snippet_key: string;
    is_active: boolean;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User | null;
    };
    tenant: Tenant | null;
    currentStore: Store | null;
    onboarding: { completed: boolean } | null;
    flash: {
        success?: string;
        error?: string;
        webhook_secret?: string;
    };
    impersonator: { id: number; name: string; email: string } | null;
    locale: string;
    supported_locales: string[];
};
