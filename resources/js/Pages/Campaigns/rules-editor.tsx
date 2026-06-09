import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CampaignFieldValue, CampaignRulePayload, CampaignRuleType, DictOption } from '@/types';

type ValuePatch = Record<string, CampaignFieldValue>;

interface Props {
    rules: CampaignRulePayload[];
    onChange: (rules: CampaignRulePayload[]) => void;
    ruleTypes: DictOption[];
    operators: string[];
    errors: Partial<Record<string, string>>;
}

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

const AUDIENCE_OPTIONS = ['new', 'returning'];
const DEVICE_OPTIONS = ['desktop', 'mobile', 'tablet'];

const operatorsForType = (type: CampaignRuleType): string[] => {
    switch (type) {
        case 'audience':
        case 'device':
        case 'geo':
            return ['in', 'not_in'];
        case 'page_url':
            return ['contains', 'not_contains', 'equals', 'regex'];
        case 'cart_value':
            return ['gte', 'lte', 'equals'];
        case 'first_visit':
            return ['equals'];
        default:
            return ['equals'];
    }
};

const defaultValue = (type: CampaignRuleType): ValuePatch => {
    switch (type) {
        case 'audience':
            return { values: ['new'] };
        case 'device':
            return { values: ['desktop'] };
        case 'geo':
            return { values: [] };
        case 'page_url':
            return { pattern: '' };
        case 'cart_value':
            return { amount: 0 };
        case 'first_visit':
            return { enabled: true };
        default:
            return {};
    }
};

const defaultOperator = (type: CampaignRuleType): string => operatorsForType(type)[0] ?? 'equals';

export function RulesEditor({ rules, onChange, ruleTypes, errors }: Props) {
    const update = (index: number, patch: Partial<CampaignRulePayload>) => {
        const next = rules.map((r, i) => (i === index ? { ...r, ...patch } : r));
        onChange(next);
    };

    const updateValue = (index: number, patch: ValuePatch) => {
        const next = rules.map((r, i) => (i === index ? { ...r, value: { ...r.value, ...patch } } : r));
        onChange(next);
    };

    const add = () => {
        onChange([
            ...rules,
            { rule_type: 'audience', operator: defaultOperator('audience'), value: defaultValue('audience') },
        ]);
    };

    const remove = (index: number) => onChange(rules.filter((_, i) => i !== index));

    const changeType = (index: number, type: CampaignRuleType) => {
        update(index, { rule_type: type, operator: defaultOperator(type), value: defaultValue(type) });
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                    <CardTitle className="text-base">Targeting rules</CardTitle>
                    <CardDescription>All rules must match. Leave empty to target everyone.</CardDescription>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={add}>
                    <Plus className="h-4 w-4" />
                    Add rule
                </Button>
            </CardHeader>
            <CardContent className="space-y-3">
                {rules.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No rules configured.</p>
                ) : (
                    rules.map((rule, index) => (
                        <div key={index} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-12">
                            <div className="sm:col-span-3">
                                <select
                                    className={selectClass}
                                    value={rule.rule_type}
                                    onChange={(e) => changeType(index, e.target.value as CampaignRuleType)}
                                >
                                    {ruleTypes.map((t) => (
                                        <option key={t.value} value={t.value}>{t.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="sm:col-span-2">
                                <select
                                    className={selectClass}
                                    value={rule.operator}
                                    onChange={(e) => update(index, { operator: e.target.value })}
                                >
                                    {operatorsForType(rule.rule_type).map((op) => (
                                        <option key={op} value={op}>{op.replace('_', ' ')}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="sm:col-span-6">
                                <RuleValueInput rule={rule} onChange={(patch) => updateValue(index, patch)} />
                                {errors[`rules.${index}.value`] ? (
                                    <p className="mt-1 text-xs text-destructive">{errors[`rules.${index}.value`]}</p>
                                ) : null}
                            </div>
                            <div className="flex items-start justify-end sm:col-span-1">
                                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => remove(index)}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        </div>
                    ))
                )}
            </CardContent>
        </Card>
    );
}

interface RuleValueInputProps {
    rule: CampaignRulePayload;
    onChange: (patch: ValuePatch) => void;
}

function RuleValueInput({ rule, onChange }: RuleValueInputProps) {
    if (rule.rule_type === 'audience') {
        return <CheckboxGroup options={AUDIENCE_OPTIONS} selected={asStringArray(rule.value.values)} onToggle={(values) => onChange({ values })} />;
    }
    if (rule.rule_type === 'device') {
        return <CheckboxGroup options={DEVICE_OPTIONS} selected={asStringArray(rule.value.values)} onToggle={(values) => onChange({ values })} />;
    }
    if (rule.rule_type === 'geo') {
        const csv = asStringArray(rule.value.values).join(', ');
        return (
            <Input
                value={csv}
                placeholder="US, GB, DE"
                onChange={(e) =>
                    onChange({ values: e.target.value.split(',').map((v) => v.trim().toUpperCase()).filter(Boolean) })
                }
            />
        );
    }
    if (rule.rule_type === 'page_url') {
        return (
            <Input
                value={String(rule.value.pattern ?? '')}
                placeholder="/checkout"
                onChange={(e) => onChange({ pattern: e.target.value })}
            />
        );
    }
    if (rule.rule_type === 'cart_value') {
        return (
            <Input
                type="number"
                step="0.01"
                min={0}
                value={Number(rule.value.amount ?? 0)}
                onChange={(e) => onChange({ amount: Number(e.target.value) })}
            />
        );
    }
    if (rule.rule_type === 'first_visit') {
        return (
            <label className="flex h-9 cursor-pointer items-center gap-2 text-sm">
                <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input"
                    checked={Boolean(rule.value.enabled ?? true)}
                    onChange={(e) => onChange({ enabled: e.target.checked })}
                />
                Only first visit
            </label>
        );
    }
    return null;
}

function CheckboxGroup({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (next: string[]) => void }) {
    const toggle = (value: string) => {
        const set = new Set(selected);
        if (set.has(value)) set.delete(value);
        else set.add(value);
        onToggle(Array.from(set));
    };
    return (
        <div className="flex flex-wrap items-center gap-3">
            {options.map((opt) => (
                <label key={opt} className="flex cursor-pointer items-center gap-1.5 text-sm capitalize">
                    <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-input"
                        checked={selected.includes(opt)}
                        onChange={() => toggle(opt)}
                    />
                    {opt}
                </label>
            ))}
        </div>
    );
}

function asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value.filter((v): v is string => typeof v === 'string');
}
