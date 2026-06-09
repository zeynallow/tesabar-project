import { Head, Link, router, usePage } from '@inertiajs/react';
import { Megaphone, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { CampaignListItem, CampaignStatus, DictOption, PageProps } from '@/types';

type CampaignsPageProps = {
    campaigns: CampaignListItem[];
    statuses: DictOption[];
} & Record<string, unknown>;

const statusVariant = (status: CampaignStatus): 'success' | 'secondary' | 'warning' | 'destructive' => {
    switch (status) {
        case 'active':
            return 'success';
        case 'paused':
            return 'warning';
        case 'ended':
            return 'destructive';
        default:
            return 'secondary';
    }
};

const formatDate = (value: string | null) => {
    if (!value) return '—';
    return new Date(value).toLocaleDateString();
};

export default function CampaignsIndex() {
    const { props } = usePage<PageProps<CampaignsPageProps>>();
    const { campaigns, statuses } = props;

    const statusLabel = (value: CampaignStatus) =>
        statuses.find((s) => s.value === value)?.label ?? value;

    const handleDelete = (campaign: CampaignListItem) => {
        if (!confirm(`Delete "${campaign.name}"? This cannot be undone.`)) return;
        router.delete(route('campaigns.destroy', { campaign: campaign.id }), {
            preserveScroll: true,
        });
    };

    return (
        <DashboardLayout
            title="Campaigns"
            description="Create and manage gamified campaigns across your stores."
            actions={
                <div className="flex items-center gap-2">
                    <Link href={route('onboarding.show')}>
                        <Button size="sm" variant="outline">
                            <Sparkles className="h-4 w-4" />
                            Start from template
                        </Button>
                    </Link>
                    <Link href={route('campaigns.create')}>
                        <Button size="sm">
                            <Plus className="h-4 w-4" />
                            New campaign
                        </Button>
                    </Link>
                </div>
            }
        >
            <Head title="Campaigns" />

            {props.flash.success ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {props.flash.success}
                </div>
            ) : null}

            {campaigns.length === 0 ? (
                <EmptyState
                    icon={Megaphone}
                    title="No campaigns yet"
                    description="Launch your first campaign to start engaging visitors with games and rewards."
                    action={
                        <Link href={route('campaigns.create')}>
                            <Button size="sm">
                                <Plus className="h-4 w-4" />
                                Create campaign
                            </Button>
                        </Link>
                    }
                />
            ) : (
                <Card className="overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2.5 text-left font-medium">Name</th>
                                <th className="px-4 py-2.5 text-left font-medium">Store</th>
                                <th className="px-4 py-2.5 text-left font-medium">Game</th>
                                <th className="px-4 py-2.5 text-left font-medium">Window</th>
                                <th className="px-4 py-2.5 text-left font-medium">Priority</th>
                                <th className="px-4 py-2.5 text-left font-medium">Status</th>
                                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {campaigns.map((c) => (
                                <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                                    <td className="px-4 py-3">
                                        <div className="font-medium">{c.name}</div>
                                        <div className="text-xs text-muted-foreground">/{c.slug}</div>
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">{c.store?.name ?? '—'}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{c.game?.name ?? '—'}</td>
                                    <td className="px-4 py-3 text-xs text-muted-foreground">
                                        {formatDate(c.starts_at)} → {formatDate(c.ends_at)}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">{c.priority}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant={statusVariant(c.status)}>{statusLabel(c.status)}</Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            <Link href={route('campaigns.edit', { campaign: c.id })}>
                                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                            </Link>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-destructive hover:text-destructive"
                                                onClick={() => handleDelete(c)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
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
