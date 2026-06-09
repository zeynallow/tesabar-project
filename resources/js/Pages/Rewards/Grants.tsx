import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Ban, Check, Search, Tag } from 'lucide-react';
import { FormEvent, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { cn } from '@/lib/utils';
import {
    DictOption,
    PageProps,
    Paginator,
    RewardGrantRow,
    RewardGrantStatus,
} from '@/types';

type GrantsPageProps = {
    grants: Paginator<RewardGrantRow>;
    filters: { status: RewardGrantStatus | null; q: string };
    statuses: DictOption[];
} & Record<string, unknown>;

const statusVariant = (
    status: RewardGrantStatus,
): 'success' | 'secondary' | 'warning' | 'destructive' => {
    switch (status) {
        case 'used':
            return 'success';
        case 'issued':
            return 'secondary';
        case 'expired':
            return 'warning';
        case 'revoked':
            return 'destructive';
    }
};

const formatDate = (value: string | null) => {
    if (!value) return '—';
    return new Date(value).toLocaleString();
};

export default function RewardGrantsIndex() {
    const { props } = usePage<PageProps<GrantsPageProps>>();
    const { grants, filters, statuses } = props;
    const [search, setSearch] = useState(filters.q ?? '');

    const apply = (next: Partial<{ status: string | null; q: string }>) => {
        router.get(
            route('rewards.grants.index'),
            {
                status: next.status ?? filters.status ?? undefined,
                q: next.q ?? search ?? undefined,
            },
            { preserveScroll: true, preserveState: false },
        );
    };

    const onSearch = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        apply({ q: search });
    };

    const markUsed = (grant: RewardGrantRow) => {
        router.post(route('rewards.grants.use', { grant: grant.id }), {}, { preserveScroll: true });
    };

    const revoke = (grant: RewardGrantRow) => {
        if (!confirm(`Revoke grant ${grant.code ?? '#' + grant.id}?`)) return;
        router.post(route('rewards.grants.revoke', { grant: grant.id }), {}, { preserveScroll: true });
    };

    return (
        <DashboardLayout
            title="Reward grants"
            description="Track issued coupons and mark them used on redemption."
            actions={
                <Link href={route('rewards.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" />
                        Back to rewards
                    </Button>
                </Link>
            }
        >
            <Head title="Reward grants" />

            {props.flash.success ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {props.flash.success}
                </div>
            ) : null}
            {props.flash.error ? (
                <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {props.flash.error}
                </div>
            ) : null}

            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-md border border-border bg-card p-0.5">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => apply({ status: null })}
                        className={cn('h-7 px-2.5 text-xs', !filters.status ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground')}
                    >
                        All
                    </Button>
                    {statuses.map((s) => (
                        <Button
                            key={s.value}
                            variant="ghost"
                            size="sm"
                            onClick={() => apply({ status: s.value })}
                            className={cn('h-7 px-2.5 text-xs', filters.status === s.value ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground')}
                        >
                            {s.label}
                        </Button>
                    ))}
                </div>
                <form onSubmit={onSearch} className="relative ml-auto">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search by code…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-8 w-64 pl-8 text-xs"
                    />
                </form>
            </div>

            {grants.data.length === 0 ? (
                <EmptyState
                    icon={Tag}
                    title="No grants yet"
                    description="When players win rewards, their codes will appear here for tracking and redemption."
                />
            ) : (
                <Card className="overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2.5 text-left font-medium">Code</th>
                                <th className="px-4 py-2.5 text-left font-medium">Reward</th>
                                <th className="px-4 py-2.5 text-left font-medium">Campaign</th>
                                <th className="px-4 py-2.5 text-left font-medium">Issued</th>
                                <th className="px-4 py-2.5 text-left font-medium">Expires</th>
                                <th className="px-4 py-2.5 text-left font-medium">Status</th>
                                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {grants.data.map((g) => (
                                <tr key={g.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                                    <td className="px-4 py-3 font-mono text-xs">
                                        {g.code ?? <span className="text-muted-foreground">—</span>}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">{g.reward?.name ?? '—'}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{g.campaign?.name ?? '—'}</td>
                                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(g.issued_at)}</td>
                                    <td className={cn('px-4 py-3 text-xs', g.is_expired ? 'text-amber-400' : 'text-muted-foreground')}>
                                        {formatDate(g.expires_at)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge variant={statusVariant(g.status)}>{g.status}</Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            {g.status === 'issued' ? (
                                                <>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-emerald-400 hover:text-emerald-400"
                                                        onClick={() => markUsed(g)}
                                                        title="Mark as used"
                                                    >
                                                        <Check className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-destructive hover:text-destructive"
                                                        onClick={() => revoke(g)}
                                                        title="Revoke"
                                                    >
                                                        <Ban className="h-3.5 w-3.5" />
                                                    </Button>
                                                </>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    {g.used_at ? formatDate(g.used_at) : '—'}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            )}

            {grants.last_page > 1 ? (
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                        Showing {grants.from}–{grants.to} of {grants.total}
                    </span>
                    <div className="flex items-center gap-1">
                        {grants.links.map((link, i) => (
                            <Link
                                key={i}
                                href={link.url ?? '#'}
                                preserveScroll
                                preserveState={false}
                                className={cn(
                                    'rounded-md border border-border px-2 py-1',
                                    link.active && 'bg-secondary text-secondary-foreground',
                                    !link.url && 'pointer-events-none opacity-40',
                                )}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                </div>
            ) : null}
        </DashboardLayout>
    );
}
