import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, Circle, Gift, Megaphone, Sparkles, Ticket, TrendingUp } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps } from '@/types';

import { Sparkline } from './Analytics/sparkline';

type SeriesPoint = {
    date: string;
    impressions: number;
    spins: number;
    wins: number;
    coupon_used: number;
};

type RecentEvent = {
    id: number;
    type: string;
    occurred_at: string | null;
    campaign: { id: number; name: string } | null;
    country: string | null;
    device: string | null;
};

type ChecklistItem = { key: string; label: string; href: string; done: boolean };

type DashboardProps = {
    range: { from: string; to: string; days: number };
    counts: {
        stores: number; games: number; rewards: number;
        campaigns_total: number; campaigns_active: number;
        participants: number; grants_issued: number; grants_used: number;
    };
    totals: { impressions: number; spins: number; wins: number; coupon_used: number };
    conversion: number;
    series: SeriesPoint[];
    recent: RecentEvent[];
    checklist: ChecklistItem[];
} & Record<string, unknown>;

const KPI_DEFS = [
    { key: 'impressions' as const, label: 'Impressions', icon: Sparkles, color: 'text-indigo-300' },
    { key: 'spins' as const, label: 'Spins', icon: Megaphone, color: 'text-cyan-300' },
    { key: 'wins' as const, label: 'Rewards won', icon: Gift, color: 'text-emerald-300' },
    { key: 'coupon_used' as const, label: 'Coupons used', icon: Ticket, color: 'text-amber-300' },
];

const EVENT_LABEL: Record<string, string> = {
    game_played: 'Game played',
    reward_won: 'Reward won',
    coupon_copied: 'Coupon copied',
    coupon_used: 'Coupon used',
};

export default function Dashboard() {
    const { props } = usePage<PageProps<DashboardProps>>();
    const { counts, totals, conversion, series, recent, checklist, range } = props;
    const user = props.auth.user!;
    const onboardingPending = checklist.filter((c) => !c.done);
    const isFresh = counts.campaigns_total === 0 && totals.impressions === 0;

    return (
        <DashboardLayout
            title={`Welcome back, ${user.name.split(' ')[0]}`}
            description={`Overview · last ${range.days} days`}
        >
            <Head title="Dashboard" />

            {onboardingPending.length > 0 ? (
                <Card className="mb-4 border-indigo-500/30 bg-indigo-500/5">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Get started</CardTitle>
                        <CardDescription>
                            {checklist.length - onboardingPending.length} of {checklist.length} done — finish setup to start collecting plays.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-1.5 pt-0">
                        {checklist.map((step) => (
                            <Link
                                key={step.key}
                                href={step.href}
                                className="group flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-card/50"
                            >
                                {step.done
                                    ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                                    : <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />}
                                <span className={step.done ? 'text-muted-foreground line-through' : 'text-foreground'}>
                                    {step.label}
                                </span>
                                {!step.done ? (
                                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                                ) : null}
                            </Link>
                        ))}
                    </CardContent>
                </Card>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {KPI_DEFS.map(({ key, label, icon: Icon, color }) => {
                    const values = series.map((p) => p[key]);
                    return (
                        <Card key={key}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-xs font-medium text-muted-foreground">{label}</CardTitle>
                                <Icon className={`h-4 w-4 ${color}`} />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-semibold tracking-tight">{totals[key].toLocaleString()}</div>
                                <div className={`mt-2 ${color}`}>
                                    <Sparkline values={values} height={32} width={160} />
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-base">Conversion</CardTitle>
                        <CardDescription>Wins ÷ Spins · {range.days}-day window.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-baseline gap-3">
                            <span className="text-3xl font-semibold tracking-tight">
                                {(conversion * 100).toFixed(1)}%
                            </span>
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <TrendingUp className="h-3.5 w-3.5" />
                                {totals.wins.toLocaleString()} of {totals.spins.toLocaleString()} spins
                            </span>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <Stat label="Active campaigns" value={counts.campaigns_active} sub={`/ ${counts.campaigns_total} total`} />
                            <Stat label="Participants" value={counts.participants} />
                            <Stat label="Grants issued" value={counts.grants_issued} />
                            <Stat label="Grants used" value={counts.grants_used} />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Recent activity</CardTitle>
                        <CardDescription>Latest plays & redemptions.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 pt-0">
                        {recent.length === 0 ? (
                            <p className="py-6 text-center text-xs text-muted-foreground">
                                {isFresh ? 'Install the snippet to see live activity.' : 'No activity yet.'}
                            </p>
                        ) : (
                            recent.map((e) => (
                                <div key={e.id} className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-2.5 py-1.5 text-xs">
                                    <span className="font-medium">{EVENT_LABEL[e.type] ?? e.type}</span>
                                    <span className="truncate text-muted-foreground">
                                        {e.campaign?.name ?? '—'} · {e.country ?? '??'}
                                    </span>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}

function Stat({ label, value, sub }: { label: string; value: number; sub?: string }) {
    return (
        <div className="rounded-md border border-border/60 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className="mt-1 text-lg font-semibold tracking-tight">{value.toLocaleString()}</p>
            {sub ? <p className="text-[10px] text-muted-foreground">{sub}</p> : null}
        </div>
    );
}
