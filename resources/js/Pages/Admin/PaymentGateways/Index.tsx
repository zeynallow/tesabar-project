import { Head, Link, router, usePage } from '@inertiajs/react';
import { Pencil, Power } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps } from '@/types';

type GatewayRow = {
    slug: string;
    name: string;
    is_enabled: boolean;
    mode: 'test' | 'live';
    sort_order: number;
    is_configured: boolean;
    requires_config: boolean;
};

type PageData = {
    gateways: GatewayRow[];
    webhook_urls: Record<string, string>;
} & Record<string, unknown>;

export default function PaymentGatewaysIndex() {
    const { props } = usePage<PageProps<PageData>>();
    const { gateways, webhook_urls } = props;

    const toggle = (slug: string) => {
        router.post(
            route('admin.payment-gateways.toggle', { slug }),
            {},
            { preserveScroll: true },
        );
    };

    return (
        <DashboardLayout
            title="Payment gateways"
            description="Configure which payment providers are available to tenants."
        >
            <Head title="Payment gateways" />

            {props.flash?.success ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {props.flash.success}
                </div>
            ) : null}
            {props.flash?.error ? (
                <div className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                    {props.flash.error}
                </div>
            ) : null}

            <Card className="overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                            <th className="px-4 py-2.5 text-left font-medium">Gateway</th>
                            <th className="px-4 py-2.5 text-left font-medium">Mode</th>
                            <th className="px-4 py-2.5 text-left font-medium">Status</th>
                            <th className="px-4 py-2.5 text-left font-medium">Configured</th>
                            <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {gateways.map((g) => (
                            <tr key={g.slug} className="border-b border-border last:border-0 hover:bg-muted/20">
                                <td className="px-4 py-3">
                                    <div className="flex flex-col">
                                        <span className="font-medium">{g.name}</span>
                                        <span className="font-mono text-[11px] text-muted-foreground">{g.slug}</span>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <Badge variant={g.mode === 'live' ? 'success' : 'outline'}>
                                        {g.mode === 'live' ? 'Live' : 'Test'}
                                    </Badge>
                                </td>
                                <td className="px-4 py-3">
                                    <Badge variant={g.is_enabled ? 'success' : 'secondary'}>
                                        {g.is_enabled ? 'Enabled' : 'Disabled'}
                                    </Badge>
                                </td>
                                <td className="px-4 py-3">
                                    {g.requires_config
                                        ? g.is_configured
                                            ? <Badge variant="outline">Yes</Badge>
                                            : <Badge variant="outline" className="border-amber-500/40 text-amber-300">Missing keys</Badge>
                                        : <span className="text-xs text-muted-foreground">No config required</span>}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center justify-end gap-1">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7"
                                            onClick={() => toggle(g.slug)}
                                            title={g.is_enabled ? 'Disable' : 'Enable'}
                                        >
                                            <Power className="h-3.5 w-3.5" />
                                        </Button>
                                        <Link href={route('admin.payment-gateways.edit', { slug: g.slug })}>
                                            <Button variant="ghost" size="icon" className="h-7 w-7">
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Button>
                                        </Link>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Card>

            {webhook_urls.stripe ? (
                <Card className="mt-6 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Stripe webhook endpoint
                    </div>
                    <code className="mt-2 block break-all rounded-md bg-muted px-3 py-2 font-mono text-xs">
                        {webhook_urls.stripe}
                    </code>
                    <p className="mt-2 text-xs text-muted-foreground">
                        In the Stripe Dashboard add this URL as a webhook endpoint and copy the signing secret
                        into the gateway configuration.
                    </p>
                </Card>
            ) : null}
        </DashboardLayout>
    );
}
