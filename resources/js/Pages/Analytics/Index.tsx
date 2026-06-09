import { Head, router, usePage } from '@inertiajs/react';
import { BarChart3 } from 'lucide-react';
import { useMemo } from 'react';

import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { cn } from '@/lib/utils';
import { PageProps } from '@/types';

import { Sparkline } from './sparkline';

type Metric =
    | 'impressions'
    | 'opens'
    | 'spins'
    | 'wins'
    | 'coupon_copied'
    | 'coupon_used';

type Totals = Record<Metric, number>;

interface SeriesRow extends Totals {
    date: string;
}

interface CampaignRow extends Totals {
    campaign_id: number | null;
    campaign_name: string;
    conversion: number;
}

interface RangeMeta {
    from: string;
    to: string;
    preset: number | null;
    days: number;
}

type AnalyticsProps = {
    range: RangeMeta;
    presets: number[];
    totals: Totals;
    conversion: number;
    series: SeriesRow[];
    campaigns: CampaignRow[];
} & Record<string, unknown>;

const formatNumber = (n: number) => new Intl.NumberFormat().format(n);
const formatPercent = (n: number) =>
    `${(n * 100).toFixed(n >= 0.1 ? 1 : 2)}%`;

const KPI_TILES: { metric: Metric; label: string; tone: string }[] = [
    { metric: 'impressions', label: 'Impressions', tone: 'text-sky-400' },
    { metric: 'spins', label: 'Spins', tone: 'text-violet-400' },
    { metric: 'wins', label: 'Wins', tone: 'text-emerald-400' },
    { metric: 'coupon_copied', label: 'Coupons copied', tone: 'text-amber-400' },
    { metric: 'coupon_used', label: 'Coupons used', tone: 'text-rose-400' },
];

export default function AnalyticsIndex() {
    const { props } = usePage<PageProps<AnalyticsProps>>();
    const { range, presets, totals, conversion, series, campaigns } = props;

    const hasData = totals.impressions + totals.spins + totals.wins > 0;

    const seriesByMetric = useMemo(() => {
        const out: Record<Metric, number[]> = {
            impressions: [], opens: [], spins: [], wins: [],
            coupon_copied: [], coupon_used: [],
        };
        for (const row of series) {
            (Object.keys(out) as Metric[]).forEach((m) => out[m].push(row[m]));
        }
        return out;
    }, [series]);

    const applyPreset = (preset: number) => {
        router.get(route('analytics.index'), { preset }, { preserveScroll: true, preserveState: false });
    };

    return (
        <DashboardLayout
            title="Analytics"
            description="Track impressions, plays, conversions and revenue per campaign."
            actions={
                <div className="flex items-center gap-1 rounded-md border border-border bg-card p-0.5">
                    {presets.map((p) => (
                        <Button
                            key={p}
                            variant="ghost"
                            size="sm"
                            onClick={() => applyPreset(p)}
                            className={cn(
                                'h-7 px-2.5 text-xs',
                                range.preset === p
                                    ? 'bg-secondary text-secondary-foreground'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {p}d
                        </Button>
                    ))}
                </div>
            }
        >
            <Head title="Analytics" />

            <div className="mb-4 text-xs text-muted-foreground">
                {range.from} → {range.to} ({range.days} days)
            </div>

            {!hasData ? (
                <EmptyState
                    icon={BarChart3}
                    title="No data in this range"
                    description="Launch a campaign or extend the date range to start collecting analytics events."
                />
            ) : (
                <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {KPI_TILES.map(({ metric, label, tone }) => (
                            <Card key={metric} className="p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="text-xs text-muted-foreground">{label}</div>
                                        <div className="mt-1 text-2xl font-semibold tabular-nums">
                                            {formatNumber(totals[metric])}
                                        </div>
                                    </div>
                                    <div className={cn('shrink-0', tone)}>
                                        <Sparkline values={seriesByMetric[metric]} width={84} height={28} />
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>

                    <Card className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-xs text-muted-foreground">Conversion rate</div>
                                <div className="mt-1 text-2xl font-semibold tabular-nums">
                                    {formatPercent(conversion)}
                                </div>
                                <div className="mt-0.5 text-[11px] text-muted-foreground">
                                    Wins / Spins
                                </div>
                            </div>
                            <div className="text-emerald-400">
                                <Sparkline
                                    values={series.map((r) =>
                                        r.spins > 0 ? r.wins / r.spins : 0,
                                    )}
                                    width={160}
                                    height={40}
                                />
                            </div>
                        </div>
                    </Card>

                    <CampaignTable campaigns={campaigns} />
                </div>
            )}
        </DashboardLayout>
    );
}

function CampaignTable({ campaigns }: { campaigns: CampaignRow[] }) {
    if (campaigns.length === 0) return null;

    return (
        <Card className="overflow-hidden">
            <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                        <th className="px-4 py-2.5 text-left font-medium">Campaign</th>
                        <th className="px-4 py-2.5 text-right font-medium">Impr.</th>
                        <th className="px-4 py-2.5 text-right font-medium">Spins</th>
                        <th className="px-4 py-2.5 text-right font-medium">Wins</th>
                        <th className="px-4 py-2.5 text-right font-medium">Conv.</th>
                        <th className="px-4 py-2.5 text-right font-medium">Coupons used</th>
                    </tr>
                </thead>
                <tbody>
                    {campaigns.map((c) => (
                        <tr
                            key={c.campaign_id ?? 'none'}
                            className="border-b border-border last:border-0 hover:bg-muted/20"
                        >
                            <td className="px-4 py-3 font-medium">{c.campaign_name}</td>
                            <td className="px-4 py-3 text-right tabular-nums">{formatNumber(c.impressions)}</td>
                            <td className="px-4 py-3 text-right tabular-nums">{formatNumber(c.spins)}</td>
                            <td className="px-4 py-3 text-right tabular-nums">{formatNumber(c.wins)}</td>
                            <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                                {formatPercent(c.conversion)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">{formatNumber(c.coupon_used)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
    );
}
