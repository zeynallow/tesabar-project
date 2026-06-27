import { Head, router, usePage } from '@inertiajs/react';
import { Check, Clock, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { BillingCycle, PageProps, PaymentRow, Plan, Subscription } from '@/types';

import { SettingsNav } from './settings-nav';

type UsageRow = {
    key: string;
    label: string;
    used: number;
    limit: number | null;
};

type GatewayOption = {
    slug: string;
    name: string;
    mode: 'test' | 'live';
};

type PayriffStatus = 'success' | 'error' | 'cancelled' | 'processing' | null;

type BillingPageProps = {
    plans: Plan[];
    subscription: Subscription | null;
    current_plan: Plan | null;
    payments: PaymentRow[];
    usage: UsageRow[];
    can_manage: boolean;
    gateways: GatewayOption[];
    payriff_status?: PayriffStatus;
} & Record<string, unknown>;

const formatPrice = (cents: number, currency: string) =>
    cents === 0 ? 'Free' : `${(cents / 100).toFixed(2)} ${currency}`;

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString() : '—');

const statusTone: Record<string, string> = {
    active: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    trialing: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
    past_due: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    cancelled: 'bg-muted text-muted-foreground border-border',
    expired: 'bg-red-500/10 text-red-300 border-red-500/30',
};

export default function BillingSettings() {
    const { props } = usePage<PageProps<BillingPageProps>>();
    const { plans, subscription, current_plan, payments, usage, can_manage, gateways, payriff_status } = props;
    const [cycle, setCycle] = useState<BillingCycle>(subscription?.billing_cycle ?? 'monthly');
    const [pendingPlanId, setPendingPlanId] = useState<number | null>(null);
    const [selectedGateway, setSelectedGateway] = useState<string>(gateways?.[0]?.slug ?? '');

    // Track polling in local state (survives URL cleanup)
    const [polling, setPolling] = useState(payriff_status === 'processing');
    const [pollingResult, setPollingResult] = useState<'success' | 'error' | null>(null);

    // Clean ?payriff= from URL after reading it (so refresh doesn't re-show the banner)
    useEffect(() => {
        if (!payriff_status) return;
        const url = new URL(window.location.href);
        url.searchParams.delete('payriff');
        window.history.replaceState({}, '', url.toString());
    }, [payriff_status]);

    // Auto-poll every 5s while processing — stop when no pending payments remain
    useEffect(() => {
        if (!polling) return;
        const id = setInterval(() => {
            router.reload({ only: ['subscription', 'current_plan', 'payments'] });
        }, 5000);
        return () => clearInterval(id);
    }, [polling]);

    // Watch payments: stop polling once pending is gone
    useEffect(() => {
        if (!polling) return;
        const hasPending = payments.some((p) => p.status === 'pending');
        if (!hasPending) {
            setPolling(false);
            const succeeded = payments.some((p) => p.status === 'succeeded');
            setPollingResult(succeeded ? 'success' : 'error');
        }
    }, [payments]);

    const subscribe = (plan: Plan) => {
        if (!can_manage) return;
        setPendingPlanId(plan.id);
        router.post(
            route('settings.billing.subscribe'),
            { plan_id: plan.id, cycle, gateway: selectedGateway || null },
            {
                preserveScroll: true,
                onFinish: () => setPendingPlanId(null),
            },
        );
    };

    const cancel = () => {
        if (!can_manage || !subscription) return;
        if (!confirm('Cancel subscription at the end of the current period?')) return;
        router.post(route('settings.billing.cancel'), {}, { preserveScroll: true });
    };

    const resume = () => {
        if (!can_manage || !subscription) return;
        router.post(route('settings.billing.resume'), {}, { preserveScroll: true });
    };

    return (
        <DashboardLayout title="Billing" description="Manage your subscription and payment history.">
            <Head title="Billing" />
            <SettingsNav current="billing" />

            {props.flash.success ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {props.flash.success}
                </div>
            ) : null}
            {props.flash.error ? (
                <div className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                    {props.flash.error}
                </div>
            ) : null}

            {(payriff_status === 'success' || pollingResult === 'success') ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    ✓ Payment successful! Your subscription is now active.
                </div>
            ) : payriff_status === 'cancelled' ? (
                <div className="mb-4 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-400">
                    Payment was cancelled. You have not been charged.
                </div>
            ) : (payriff_status === 'error' || pollingResult === 'error') ? (
                <div className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                    Payment failed or was declined. Please try again.
                </div>
            ) : polling ? (
                <div className="mb-4 flex items-center gap-2 rounded-md border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Your payment is being processed. This page will update automatically — please wait a moment.
                </div>
            ) : null}

            {subscription && current_plan ? (
                <Card className="mb-6">
                    <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <CardTitle className="text-base">Current subscription</CardTitle>
                                <CardDescription>{current_plan.name} · {subscription.billing_cycle}</CardDescription>
                            </div>
                            <Badge variant="outline" className={cn('font-normal', statusTone[subscription.status])}>
                                {subscription.status}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-3 text-sm">
                            <Info label="Started" value={formatDate(subscription.current_period_start)} />
                            <Info label="Renews" value={formatDate(subscription.current_period_end)} />
                            <Info
                                label="Price"
                                value={formatPrice(
                                    subscription.billing_cycle === 'yearly'
                                        ? current_plan.yearly_price_cents ?? current_plan.monthly_price_cents * 12
                                        : current_plan.monthly_price_cents,
                                    current_plan.currency,
                                )}
                            />
                        </div>
                        {subscription.cancel_at_period_end ? (
                            <div className="flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                                <Clock className="h-3.5 w-3.5" />
                                Cancels on {formatDate(subscription.current_period_end)}.
                                {can_manage ? (
                                    <Button size="sm" variant="ghost" className="ml-auto h-7" onClick={resume}>
                                        Resume
                                    </Button>
                                ) : null}
                            </div>
                        ) : can_manage ? (
                            <div className="flex justify-end">
                                <Button size="sm" variant="outline" onClick={cancel}>
                                    Cancel subscription
                                </Button>
                            </div>
                        ) : null}
                    </CardContent>
                </Card>
            ) : null}

            {usage.length > 0 ? (
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle className="text-base">Usage this period</CardTitle>
                        <CardDescription>Live counts against your plan limits.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {usage.map((row) => {
                            const limit = row.limit;
                            const pct = limit && limit > 0 ? Math.min(100, (row.used / limit) * 100) : 0;
                            const over = limit !== null && row.used >= limit;
                            return (
                                <div key={row.key} className="space-y-1.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="capitalize text-muted-foreground">{row.label}</span>
                                        <span className={cn('font-medium', over && 'text-red-400')}>
                                            {row.used}{limit === null ? '' : ` / ${limit}`}
                                        </span>
                                    </div>
                                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                                        <div
                                            className={cn(
                                                'h-full transition-all',
                                                over ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500',
                                            )}
                                            style={{ width: limit === null ? '8%' : `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </CardContent>
                </Card>
            ) : null}

            {gateways && gateways.length === 0 ? (
                <div className="mb-4 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                    No payment gateway is enabled. Ask an administrator to configure one before subscribing.
                </div>
            ) : null}

            {gateways && gateways.length > 1 ? (
                <div className="mb-3">
                    <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Pay with
                    </div>
                    <div className="inline-flex gap-1 rounded-md border border-border p-0.5 text-xs">
                        {gateways.map((g) => (
                            <button
                                key={g.slug}
                                type="button"
                                onClick={() => setSelectedGateway(g.slug)}
                                className={cn(
                                    'flex items-center gap-1.5 rounded px-2.5 py-1 capitalize',
                                    selectedGateway === g.slug ? 'bg-secondary text-foreground' : 'text-muted-foreground',
                                )}
                            >
                                {g.name}
                                {g.mode === 'test' ? (
                                    <span className="rounded-sm bg-amber-500/15 px-1 py-0.5 text-[9px] uppercase text-amber-300">test</span>
                                ) : null}
                            </button>
                        ))}
                    </div>
                </div>
            ) : null}

            <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-medium">Available plans</h2>
                <div className="inline-flex rounded-md border border-border p-0.5 text-xs">
                    {(['monthly', 'yearly'] as BillingCycle[]).map((c) => (
                        <button
                            key={c}
                            type="button"
                            onClick={() => setCycle(c)}
                            className={cn(
                                'rounded px-2.5 py-1 capitalize',
                                cycle === c ? 'bg-secondary text-foreground' : 'text-muted-foreground',
                            )}
                        >
                            {c}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
                {plans.map((plan) => {
                    const priceCents = cycle === 'yearly' ? plan.yearly_price_cents ?? plan.monthly_price_cents * 12 : plan.monthly_price_cents;
                    const isCurrent = current_plan?.id === plan.id && subscription?.billing_cycle === cycle;
                    return (
                        <Card key={plan.id} className={cn(isCurrent && 'border-primary/60')}>
                            <CardHeader>
                                <CardTitle className="text-base">{plan.name}</CardTitle>
                                <CardDescription>{plan.description}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="text-2xl font-semibold">
                                    {formatPrice(priceCents, plan.currency)}
                                    {priceCents > 0 ? (
                                        <span className="ml-1 text-xs font-normal text-muted-foreground">/{cycle === 'yearly' ? 'yr' : 'mo'}</span>
                                    ) : null}
                                </div>
                                <ul className="space-y-1.5 text-xs text-muted-foreground">
                                    {plan.features.map((f, i) => (
                                        <li key={i} className="flex items-start gap-1.5">
                                            <Check className="mt-0.5 h-3 w-3 text-emerald-400" />
                                            <span>{f}</span>
                                        </li>
                                    ))}
                                </ul>
                                <Button
                                    className="w-full"
                                    variant={isCurrent ? 'outline' : 'default'}
                                    disabled={!can_manage || isCurrent || pendingPlanId === plan.id}
                                    onClick={() => subscribe(plan)}
                                >
                                    {isCurrent ? 'Current plan' : pendingPlanId === plan.id ? 'Processing…' : current_plan ? 'Switch to this' : 'Subscribe'}
                                </Button>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {payments.length > 0 ? (
                <Card className="mt-6 overflow-hidden">
                    <CardHeader>
                        <CardTitle className="text-base">Payment history</CardTitle>
                    </CardHeader>
                    <table className="w-full text-sm">
                        <thead className="border-y border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2 text-left font-medium">Date</th>
                                <th className="px-4 py-2 text-left font-medium">Description</th>
                                <th className="px-4 py-2 text-left font-medium">Amount</th>
                                <th className="px-4 py-2 text-left font-medium">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((p) => (
                                <tr key={p.id} className="border-b border-border last:border-0">
                                    <td className="px-4 py-2 text-muted-foreground">{formatDate(p.paid_at ?? p.created_at)}</td>
                                    <td className="px-4 py-2">{p.description ?? '—'}</td>
                                    <td className="px-4 py-2">{formatPrice(p.amount_cents, p.currency)}</td>
                                    <td className="px-4 py-2 text-muted-foreground">{p.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            ) : null}
        </DashboardLayout>
    );
}

function Info({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
            <div className="mt-0.5">{value}</div>
        </div>
    );
}
