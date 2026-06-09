import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ScratchCardConfig, ScratchPrize } from '@/types';

import { ScratchCardPreview } from './scratch-card-preview';

interface RewardOption {
    id: number;
    name: string;
    type: string;
}

interface Props {
    config: ScratchCardConfig;
    setConfig: (next: ScratchCardConfig) => void;
    rewards: RewardOption[];
    errors: Partial<Record<string, string>>;
}

const palette = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#a855f7', '#ec4899', '#64748b'];

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export function ScratchCardEditor({ config, setConfig, rewards, errors }: Props) {
    const prizes = config.prizes ?? [];
    const totalWeight = prizes.reduce((sum, p) => sum + Math.max(0, Number(p.weight) || 0), 0);

    const updatePrize = (index: number, patch: Partial<ScratchPrize>) => {
        const next = prizes.map((p, i) => (i === index ? { ...p, ...patch } : p));
        setConfig({ ...config, prizes: next });
    };

    const addPrize = () => {
        const color = palette[prizes.length % palette.length];
        const next: ScratchPrize = {
            label: 'New prize',
            reward_id: null,
            weight: 10,
            color,
            is_winning: false,
        };
        setConfig({ ...config, prizes: [...prizes, next] });
    };

    const removePrize = (index: number) => {
        setConfig({ ...config, prizes: prizes.filter((_, i) => i !== index) });
    };

    return (
        <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Prizes</CardTitle>
                        <CardDescription>
                            Probability is weight ÷ total. Total weight: {totalWeight}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {prizes.map((prize, i) => {
                            const probability = totalWeight > 0
                                ? ((Math.max(0, Number(prize.weight) || 0) / totalWeight) * 100).toFixed(1)
                                : '0.0';
                            return (
                                <div key={i} className="rounded-md border border-border p-3">
                                    <div className="mb-2 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="h-4 w-4 rounded-sm border border-border" style={{ background: prize.color }} />
                                            <span className="text-xs text-muted-foreground">Prize {i + 1} · {probability}%</span>
                                        </div>
                                        <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => removePrize(i)}>
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-12">
                                        <div className="sm:col-span-5">
                                            <Label className="text-xs">Label</Label>
                                            <Input value={prize.label} onChange={(e) => updatePrize(i, { label: e.target.value })} className="h-8 text-xs" />
                                            {errors[`config.prizes.${i}.label`] ? (
                                                <p className="mt-1 text-xs text-destructive">{errors[`config.prizes.${i}.label`]}</p>
                                            ) : null}
                                        </div>
                                        <div className="sm:col-span-2">
                                            <Label className="text-xs">Weight</Label>
                                            <Input
                                                type="number"
                                                min={1}
                                                value={prize.weight}
                                                onChange={(e) => updatePrize(i, { weight: Number(e.target.value) || 0 })}
                                                className="h-8 text-xs"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <Label className="text-xs">Color</Label>
                                            <input
                                                type="color"
                                                value={prize.color}
                                                onChange={(e) => updatePrize(i, { color: e.target.value })}
                                                className="h-8 w-full cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                                            />
                                        </div>
                                        <div className="sm:col-span-3">
                                            <Label className="text-xs">Reward</Label>
                                            <select
                                                className={selectClass}
                                                value={prize.reward_id ?? ''}
                                                onChange={(e) => {
                                                    const id = e.target.value === '' ? null : Number(e.target.value);
                                                    updatePrize(i, { reward_id: id, is_winning: id !== null });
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
                        <Button type="button" variant="outline" size="sm" onClick={addPrize} disabled={prizes.length >= 12}>
                            <Plus className="h-4 w-4" /> Add prize
                        </Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Foil & copy</CardTitle>
                        <CardDescription>How the card looks before being scratched.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <Label>Cover label</Label>
                            <Input value={config.cover_label ?? ''} onChange={(e) => setConfig({ ...config, cover_label: e.target.value })} />
                        </div>
                        <div>
                            <Label>Cover color</Label>
                            <input
                                type="color"
                                value={config.cover_color ?? '#94a3b8'}
                                onChange={(e) => setConfig({ ...config, cover_color: e.target.value })}
                                className="h-9 w-full cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                            />
                        </div>
                        <div>
                            <Label>Auto-reveal threshold (%)</Label>
                            <Input
                                type="number"
                                min={10}
                                max={95}
                                value={config.reveal_threshold ?? 55}
                                onChange={(e) => setConfig({ ...config, reveal_threshold: Number(e.target.value) || 55 })}
                            />
                        </div>
                        <div>
                            <Label>Reveal button label</Label>
                            <Input value={config.reveal_button_label ?? ''} onChange={(e) => setConfig({ ...config, reveal_button_label: e.target.value })} />
                        </div>
                        <div className="sm:col-span-2">
                            <Label>Intro title</Label>
                            <Input value={config.intro_title ?? ''} onChange={(e) => setConfig({ ...config, intro_title: e.target.value })} />
                        </div>
                        <div className="sm:col-span-2">
                            <Label>Intro description</Label>
                            <Textarea rows={2} value={config.intro_description ?? ''} onChange={(e) => setConfig({ ...config, intro_description: e.target.value })} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Preview</CardTitle>
                        <CardDescription>Drag to scratch.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        <ScratchCardPreview
                            prizes={prizes}
                            coverColor={config.cover_color ?? '#94a3b8'}
                            coverLabel={config.cover_label ?? 'Scratch to reveal'}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
