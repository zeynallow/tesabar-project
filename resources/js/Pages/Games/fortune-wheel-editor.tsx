import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FortuneWheelConfig, WheelSlice } from '@/types';

import { WheelPreview } from './wheel-preview';

interface RewardOption {
    id: number;
    name: string;
    type: string;
}

interface Props {
    config: FortuneWheelConfig;
    setConfig: (next: FortuneWheelConfig) => void;
    rewards: RewardOption[];
    errors: Partial<Record<string, string>>;
}

const palette = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#a855f7', '#ec4899', '#64748b'];

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export function FortuneWheelEditor({ config, setConfig, rewards, errors }: Props) {
    const slices = config.slices ?? [];
    const totalWeight = slices.reduce((sum, s) => sum + Math.max(0, Number(s.weight) || 0), 0);

    const updateSlice = (index: number, patch: Partial<WheelSlice>) => {
        const next = slices.map((s, i) => (i === index ? { ...s, ...patch } : s));
        setConfig({ ...config, slices: next });
    };

    const addSlice = () => {
        const color = palette[slices.length % palette.length];
        const next: WheelSlice = {
            label: 'New slice',
            reward_id: null,
            weight: 10,
            color,
            is_winning: false,
        };
        setConfig({ ...config, slices: [...slices, next] });
    };

    const removeSlice = (index: number) => {
        setConfig({ ...config, slices: slices.filter((_, i) => i !== index) });
    };

    return (
        <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Slices</CardTitle>
                        <CardDescription>
                            Probability is weight ÷ total. Total weight: {totalWeight}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {slices.map((slice, i) => {
                            const probability = totalWeight > 0
                                ? ((Math.max(0, Number(slice.weight) || 0) / totalWeight) * 100).toFixed(1)
                                : '0.0';
                            return (
                                <div key={i} className="rounded-md border border-border p-3">
                                    <div className="mb-2 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="h-4 w-4 rounded-sm border border-border" style={{ background: slice.color }} />
                                            <span className="text-xs text-muted-foreground">Slice {i + 1} · {probability}%</span>
                                        </div>
                                        <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeSlice(i)}>
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-12">
                                        <div className="sm:col-span-5">
                                            <Label className="text-xs">Label</Label>
                                            <Input value={slice.label} onChange={(e) => updateSlice(i, { label: e.target.value })} className="h-8 text-xs" />
                                            {errors[`config.slices.${i}.label`] ? (
                                                <p className="mt-1 text-xs text-destructive">{errors[`config.slices.${i}.label`]}</p>
                                            ) : null}
                                        </div>
                                        <div className="sm:col-span-2">
                                            <Label className="text-xs">Weight</Label>
                                            <Input
                                                type="number"
                                                min={1}
                                                value={slice.weight}
                                                onChange={(e) => updateSlice(i, { weight: Number(e.target.value) || 0 })}
                                                className="h-8 text-xs"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <Label className="text-xs">Color</Label>
                                            <input
                                                type="color"
                                                value={slice.color}
                                                onChange={(e) => updateSlice(i, { color: e.target.value })}
                                                className="h-8 w-full cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                                            />
                                        </div>
                                        <div className="sm:col-span-3">
                                            <Label className="text-xs">Reward</Label>
                                            <select
                                                className={selectClass}
                                                value={slice.reward_id ?? ''}
                                                onChange={(e) => {
                                                    const id = e.target.value === '' ? null : Number(e.target.value);
                                                    updateSlice(i, { reward_id: id, is_winning: id !== null });
                                                }}
                                            >
                                                <option value="">None (no win)</option>
                                                {rewards.map((r) => (
                                                    <option key={r.id} value={r.id}>{r.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <Button type="button" variant="outline" size="sm" onClick={addSlice} disabled={slices.length >= 12}>
                            <Plus className="h-4 w-4" /> Add slice
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Copy</CardTitle>
                        <CardDescription>Text shown to visitors inside the widget.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div>
                            <Label>Intro title</Label>
                            <Input value={config.intro_title ?? ''} onChange={(e) => setConfig({ ...config, intro_title: e.target.value })} />
                        </div>
                        <div>
                            <Label>Intro description</Label>
                            <Textarea rows={2} value={config.intro_description ?? ''} onChange={(e) => setConfig({ ...config, intro_description: e.target.value })} />
                        </div>
                        <div>
                            <Label>Spin button label</Label>
                            <Input value={config.spin_button_label ?? ''} onChange={(e) => setConfig({ ...config, spin_button_label: e.target.value })} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Preview</CardTitle>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        <WheelPreview slices={slices} size={260} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
