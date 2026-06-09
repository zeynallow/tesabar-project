import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    CampaignRulePayload,
    CampaignStatus,
    CampaignTriggerPayload,
    DictOption,
} from '@/types';
import { ReactNode } from 'react';

import { RulesEditor } from './rules-editor';
import { TriggersEditor } from './triggers-editor';

export interface CampaignFormData {
    name: string;
    slug: string;
    store_id: number | '';
    game_id: number | '';
    status: CampaignStatus;
    priority: number;
    starts_at: string | null;
    ends_at: string | null;
    participation_limit_per_user: number;
    global_participation_limit: number | null;
    rules: CampaignRulePayload[];
    triggers: CampaignTriggerPayload[];
}

export interface StoreOption {
    id: number;
    name: string;
}

export interface GameOption {
    id: number;
    name: string;
    type: string;
}

interface Props {
    data: CampaignFormData;
    setData: <K extends keyof CampaignFormData>(key: K, value: CampaignFormData[K]) => void;
    errors: Partial<Record<string, string>>;
    stores: StoreOption[];
    games: GameOption[];
    statuses: DictOption[];
    rule_types: DictOption[];
    trigger_types: DictOption[];
    rule_operators: string[];
}

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export function CampaignForm({
    data,
    setData,
    errors,
    stores,
    games,
    statuses,
    rule_types,
    trigger_types,
    rule_operators,
}: Props) {
    return (
        <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Campaign basics</CardTitle>
                        <CardDescription>Name, slug, store and game.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        <Field label="Name" error={errors.name}>
                            <Input value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="Welcome promo" />
                        </Field>
                        <Field label="Slug" hint="Lowercase letters, numbers and dashes." error={errors.slug}>
                            <Input value={data.slug} onChange={(e) => setData('slug', e.target.value)} placeholder="welcome-promo" />
                        </Field>
                        <Field label="Store" error={errors.store_id}>
                            <select
                                className={selectClass}
                                value={data.store_id}
                                onChange={(e) => setData('store_id', e.target.value === '' ? '' : Number(e.target.value))}
                            >
                                <option value="">Select store…</option>
                                {stores.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Game" error={errors.game_id}>
                            <select
                                className={selectClass}
                                value={data.game_id}
                                onChange={(e) => setData('game_id', e.target.value === '' ? '' : Number(e.target.value))}
                            >
                                <option value="">Select game…</option>
                                {games.map((g) => (
                                    <option key={g.id} value={g.id}>{g.name}</option>
                                ))}
                            </select>
                        </Field>
                    </CardContent>
                </Card>

                <RulesEditor
                    rules={data.rules}
                    onChange={(next) => setData('rules', next)}
                    ruleTypes={rule_types}
                    operators={rule_operators}
                    errors={errors}
                />

                <TriggersEditor
                    triggers={data.triggers}
                    onChange={(next) => setData('triggers', next)}
                    triggerTypes={trigger_types}
                    errors={errors}
                />
            </div>

            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Schedule & limits</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Field label="Status" error={errors.status}>
                            <select
                                className={selectClass}
                                value={data.status}
                                onChange={(e) => setData('status', e.target.value as CampaignStatus)}
                            >
                                {statuses.map((s) => (
                                    <option key={s.value} value={s.value}>{s.label}</option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Priority" hint="Higher priority wins when multiple match." error={errors.priority}>
                            <Input
                                type="number"
                                min={0}
                                max={1000}
                                value={data.priority}
                                onChange={(e) => setData('priority', Number(e.target.value))}
                            />
                        </Field>
                        <Field label="Starts at" error={errors.starts_at}>
                            <Input
                                type="datetime-local"
                                value={data.starts_at ?? ''}
                                onChange={(e) => setData('starts_at', e.target.value || null)}
                            />
                        </Field>
                        <Field label="Ends at" error={errors.ends_at}>
                            <Input
                                type="datetime-local"
                                value={data.ends_at ?? ''}
                                onChange={(e) => setData('ends_at', e.target.value || null)}
                            />
                        </Field>
                        <Field label="Per-user limit" error={errors.participation_limit_per_user}>
                            <Input
                                type="number"
                                min={1}
                                value={data.participation_limit_per_user}
                                onChange={(e) => setData('participation_limit_per_user', Number(e.target.value))}
                            />
                        </Field>
                        <Field label="Global limit" hint="Total participations across all users." error={errors.global_participation_limit}>
                            <Input
                                type="number"
                                min={1}
                                value={data.global_participation_limit ?? ''}
                                onChange={(e) =>
                                    setData('global_participation_limit', e.target.value === '' ? null : Number(e.target.value))
                                }
                            />
                        </Field>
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
