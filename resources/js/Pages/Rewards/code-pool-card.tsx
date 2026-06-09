import { router, useForm } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

interface PoolCode {
    id: number;
    code: string;
    created_at: string | null;
}

interface CodePoolCardProps {
    rewardId: number;
    available: number;
    assigned: number;
    recent: PoolCode[];
}

export function CodePoolCard({ rewardId, available, assigned, recent }: CodePoolCardProps) {
    const { data, setData, post, processing, errors, reset } = useForm<{ codes: string }>({ codes: '' });
    const [showAll, setShowAll] = useState(false);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('rewards.codes.store', { reward: rewardId }), {
            preserveScroll: true,
            onSuccess: () => reset('codes'),
        });
    };

    const remove = (id: number) => {
        router.delete(route('rewards.codes.destroy', { reward: rewardId, code: id }), {
            preserveScroll: true,
        });
    };

    const visible = showAll ? recent : recent.slice(0, 5);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">Code pool</CardTitle>
                <CardDescription>
                    Paste discount codes you created in your e-commerce store. Tesabar will hand out one code per winner.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <Stat label="Available" value={available} tone={available === 0 ? 'warn' : 'ok'} />
                    <Stat label="Assigned" value={assigned} tone="muted" />
                </div>

                <form onSubmit={submit} className="space-y-2">
                    <label className="text-xs text-muted-foreground">
                        Add codes (one per line, or separated by comma/space)
                    </label>
                    <Textarea
                        value={data.codes}
                        onChange={(e) => setData('codes', e.target.value)}
                        rows={5}
                        placeholder={'WIN-ABC123\nWIN-DEF456\nSUMMER-XYZ'}
                        className="font-mono text-xs"
                    />
                    {errors.codes && <p className="text-xs text-destructive">{errors.codes}</p>}
                    <div className="flex justify-end">
                        <Button type="submit" size="sm" disabled={processing || data.codes.trim() === ''}>
                            {processing ? 'Importing…' : 'Import codes'}
                        </Button>
                    </div>
                </form>

                {recent.length > 0 && (
                    <div className="rounded-md border border-border bg-muted/20">
                        <div className="border-b border-border px-3 py-2 text-xs font-medium text-muted-foreground">
                            Available codes (latest)
                        </div>
                        <ul className="divide-y divide-border">
                            {visible.map((c) => (
                                <li key={c.id} className="flex items-center justify-between px-3 py-2 text-xs">
                                    <code className="font-mono">{c.code}</code>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6"
                                        onClick={() => remove(c.id)}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                        {recent.length > 5 && (
                            <button
                                type="button"
                                onClick={() => setShowAll((v) => !v)}
                                className="w-full border-t border-border px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
                            >
                                {showAll ? 'Show less' : `Show all (${recent.length})`}
                            </button>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: 'ok' | 'warn' | 'muted' }) {
    const toneClass =
        tone === 'warn' ? 'text-amber-400' : tone === 'ok' ? 'text-emerald-400' : 'text-muted-foreground';
    return (
        <div className="rounded-md border border-border bg-muted/20 px-3 py-2">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-lg font-semibold ${toneClass}`}>{value}</p>
        </div>
    );
}
