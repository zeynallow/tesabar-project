import { Head, Link, router, usePage } from '@inertiajs/react';
import { Gift, Pencil, Plus, Tag, Trash2 } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps, Reward, RewardTypeOption } from '@/types';

type RewardsPageProps = {
    rewards: Reward[];
    types: RewardTypeOption[];
} & Record<string, unknown>;

const typeLabel = (types: RewardTypeOption[], value: string) =>
    types.find((t) => t.value === value)?.label ?? value;

const summarizeConfig = (reward: Reward): string => {
    const c = reward.config ?? {};
    switch (reward.type) {
        case 'coupon':
            return c.discount_type === 'fixed'
                ? `${c.amount} off`
                : `${c.amount}% off`;
        case 'free_shipping':
            return c.min_order_amount ? `Min ${c.min_order_amount}` : 'No minimum';
        case 'gift_product':
            return String(c.product_name ?? '');
        case 'cashback':
            return `${c.amount} cashback`;
        case 'points':
            return `${c.amount} pts`;
        case 'external_url':
            return String(c.button_label ?? 'Claim');
        default:
            return '—';
    }
};

export default function RewardsIndex() {
    const { props } = usePage<PageProps<RewardsPageProps>>();
    const { rewards, types } = props;

    const handleDelete = (reward: Reward) => {
        if (!confirm(`Delete "${reward.name}"? This cannot be undone.`)) return;
        router.delete(route('rewards.destroy', { reward: reward.id }), {
            preserveScroll: true,
        });
    };

    return (
        <DashboardLayout
            title="Rewards"
            description="Manage coupons, discounts, free shipping and gift products."
            actions={
                <div className="flex items-center gap-2">
                    <Link href={route('rewards.grants.index')}>
                        <Button variant="outline" size="sm">
                            <Tag className="h-4 w-4" />
                            Grants
                        </Button>
                    </Link>
                    <Link href={route('rewards.create')}>
                        <Button size="sm">
                            <Plus className="h-4 w-4" />
                            New reward
                        </Button>
                    </Link>
                </div>
            }
        >
            <Head title="Rewards" />

            {props.flash.success ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {props.flash.success}
                </div>
            ) : null}

            {rewards.length === 0 ? (
                <EmptyState
                    icon={Gift}
                    title="No rewards configured"
                    description="Add your first reward type to start handing out prizes to winners."
                    action={
                        <Link href={route('rewards.create')}>
                            <Button size="sm">
                                <Plus className="h-4 w-4" />
                                Create reward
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
                                <th className="px-4 py-2.5 text-left font-medium">Type</th>
                                <th className="px-4 py-2.5 text-left font-medium">Details</th>
                                <th className="px-4 py-2.5 text-left font-medium">Granted</th>
                                <th className="px-4 py-2.5 text-left font-medium">Status</th>
                                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rewards.map((reward) => (
                                <tr key={reward.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                                    <td className="px-4 py-3 font-medium">{reward.name}</td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {typeLabel(types, reward.type)}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {summarizeConfig(reward)}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {reward.grants_count ?? 0}
                                        {reward.usage_limit ? ` / ${reward.usage_limit}` : ''}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge variant={reward.is_active ? 'success' : 'secondary'}>
                                            {reward.is_active ? 'Active' : 'Disabled'}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            <Link href={route('rewards.edit', { reward: reward.id })}>
                                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                            </Link>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-destructive hover:text-destructive"
                                                onClick={() => handleDelete(reward)}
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
