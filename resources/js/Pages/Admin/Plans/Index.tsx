import { Head, Link, router, usePage } from '@inertiajs/react';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps, Plan } from '@/types';

type AdminPlansPageProps = {
    plans: Plan[];
    limit_keys: string[];
} & Record<string, unknown>;

const formatPrice = (cents: number, currency: string) =>
    cents === 0 ? 'Free' : `${(cents / 100).toFixed(2)} ${currency}`;

export default function AdminPlansIndex() {
    const { props } = usePage<PageProps<AdminPlansPageProps>>();
    const { plans } = props;

    const handleDelete = (plan: Plan) => {
        if (!confirm(`Delete "${plan.name}"? This cannot be undone.`)) return;
        router.delete(route('admin.plans.destroy', { plan: plan.id }), {
            preserveScroll: true,
        });
    };

    return (
        <DashboardLayout
            title="Plans"
            description="Configure subscription tiers, pricing and feature limits."
            actions={
                <Link href={route('admin.plans.create')}>
                    <Button size="sm">
                        <Plus className="h-4 w-4" />
                        New plan
                    </Button>
                </Link>
            }
        >
            <Head title="Plans" />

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

            {plans.length === 0 ? (
                <EmptyState
                    icon={Layers}
                    title="No plans yet"
                    description="Create your first pricing tier to let tenants subscribe."
                    action={
                        <Link href={route('admin.plans.create')}>
                            <Button size="sm">
                                <Plus className="h-4 w-4" />
                                Create plan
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
                                <th className="px-4 py-2.5 text-left font-medium">Slug</th>
                                <th className="px-4 py-2.5 text-left font-medium">Monthly</th>
                                <th className="px-4 py-2.5 text-left font-medium">Yearly</th>
                                <th className="px-4 py-2.5 text-left font-medium">Subscribers</th>
                                <th className="px-4 py-2.5 text-left font-medium">Status</th>
                                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {plans.map((plan) => (
                                <tr key={plan.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                                    <td className="px-4 py-3 font-medium">{plan.name}</td>
                                    <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{plan.slug}</td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {formatPrice(plan.monthly_price_cents, plan.currency)}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {plan.yearly_price_cents != null
                                            ? formatPrice(plan.yearly_price_cents, plan.currency)
                                            : '—'}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {plan.subscriber_count ?? 0}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1.5">
                                            <Badge variant={plan.is_active ? 'success' : 'secondary'}>
                                                {plan.is_active ? 'Active' : 'Disabled'}
                                            </Badge>
                                            {plan.is_public ? null : (
                                                <Badge variant="outline" className="text-[10px]">
                                                    Hidden
                                                </Badge>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            <Link href={route('admin.plans.edit', { plan: plan.id })}>
                                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                            </Link>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-destructive hover:text-destructive"
                                                onClick={() => handleDelete(plan)}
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
