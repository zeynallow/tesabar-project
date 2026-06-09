import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CampaignFieldValue, CampaignTriggerPayload, CampaignTriggerType, DictOption } from '@/types';

type ConfigPatch = Record<string, CampaignFieldValue>;

interface Props {
    triggers: CampaignTriggerPayload[];
    onChange: (triggers: CampaignTriggerPayload[]) => void;
    triggerTypes: DictOption[];
    errors: Partial<Record<string, string>>;
}

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

const defaultConfig = (type: CampaignTriggerType): ConfigPatch => {
    if (type === 'delay') return { seconds: 10 };
    return {};
};

export function TriggersEditor({ triggers, onChange, triggerTypes, errors }: Props) {
    const update = (index: number, patch: Partial<CampaignTriggerPayload>) => {
        onChange(triggers.map((t, i) => (i === index ? { ...t, ...patch } : t)));
    };

    const updateConfig = (index: number, patch: ConfigPatch) => {
        onChange(
            triggers.map((t, i) => (i === index ? { ...t, config: { ...t.config, ...patch } } : t)),
        );
    };

    const add = () => {
        onChange([...triggers, { trigger_type: 'page_load', config: defaultConfig('page_load') }]);
    };

    const remove = (index: number) => onChange(triggers.filter((_, i) => i !== index));

    const changeType = (index: number, type: CampaignTriggerType) => {
        update(index, { trigger_type: type, config: defaultConfig(type) });
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                    <CardTitle className="text-base">Triggers</CardTitle>
                    <CardDescription>At least one trigger is required to fire the campaign.</CardDescription>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={add}>
                    <Plus className="h-4 w-4" />
                    Add trigger
                </Button>
            </CardHeader>
            <CardContent className="space-y-3">
                {errors.triggers ? <p className="text-xs text-destructive">{errors.triggers}</p> : null}
                {triggers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No triggers configured.</p>
                ) : (
                    triggers.map((trigger, index) => (
                        <div key={index} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-12">
                            <div className="sm:col-span-5">
                                <select
                                    className={selectClass}
                                    value={trigger.trigger_type}
                                    onChange={(e) => changeType(index, e.target.value as CampaignTriggerType)}
                                >
                                    {triggerTypes.map((t) => (
                                        <option key={t.value} value={t.value}>{t.label}</option>
                                    ))}
                                </select>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {triggerTypes.find((t) => t.value === trigger.trigger_type)?.description}
                                </p>
                            </div>
                            <div className="sm:col-span-6">
                                <TriggerConfigInput trigger={trigger} onChange={(patch) => updateConfig(index, patch)} />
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

function TriggerConfigInput({
    trigger,
    onChange,
}: {
    trigger: CampaignTriggerPayload;
    onChange: (patch: ConfigPatch) => void;
}) {
    if (trigger.trigger_type === 'delay') {
        return (
            <div className="flex items-center gap-2">
                <Input
                    type="number"
                    min={1}
                    value={Number(trigger.config.seconds ?? 10)}
                    onChange={(e) => onChange({ seconds: Number(e.target.value) })}
                    className="w-24"
                />
                <span className="text-xs text-muted-foreground">seconds</span>
            </div>
        );
    }
    return <p className="text-xs text-muted-foreground">No additional config.</p>;
}
