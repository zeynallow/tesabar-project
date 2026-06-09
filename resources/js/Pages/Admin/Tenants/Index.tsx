import { Head, Link, router, usePage } from '@inertiajs/react';
import { Building2, Eye, Pause, Play, Search } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps, Paginator } from '@/types';

type TenantRow = {
    id: number;
    name: string;
    slug: string;
    status: 'active' | 'suspended';
    users_count: number;
    campaigns_count: number;
    spins_this_month: number;
    plan: { id: number; name: string; slug: string } | null;
    mrr_cents: number;
    created_at: string | null;
};

type Filters = { q: string; status: string };

type AdminTenantsPageProps = {
    tenants: Paginator<TenantRow>;
    filters: Filters;
} & Record<string, unknown>;

const formatMrr = (cents: number) => (cents === 0 ? '—' : `$${(cents / 100).toFixed(0)}/mo`);
const formatDate = (v: string | null) => (v ? new Date(v).toLocaleDateString() : '—');

export default function AdminTenantsIndex() {
    const { props } = usePage<PageProps<AdminTenantsPageProps>>();
    const { tenants, filters } = props;

    const [q, setQ] = useState(filters.q);
    const [status, setStatus] = useState(filters.status);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        router.get(route('admin.tenants.index'), { q, status }, { preserveScroll: true, preserveState: true });
    };

    const toggleSuspend = (t: TenantRow) => {
        const route_name = t.status === 'active' ? 'admin.tenants.suspend' : 'admin.tenants.activate';
        const verb = t.status === 'active' ? 'Suspend' : 'Reactivate';
        if (!confirm(`${verb} "${t.name}"?`)) return;
        router.post(route(route_name, { tenant: t.id }), {}, { preserveScroll: true });
    };

    return (
        <DashboardLayout title="Tenants" description="All workspaces on the platform.">
            <Head title="Tenants" />

            {props.flash.success ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {props.flash.success}
                </div>
            ) : null}

            <form onSubmit={submit} className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Name or slug…"
                        className="h-8 w-64 pl-8 text-xs"
                    />
                </div>
                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="h-8 rounded-md border border-border bg-background px-2 text-xs"
                >
                    <option value="">All statuses</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                </select>
                <Button type="submit" size="sm" variant="outline">Apply</Button>
                {(q || status) ? (
                    <button
                        type="button"
                        onClick={() => { setQ(''); setStatus(''); router.get(route('admin.tenants.index')); }}
                        className="text-xs text-muted-foreground hover:text-foreground"
                    >
                        Clear
                    </button>
                ) : null}
                <span className="ml-auto text-xs text-muted-foreground">{tenants.total} total</span>
            </form>

            {tenants.data.length === 0 ? (
                <EmptyState icon={Building2} title="No tenants" description="No workspaces match your filters." />
            ) : (
                <Card className="overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2.5 text-left font-medium">Tenant</th>
                                <th className="px-4 py-2.5 text-left font-medium">Plan</th>
                                <th className="px-4 py-2.5 text-left font-medium">MRR</th>
                                <th className="px-4 py-2.5 text-left font-medium">Users</th>
                                <th className="px-4 py-2.5 text-left font-medium">Campaigns</th>
                                <th className="px-4 py-2.5 text-left font-medium">Spins (mo)</th>
                                <th className="px-4 py-2.5 text-left font-medium">Created</th>
                                <th className="px-4 py-2.5 text-left font-medium">Status</th>
                                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tenants.data.map((t) => (
                                <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                                    <td className="px-4 py-3">
                                        <div className="font-medium">{t.name}</div>
                                        <div className="text-[11px] text-muted-foreground font-mono">{t.slug}</div>
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">{t.plan?.name ?? 'Free'}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{formatMrr(t.mrr_cents)}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{t.users_count}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{t.campaigns_count}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{t.spins_this_month.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-muted-foreground text-xs">{formatDate(t.created_at)}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant={t.status === 'active' ? 'success' : 'destructive'}>
                                            {t.status}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            <Link href={route('admin.tenants.show', { tenant: t.id })}>
                                                <Button variant="ghost" size="icon" className="h-7 w-7" title="View">
                                                    <Eye className="h-3.5 w-3.5" />
                                                </Button>
                                            </Link>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7"
                                                title={t.status === 'active' ? 'Suspend' : 'Reactivate'}
                                                onClick={() => toggleSuspend(t)}
                                            >
                                                {t.status === 'active' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            )}
        </DashboardLayout>
    );
}
