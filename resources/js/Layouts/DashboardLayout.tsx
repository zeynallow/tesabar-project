import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Building2,
    Gamepad2,
    Gift,
    LayoutDashboard,
    Layers,
    LogOut,
    Megaphone,
    Search,
    Settings,
    Sparkles,
} from 'lucide-react';
import { PropsWithChildren, ReactNode, useEffect } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { type Locale, useSetLocale, useT } from '@/i18n';
import { cn } from '@/lib/utils';
import { PageProps } from '@/types';

interface NavItem {
    labelKey: string;
    href: string;
    icon: typeof LayoutDashboard;
    routeName: string;
}

const navigation: NavItem[] = [
    { labelKey: 'nav.dashboard', href: '/dashboard', icon: LayoutDashboard, routeName: 'dashboard' },
    { labelKey: 'nav.campaigns', href: '/campaigns', icon: Megaphone, routeName: 'campaigns.index' },
    { labelKey: 'nav.games', href: '/games', icon: Gamepad2, routeName: 'games.index' },
    { labelKey: 'nav.rewards', href: '/rewards', icon: Gift, routeName: 'rewards.index' },
    { labelKey: 'nav.analytics', href: '/analytics', icon: BarChart3, routeName: 'analytics.index' },
    { labelKey: 'nav.settings', href: '/settings', icon: Settings, routeName: 'settings.index' },
];

interface DashboardLayoutProps {
    title?: string;
    description?: string;
    actions?: ReactNode;
}

export default function DashboardLayout({
    title,
    description,
    actions,
    children,
}: PropsWithChildren<DashboardLayoutProps>) {
    const { props, url } = usePage<PageProps>();
    const user = props.auth.user!;
    const tenant = props.tenant;
    const currentStore = props.currentStore;
    const t = useT();
    const setLocale = useSetLocale();

    // Sync locale immediately whenever Inertia updates the page props (no full-page reload needed)
    const propsLocale = (props as Record<string, unknown>).locale as string | undefined;
    useEffect(() => {
        if (propsLocale) setLocale(propsLocale as Locale);
    }, [propsLocale]);

    useEffect(() => {
        document.documentElement.classList.add('dark');
    }, []);

    const isActive = (href: string) =>
        url === href || url.startsWith(href + '/');

    return (
        <>
            {props.impersonator ? (
                <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 border-b border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-[11px] text-amber-200 backdrop-blur">
                    <span>
                        {t('impersonation.banner')} <strong className="font-semibold">{user.name}</strong> · admin: {props.impersonator.name}
                    </span>
                    <Link
                        href={route('impersonate.stop')}
                        method="post"
                        as="button"
                        className="rounded-sm bg-amber-500/20 px-2 py-0.5 text-amber-100 hover:bg-amber-500/30"
                    >
                        {t('impersonation.stop')}
                    </Link>
                </div>
            ) : null}
            <div className={cn('flex min-h-screen bg-background text-foreground', props.impersonator && 'pt-8')}>
            <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
                <div className="flex h-14 items-center gap-2 px-4">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <Sparkles className="h-4 w-4" />
                    </div>
                    <div className="flex flex-col leading-tight">
                        <span className="text-sm font-semibold">
                            {tenant?.name ?? 'Tesabar'}
                        </span>
                        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                            {tenant?.plan ?? 'Free'} plan
                        </span>
                    </div>
                </div>
                <Separator />
                <nav className="flex-1 space-y-0.5 px-2 py-3">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.href);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                                    active
                                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                        : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                                )}
                            >
                                <Icon className="h-4 w-4" />
                                {t(item.labelKey)}
                            </Link>
                        );
                    })}
                    {user.is_super_admin ? (
                        <>
                            <div className="px-2.5 pt-3 pb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                                {t('nav.admin')}
                            </div>
                            {[
                                { href: '/admin/dashboard', labelKey: 'nav.admin_overview', icon: BarChart3 },
                                { href: '/admin/tenants', labelKey: 'nav.admin_tenants', icon: Building2 },
                                { href: '/admin/plans', labelKey: 'nav.admin_plans', icon: Layers },
                                { href: '/admin/payment-gateways', labelKey: 'nav.admin_gateways', icon: Settings },
                            ].map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={cn(
                                            'flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                                            isActive(item.href)
                                                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                                : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                                        )}
                                    >
                                        <Icon className="h-4 w-4" />
                                        {t(item.labelKey)}
                                    </Link>
                                );
                            })}
                        </>
                    ) : null}
                </nav>
                <Separator />
                <div className="p-3">
                    <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
                        <Link
                            href={route('profile.edit')}
                            className="flex min-w-0 flex-1 items-center gap-2 rounded-md transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        >
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-medium">
                                {user.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col leading-tight">
                                <span className="truncate text-xs font-medium">
                                    {user.name}
                                </span>
                                <span className="truncate text-[10px] text-muted-foreground">
                                    {user.email}
                                </span>
                            </div>
                        </Link>
                        <Link href={route('logout')} method="post" as="button">
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                                <LogOut className="h-3.5 w-3.5" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="flex h-14 items-center gap-3 border-b border-border bg-background px-4 md:px-6">
                    <div className="relative hidden flex-1 max-w-sm md:block">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search campaigns, rewards…"
                            className="h-8 pl-8 text-xs"
                        />
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        {currentStore ? (
                            <Badge variant="outline" className="font-normal">
                                {currentStore.name}
                            </Badge>
                        ) : null}
                    </div>
                </header>

                <div className="border-b border-border bg-background px-4 py-5 md:px-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            {title ? (
                                <h1 className="text-xl font-semibold tracking-tight">
                                    {title}
                                </h1>
                            ) : null}
                            {description ? (
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {description}
                                </p>
                            ) : null}
                        </div>
                        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
                    </div>
                </div>

                <main className="flex-1 px-4 py-6 md:px-6">
                    {props.flash?.error ? (
                        <div className="mb-4 flex items-start justify-between gap-3 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                            <span>{props.flash.error}</span>
                            <Link href="/settings/billing" className="shrink-0 text-red-200 underline hover:text-red-100">
                                Upgrade plan
                            </Link>
                        </div>
                    ) : null}
                    {children}
                </main>
            </div>
            </div>
        </>
    );
}
