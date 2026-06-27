import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, LogIn, Pause, Play } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps } from '@/types';

type TenantDetail = {
    id: number;
    name: string;
    slug: string;
    status: 'active' | 'suspended';
    created_at: string | null;
    campaigns_count: number;
};

type SubscriptionInfo = {
    status: string;
    billing_cycle: string;
    current_period_end: string | null;
    plan: { id: number; name: string } | null;
} | null;

type UserRow = {
    id: number;
    name: string;
    email: string;
    role: string;
    created_at: string | null;
};

type UsageRow = { key: string; label: string; used: number; limit: number | null };

type PaymentRow = {
    id: number;
    amount_cents: number;
    currency: string;
    status: 'succeeded' | 'failed' | 'refunded';
    description: string | null;
    payment_provider: string;
    provider_payment_id: string | null;
    plan: { id: number; name: string } | null;
    paid_at: string | null;
    created_at: string | null;
};

type ShowProps = {
    tenant: TenantDetail;
    subscription: SubscriptionInfo;
    owner: { id: number; name: string; email: string } | null;
    users: UserRow[];
    usage: UsageRow[];
    payments: PaymentRow[];
} & Record<string, unknown>;

const formatDate = (v: string | null) => (v ? new Date(v).toLocaleDateString() : '—');

export default function AdminTenantShow() {
    const { props } = usePage<PageProps<ShowProps>>();
    const { tenant, subscription, owner, users, usage, payments } = props;

    const toggleSuspend = () => {
        const name = tenant.status === 'active' ? 'admin.tenants.suspend' : 'admin.tenants.activate';
        const verb = tenant.status === 'active' ? 'Suspend' : 'Reactivate';
        if (!confirm(`${verb} "${tenant.name}"?`)) return;
        router.post(route(name, { tenant: tenant.id }), {}, { preserveScroll: true });
    };

    const impersonate = (userId: number, userName: string) => {
        if (!confirm(`Sign in as ${userName}? You'll see their dashboard until you stop impersonating.`)) return;
        router.post(route('admin.impersonate.start', { user: userId }));
    };

    const refund = (payment: PaymentRow) => {
        const amt = (payment.amount_cents / 100).toFixed(2);
        if (!confirm(`Refund ${payment.currency} ${amt} (Payment #${payment.id})? This cannot be undone.`)) return;
        router.post(route('admin.payments.refund', { payment: payment.id }), {}, { preserveScroll: true });
    };

    const fmtAmount = (cents: number, currency: string) =>
        `${currency} ${(cents / 100).toFixed(2)}`;

    return (
        <DashboardLayout
            title={tenant.name}
            description={`Slug: ${tenant.slug} · Created ${formatDate(tenant.created_at)}`}
            actions={
                <div className="flex items-center gap-2">
                    <Link href={route('admin.tenants.index')}>
                        <Button variant="ghost" size="sm">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Back
                        </Button>
                    </Link>
                    <Button variant="outline" size="sm" onClick={toggleSuspend}>
                        {tenant.status === 'active' ? (
                            <><Pause className="h-3.5 w-3.5" />Suspend</>
                        ) : (
                            <><Play className="h-3.5 w-3.5" />Reactivate</>
                        )}
                    </Button>
                </div>
            }
        >
            <Head title={tenant.name} />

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

            <div className="grid gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-1">
                    <CardHeader><CardTitle className="text-sm">Subscription</CardTitle></CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        {subscription ? (
                            <>
                                <Row label="Plan" value={subscription.plan?.name ?? '—'} />
                                <Row label="Status" value={<Badge variant="success">{subscription.status}</Badge>} />
                                <Row label="Cycle" value={subscription.billing_cycle} />
                                <Row label="Renews" value={formatDate(subscription.current_period_end)} />
                            </>
                        ) : (
                            <p className="text-muted-foreground">No active subscription (free tier).</p>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader><CardTitle className="text-sm">Usage vs plan limits</CardTitle></CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2">
                        {usage.map((r) => {
                            const pct = r.limit && r.limit > 0 ? Math.min(100, (r.used / r.limit) * 100) : 0;
                            const over = r.limit !== null && r.used >= r.limit;
                            return (
                                <div key={r.key} className="space-y-1.5">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="capitalize text-muted-foreground">{r.label}</span>
                                        <span className={cn('font-medium', over && 'text-red-400')}>
                                            {r.used}{r.limit === null ? '' : ` / ${r.limit}`}
                                        </span>
                                    </div>
                                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                                        <div
                                            className={cn('h-full transition-all', over ? 'bg-red-500' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-500')}
                                            style={{ width: r.limit === null ? '8%' : `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </CardContent>
                </Card>
            </div>

            <Card className="mt-4 overflow-hidden">
                <CardHeader><CardTitle className="text-sm">Team ({users.length})</CardTitle></CardHeader>
                <table className="w-full text-sm">
                    <thead className="border-y border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                            <th className="px-4 py-2 text-left font-medium">Name</th>
                            <th className="px-4 py-2 text-left font-medium">Email</th>
                            <th className="px-4 py-2 text-left font-medium">Role</th>
                            <th className="px-4 py-2 text-left font-medium">Joined</th>
                            <th className="px-4 py-2 text-right font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((u) => (
                            <tr key={u.id} className="border-b border-border last:border-0">
                                <td className="px-4 py-2.5 font-medium">{u.name}{owner?.id === u.id ? <Badge variant="outline" className="ml-2 text-[10px]">owner</Badge> : null}</td>
                                <td className="px-4 py-2.5 text-muted-foreground">{u.email}</td>
                                <td className="px-4 py-2.5 text-muted-foreground capitalize">{u.role}</td>
                                <td className="px-4 py-2.5 text-muted-foreground text-xs">{formatDate(u.created_at)}</td>
                                <td className="px-4 py-2.5 text-right">
                                    <Button variant="outline" size="sm" onClick={() => impersonate(u.id, u.name)}>
                                        <LogIn className="h-3.5 w-3.5" />
                                        Login as
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Card>
            {payments.length > 0 ? (
                <Card className="mt-4 overflow-hidden">
                    <CardHeader><CardTitle className="text-sm">Payment history ({payments.length})</CardTitle></CardHeader>
                    <table className="w-full text-sm">
                        <thead className="border-y border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2 text-left font-medium">Date</th>
                                <th className="px-4 py-2 text-left font-medium">Description</th>
                                <th className="px-4 py-2 text-left font-medium">Amount</th>
                                <th className="px-4 py-2 text-left font-medium">Provider</th>
                                <th className="px-4 py-2 text-left font-medium">Status</th>
                                <th className="px-4 py-2 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((p) => (
                                <tr key={p.id} className="border-b border-border last:border-0">
                                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{formatDate(p.paid_at ?? p.created_at)}</td>
                                    <td className="px-4 py-2.5 text-muted-foreground">{p.description ?? '—'}</td>
                                    <td className="px-4 py-2.5 font-medium">{fmtAmount(p.amount_cents, p.currency)}</td>
                                    <td className="px-4 py-2.5 text-muted-foreground capitalize">{p.payment_provider}</td>
                                    <td className="px-4 py-2.5">
                                        <Badge variant={p.status === 'succeeded' ? 'success' : p.status === 'refunded' ? 'outline' : 'destructive'}>
                                            {p.status}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-2.5 text-right">
                                        {p.status === 'succeeded' && p.payment_provider === 'payriff' ? (
                                            <Button variant="outline" size="sm" onClick={() => refund(p)}>
                                                Refund
                                            </Button>
                                        ) : null}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            ) : null}
        </DashboardLayout>
    );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{label}</span>
            <span>{value}</span>
        </div>
    );
}
