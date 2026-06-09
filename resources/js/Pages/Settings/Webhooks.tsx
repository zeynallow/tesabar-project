import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Copy, KeyRound, Plus, Send, Trash2 } from 'lucide-react';
import { FormEventHandler, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps } from '@/types';

import { SettingsNav } from './settings-nav';

type WebhookRow = {
    id: number;
    name: string;
    url: string;
    events: string[];
    is_active: boolean;
    last_delivered_at: string | null;
    failure_count: number;
    created_at: string | null;
};

type DeliveryRow = {
    id: number;
    webhook_id: number;
    event: string;
    status: 'pending' | 'delivered' | 'failed';
    response_code: number | null;
    attempts: number;
    delivered_at: string | null;
    created_at: string | null;
};

type WebhooksPageProps = {
    webhooks: WebhookRow[];
    deliveries: DeliveryRow[];
    events: string[];
} & Record<string, unknown>;

const STATUS_TONE: Record<DeliveryRow['status'], string> = {
    pending: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    delivered: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    failed: 'bg-red-500/10 text-red-300 border-red-500/30',
};

function formatDate(value: string | null): string {
    if (!value) return '—';
    const d = new Date(value);
    return d.toLocaleString();
}

export default function WebhooksSettings() {
    const { props } = usePage<PageProps<WebhooksPageProps>>();
    const { webhooks, deliveries, events } = props;
    const flash = props.flash;
    const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
    const [editing, setEditing] = useState<WebhookRow | null>(null);

    useEffect(() => {
        if (flash.webhook_secret) setRevealedSecret(flash.webhook_secret);
    }, [flash.webhook_secret]);

    const initial = (w: WebhookRow | null) => ({
        name: w?.name ?? '',
        url: w?.url ?? '',
        events: w?.events ?? events,
        is_active: w?.is_active ?? true,
    });

    const form = useForm(initial(editing));

    useEffect(() => {
        form.setData(initial(editing));
        form.clearErrors();
    }, [editing?.id]);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (editing) {
            form.patch(route('settings.webhooks.update', { webhook: editing.id }), {
                preserveScroll: true,
                onSuccess: () => setEditing(null),
            });
        } else {
            form.post(route('settings.webhooks.store'), {
                preserveScroll: true,
                onSuccess: () => form.reset(),
            });
        }
    };

    const toggleEvent = (ev: string) => {
        const next = form.data.events.includes(ev)
            ? form.data.events.filter((e) => e !== ev)
            : [...form.data.events, ev];
        form.setData('events', next);
    };

    const remove = (w: WebhookRow) => {
        if (!confirm(`Delete webhook "${w.name}"?`)) return;
        router.delete(route('settings.webhooks.destroy', { webhook: w.id }), { preserveScroll: true });
    };

    const sendTest = (w: WebhookRow) => {
        router.post(route('settings.webhooks.test', { webhook: w.id }), {}, { preserveScroll: true });
    };

    const rotate = (w: WebhookRow) => {
        if (!confirm('Rotate signing secret? The current secret will stop working immediately.')) return;
        router.post(route('settings.webhooks.rotate-secret', { webhook: w.id }), {}, { preserveScroll: true });
    };

    const copySecret = async () => {
        if (!revealedSecret) return;
        await navigator.clipboard.writeText(revealedSecret);
    };

    return (
        <DashboardLayout
            title="Webhooks"
            description="Receive real-time events when rewards are won or coupons are used."
        >
            <Head title="Webhooks" />
            <SettingsNav current="webhooks" />

            {flash.success ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {flash.success}
                </div>
            ) : null}

            {revealedSecret ? (
                <Card className="mb-4 border-amber-500/30 bg-amber-500/5">
                    <CardHeader>
                        <CardTitle className="text-sm">Signing secret</CardTitle>
                        <CardDescription>
                            Store this now. We will not show it again. Use it to verify the{' '}
                            <code className="rounded bg-muted/50 px-1 py-0.5 text-[11px]">X-Tesabar-Signature</code> header.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center gap-2">
                        <code className="flex-1 truncate rounded-md border border-border bg-background px-2 py-1.5 font-mono text-xs">
                            {revealedSecret}
                        </code>
                        <Button type="button" variant="outline" size="sm" onClick={copySecret}>
                            <Copy className="h-3.5 w-3.5" /> Copy
                        </Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setRevealedSecret(null)}>
                            Dismiss
                        </Button>
                    </CardContent>
                </Card>
            ) : null}

            <div className="grid gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <div>
                            <CardTitle className="text-base">Endpoints</CardTitle>
                            <CardDescription>HTTPS URLs that receive event payloads.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {webhooks.length === 0 ? (
                            <p className="py-6 text-center text-xs text-muted-foreground">
                                No webhooks yet. Create one to start receiving events.
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {webhooks.map((w) => (
                                    <li
                                        key={w.id}
                                        className={cn(
                                            'rounded-md border border-border p-3',
                                            editing?.id === w.id && 'border-foreground/30 bg-muted/30',
                                        )}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-medium">{w.name}</span>
                                                    {w.is_active ? (
                                                        <Badge variant="outline" className="border-emerald-500/30 text-emerald-300">
                                                            Active
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="text-muted-foreground">
                                                            Paused
                                                        </Badge>
                                                    )}
                                                    {w.failure_count > 0 ? (
                                                        <Badge variant="outline" className="border-red-500/30 text-red-300">
                                                            {w.failure_count} fail
                                                        </Badge>
                                                    ) : null}
                                                </div>
                                                <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">{w.url}</p>
                                                <div className="mt-1.5 flex flex-wrap gap-1">
                                                    {w.events.map((ev) => (
                                                        <Badge key={ev} variant="outline" className="text-[10px]">
                                                            {ev}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-1">
                                                <Button type="button" variant="ghost" size="sm" onClick={() => sendTest(w)}>
                                                    <Send className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button type="button" variant="ghost" size="sm" onClick={() => rotate(w)}>
                                                    <KeyRound className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(w)}>
                                                    Edit
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-destructive hover:text-destructive"
                                                    onClick={() => remove(w)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                        <p className="mt-1.5 text-[11px] text-muted-foreground">
                                            Last delivery: {formatDate(w.last_delivered_at)}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">{editing ? 'Edit endpoint' : 'New endpoint'}</CardTitle>
                        <CardDescription>
                            {editing ? 'Update URL and subscribed events.' : 'POST events to your server.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-3">
                            <div className="space-y-1">
                                <Label htmlFor="wh-name">Name</Label>
                                <Input
                                    id="wh-name"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    placeholder="Production"
                                />
                                {form.errors.name ? (
                                    <p className="text-[11px] text-red-400">{form.errors.name}</p>
                                ) : null}
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="wh-url">URL</Label>
                                <Input
                                    id="wh-url"
                                    value={form.data.url}
                                    onChange={(e) => form.setData('url', e.target.value)}
                                    placeholder="https://api.yourshop.com/tesabar/webhook"
                                />
                                {form.errors.url ? (
                                    <p className="text-[11px] text-red-400">{form.errors.url}</p>
                                ) : null}
                            </div>
                            <div className="space-y-1.5">
                                <Label>Events</Label>
                                <div className="space-y-1">
                                    {events.map((ev) => (
                                        <label
                                            key={ev}
                                            className="flex items-center gap-2 rounded-md border border-border px-2 py-1.5 text-xs"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={form.data.events.includes(ev)}
                                                onChange={() => toggleEvent(ev)}
                                                className="h-3.5 w-3.5"
                                            />
                                            <code className="font-mono">{ev}</code>
                                        </label>
                                    ))}
                                </div>
                                {form.errors.events ? (
                                    <p className="text-[11px] text-red-400">{form.errors.events}</p>
                                ) : null}
                            </div>
                            <label className="flex items-center gap-2 text-xs">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_active}
                                    onChange={(e) => form.setData('is_active', e.target.checked)}
                                    className="h-3.5 w-3.5"
                                />
                                Active
                            </label>
                            <div className="flex gap-2 pt-1">
                                <Button type="submit" disabled={form.processing}>
                                    {editing ? 'Save changes' : (
                                        <>
                                            <Plus className="h-3.5 w-3.5" /> Create
                                        </>
                                    )}
                                </Button>
                                {editing ? (
                                    <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                                        Cancel
                                    </Button>
                                ) : null}
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>

            <Card className="mt-4">
                <CardHeader>
                    <CardTitle className="text-base">Recent deliveries</CardTitle>
                    <CardDescription>Last 50 delivery attempts across all endpoints.</CardDescription>
                </CardHeader>
                <CardContent>
                    {deliveries.length === 0 ? (
                        <p className="py-6 text-center text-xs text-muted-foreground">No deliveries yet.</p>
                    ) : (
                        <table className="w-full text-xs">
                            <thead className="text-left text-muted-foreground">
                                <tr className="border-b border-border">
                                    <th className="px-2 py-2 font-medium">Event</th>
                                    <th className="px-2 py-2 font-medium">Status</th>
                                    <th className="px-2 py-2 font-medium">Code</th>
                                    <th className="px-2 py-2 font-medium">Attempts</th>
                                    <th className="px-2 py-2 font-medium">Created</th>
                                </tr>
                            </thead>
                            <tbody>
                                {deliveries.map((d) => (
                                    <tr key={d.id} className="border-b border-border last:border-0">
                                        <td className="px-2 py-2 font-mono text-[11px]">{d.event}</td>
                                        <td className="px-2 py-2">
                                            <Badge variant="outline" className={cn('font-normal', STATUS_TONE[d.status])}>
                                                {d.status}
                                            </Badge>
                                        </td>
                                        <td className="px-2 py-2 font-mono text-[11px] text-muted-foreground">
                                            {d.response_code ?? '—'}
                                        </td>
                                        <td className="px-2 py-2 text-muted-foreground">{d.attempts}</td>
                                        <td className="px-2 py-2 text-[11px] text-muted-foreground">
                                            {formatDate(d.created_at)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </CardContent>
            </Card>
        </DashboardLayout>
    );
}
