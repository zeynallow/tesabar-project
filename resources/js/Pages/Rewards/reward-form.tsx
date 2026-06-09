import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RewardType, RewardTypeOption } from '@/types';
import { ReactNode } from 'react';

export type RewardConfigValue = string | number | boolean | null;
export type RewardConfig = Record<string, RewardConfigValue>;

export interface RewardFormData {
    name: string;
    type: RewardType;
    config: RewardConfig;
    usage_limit: number | null;
    per_user_limit: number | null;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
}

interface Props {
    data: RewardFormData;
    setData: <K extends keyof RewardFormData>(key: K, value: RewardFormData[K]) => void;
    setConfig: (key: string, value: RewardConfigValue) => void;
    errors: Partial<Record<string, string>>;
    types: RewardTypeOption[];
    defaults: Record<RewardType, RewardConfig>;
}

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export function RewardForm({ data, setData, setConfig, errors, types, defaults }: Props) {
    const cfg = (key: string): string | number => {
        const v = data.config?.[key];
        return v === null || v === undefined || typeof v === 'boolean' ? '' : v;
    };

    const onTypeChange = (value: RewardType) => {
        setData('type', value);
        setData('config', { ...(defaults[value] ?? {}) });
    };

    return (
        <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Reward basics</CardTitle>
                        <CardDescription>Internal name and reward type.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Field label="Name" error={errors.name}>
                            <Input value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="10% off welcome coupon" />
                        </Field>
                        <Field label="Reward type" error={errors.type}>
                            <select className={selectClass} value={data.type} onChange={(e) => onTypeChange(e.target.value as RewardType)}>
                                {types.map((t) => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                            </select>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {types.find((t) => t.value === data.type)?.description}
                            </p>
                        </Field>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Configuration</CardTitle>
                        <CardDescription>Fields specific to the selected reward type.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        <ConfigFields type={data.type} cfg={cfg} setConfig={setConfig} errors={errors} />
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Availability</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Field label="Total usage limit" hint="Leave empty for unlimited." error={errors.usage_limit}>
                            <Input
                                type="number"
                                min={1}
                                value={data.usage_limit ?? ''}
                                onChange={(e) => setData('usage_limit', e.target.value === '' ? null : Number(e.target.value))}
                            />
                        </Field>
                        <Field label="Per-user limit" hint="How many times one visitor can win this." error={errors.per_user_limit}>
                            <Input
                                type="number"
                                min={1}
                                value={data.per_user_limit ?? ''}
                                onChange={(e) => setData('per_user_limit', e.target.value === '' ? null : Number(e.target.value))}
                            />
                        </Field>
                        <Field label="Starts at" error={errors.starts_at}>
                            <Input type="datetime-local" value={data.starts_at ?? ''} onChange={(e) => setData('starts_at', e.target.value || null)} />
                        </Field>
                        <Field label="Ends at" error={errors.ends_at}>
                            <Input type="datetime-local" value={data.ends_at ?? ''} onChange={(e) => setData('ends_at', e.target.value || null)} />
                        </Field>
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={data.is_active}
                                onChange={(e) => setData('is_active', e.target.checked)}
                                className="h-4 w-4 rounded border-input"
                            />
                            Active
                        </label>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            {children}
            {hint && !error ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
    );
}

interface ConfigFieldsProps {
    type: RewardType;
    cfg: (key: string) => string | number;
    setConfig: (key: string, value: RewardConfigValue) => void;
    errors: Partial<Record<string, string>>;
}

function ConfigFields({ type, cfg, setConfig, errors }: ConfigFieldsProps) {
    const err = (k: string) => errors[`config.${k}`];
    const num = (k: string, value: string) => setConfig(k, value === '' ? null : Number(value));

    if (type === 'coupon') {
        const source = String(cfg('code_source') || 'generated');
        return (
            <>
                <Field label="Discount type" error={err('discount_type')}>
                    <select className={selectClass} value={String(cfg('discount_type'))} onChange={(e) => setConfig('discount_type', e.target.value)}>
                        <option value="percentage">Percentage</option>
                        <option value="fixed">Fixed amount</option>
                    </select>
                </Field>
                <Field label="Amount" error={err('amount')}>
                    <Input type="number" step="0.01" min={0} value={cfg('amount')} onChange={(e) => num('amount', e.target.value)} />
                </Field>
                <Field
                    label="Code source"
                    hint="Use 'Generated' for tracking only, or 'Pool' to hand out codes you imported from your store."
                    error={err('code_source')}
                >
                    <select className={selectClass} value={source} onChange={(e) => setConfig('code_source', e.target.value)}>
                        <option value="generated">Generated (random)</option>
                        <option value="pool">Pool (imported from your store)</option>
                    </select>
                </Field>
                {source === 'generated' && (
                    <Field label="Code prefix" hint="Used as prefix for generated codes (A–Z, 0–9)." error={err('code_prefix')}>
                        <Input value={cfg('code_prefix')} onChange={(e) => setConfig('code_prefix', e.target.value.toUpperCase())} />
                    </Field>
                )}
                <Field label="Min order amount" error={err('min_order_amount')}>
                    <Input type="number" step="0.01" min={0} value={cfg('min_order_amount')} onChange={(e) => num('min_order_amount', e.target.value)} />
                </Field>
                <Field label="Max discount" error={err('max_discount')}>
                    <Input type="number" step="0.01" min={0} value={cfg('max_discount')} onChange={(e) => num('max_discount', e.target.value)} />
                </Field>
                <Field label="Expires after (days)" error={err('expires_in_days')}>
                    <Input type="number" min={1} value={cfg('expires_in_days')} onChange={(e) => num('expires_in_days', e.target.value)} />
                </Field>
            </>
        );
    }

    if (type === 'free_shipping') {
        return (
            <>
                <Field label="Min order amount" error={err('min_order_amount')}>
                    <Input type="number" step="0.01" min={0} value={cfg('min_order_amount')} onChange={(e) => num('min_order_amount', e.target.value)} />
                </Field>
                <Field label="Expires after (days)" error={err('expires_in_days')}>
                    <Input type="number" min={1} value={cfg('expires_in_days')} onChange={(e) => num('expires_in_days', e.target.value)} />
                </Field>
            </>
        );
    }

    if (type === 'gift_product') {
        return (
            <>
                <Field label="Product SKU" error={err('product_sku')}>
                    <Input value={cfg('product_sku')} onChange={(e) => setConfig('product_sku', e.target.value)} />
                </Field>
                <Field label="Product name" error={err('product_name')}>
                    <Input value={cfg('product_name')} onChange={(e) => setConfig('product_name', e.target.value)} />
                </Field>
                <Field label="Expires after (days)" error={err('expires_in_days')}>
                    <Input type="number" min={1} value={cfg('expires_in_days')} onChange={(e) => num('expires_in_days', e.target.value)} />
                </Field>
            </>
        );
    }

    if (type === 'cashback') {
        return (
            <>
                <Field label="Amount" error={err('amount')}>
                    <Input type="number" step="0.01" min={0} value={cfg('amount')} onChange={(e) => num('amount', e.target.value)} />
                </Field>
                <Field label="Min order amount" error={err('min_order_amount')}>
                    <Input type="number" step="0.01" min={0} value={cfg('min_order_amount')} onChange={(e) => num('min_order_amount', e.target.value)} />
                </Field>
                <Field label="Expires after (days)" error={err('expires_in_days')}>
                    <Input type="number" min={1} value={cfg('expires_in_days')} onChange={(e) => num('expires_in_days', e.target.value)} />
                </Field>
            </>
        );
    }

    if (type === 'points') {
        return (
            <Field label="Points amount" error={err('amount')}>
                <Input type="number" min={1} value={cfg('amount')} onChange={(e) => num('amount', e.target.value)} />
            </Field>
        );
    }

    if (type === 'external_url') {
        return (
            <>
                <Field label="URL" error={err('url')}>
                    <Input value={cfg('url')} onChange={(e) => setConfig('url', e.target.value)} placeholder="https://" />
                </Field>
                <Field label="Button label" error={err('button_label')}>
                    <Input value={cfg('button_label')} onChange={(e) => setConfig('button_label', e.target.value)} />
                </Field>
            </>
        );
    }

    return <p className="text-sm text-muted-foreground">No configuration required.</p>;
}
