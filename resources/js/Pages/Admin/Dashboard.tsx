import { Head, Link, usePage } from '@inertiajs/react';
import { Building2, DollarSign, TrendingDown, TrendingUp, Users, Zap } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps } from '@/types';

type Metrics = {
    mrr_cents: number;
    arr_cents: number;
    active_subscriptions: number;
    tenants_total: number;
    tenants_active: number;
    tenants_suspended: number;
    new_tenants_30d: number;
    cancelled_subs_30d: number;
    revenue_month_cents: number;
    spins_month: number;
    total_users: number;
};

type AdminDashboardProps = {
    metrics: Metrics;
    top_tenants: { tenant_id: number; name: string; spins: number }[];
    plan_distribution: { plan_id: number; name: string; count: number }[];
} & Record<string, unknown>;

const fmtMoney = (cents: number) =>
    `$${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

export default function AdminDashboard() {
    const { props } = usePage<PageProps<AdminDashboardProps>>();
    const { metrics, top_tenants, plan_distribution } = props;

    return (
        <DashboardLayout title="Platform overview" description="Global metrics across all tenants.">
            <Head title="Admin · Overview" />

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                <Kpi icon={DollarSign} label="MRR" value={fmtMoney(metrics.mrr_cents)} hint={`ARR ${fmtMoney(metrics.arr_cents)}`} tone="emerald" />
                <Kpi icon={TrendingUp} label="Revenue (mo)" value={fmtMoney(metrics.revenue_month_cents)} hint="Successful payments" tone="indigo" />
                <Kpi icon={Building2} label="Tenants" value={metrics.tenants_total.toString()} hint={`${metrics.tenants_active} active · ${metrics.tenants_suspended} suspended`} />
                <Kpi icon={Users} label="Users" value={metrics.total_users.toString()} hint={`${metrics.active_subscriptions} active subs`} />
                <Kpi icon={TrendingUp} label="New tenants (30d)" value={metrics.new_tenants_30d.toString()} tone="emerald" />
                <Kpi icon={TrendingDown} label="Churned subs (30d)" value={metrics.cancelled_subs_30d.toString()} tone="red" />
                <Kpi icon={Zap} label="Spins (mo)" value={metrics.spins_month.toLocaleString()} />
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader><CardTitle className="text-sm">Top tenants by spins (this month)</CardTitle></CardHeader>
                    <CardContent>
                        {top_tenants.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No spin activity yet.</p>
                        ) : (
                            <ul className="space-y-2">
                                {top_tenants.map((t, i) => {
                                    const max = top_tenants[0].spins || 1;
                                    const pct = (t.spins / max) * 100;
                                    return (
                                        <li key={t.tenant_id} className="text-xs">
                                            <Link
                                                href={route('admin.tenants.show', { tenant: t.tenant_id })}
                                                className="flex items-center justify-between hover:text-foreground"
                                            >
                                                <span className="text-muted-foreground">
                                                    {i + 1}. {t.name}
                                                </span>
                                                <span className="font-medium">{t.spins.toLocaleString()}</span>
                                            </Link>
                                            <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                                                <div className="h-full bg-indigo-500" style={{ width: `${pct}%` }} />
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle className="text-sm">Plan distribution</CardTitle></CardHeader>
                    <CardContent>
                        {plan_distribution.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No active subscriptions.</p>
                        ) : (
                            <ul className="space-y-2 text-xs">
                                {plan_distribution.map((p) => {
                                    const total = plan_distribution.reduce((s, x) => s + x.count, 0);
                                    const pct = total > 0 ? (p.count / total) * 100 : 0;
                                    return (
                                        <li key={p.plan_id}>
                                            <div className="flex items-center justify-between">
                                                <span className="text-muted-foreground">{p.name}</span>
                                                <span className="font-medium">{p.count} ({pct.toFixed(0)}%)</span>
                                            </div>
                                            <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                                                <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}

type KpiProps = {
    icon: typeof DollarSign;
    label: string;
    value: string;
    hint?: string;
    tone?: 'emerald' | 'indigo' | 'red' | 'default';
};

function Kpi({ icon: Icon, label, value, hint, tone = 'default' }: KpiProps) {
    const toneClass = {
        emerald: 'text-emerald-400',
        indigo: 'text-indigo-400',
        red: 'text-red-400',
        default: 'text-muted-foreground',
    }[tone];

    return (
        <Card>
            <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</span>
                    <Icon className={`h-3.5 w-3.5 ${toneClass}`} />
                </div>
                <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
                {hint ? <div className="mt-1 text-[10px] text-muted-foreground">{hint}</div> : null}
            </CardContent>
        </Card>
    );
}
