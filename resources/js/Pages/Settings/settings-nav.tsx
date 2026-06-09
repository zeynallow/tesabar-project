import { Link } from '@inertiajs/react';
import { CreditCard, Store, User, Users, Webhook } from 'lucide-react';

import { useT } from '@/i18n';
import { cn } from '@/lib/utils';

type Tab = {
    labelKey: string;
    href: string;
    icon: typeof Store;
    routeName: string;
    key: SettingsTab;
};

export type SettingsTab = 'store' | 'team' | 'webhooks' | 'billing' | 'profile';

const TABS: Tab[] = [
    { labelKey: 'settings.store', href: '/settings', icon: Store, routeName: 'settings.index', key: 'store' },
    { labelKey: 'settings.team', href: '/settings/team', icon: Users, routeName: 'settings.team.index', key: 'team' },
    { labelKey: 'settings.webhooks', href: '/settings/webhooks', icon: Webhook, routeName: 'settings.webhooks.index', key: 'webhooks' },
    { labelKey: 'settings.billing', href: '/settings/billing', icon: CreditCard, routeName: 'settings.billing.index', key: 'billing' },
    { labelKey: 'settings.profile', href: '/profile', icon: User, routeName: 'profile.edit', key: 'profile' },
];

export function SettingsNav({ current }: { current: SettingsTab }) {
    const t = useT();
    return (
        <nav className="mb-4 flex items-center gap-1 border-b border-border">
            {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = tab.key === current;
                return (
                    <Link
                        key={tab.href}
                        href={tab.href}
                        className={cn(
                            '-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition-colors',
                            active
                                ? 'border-foreground text-foreground'
                                : 'border-transparent text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <Icon className="h-3.5 w-3.5" />
                        {t(tab.labelKey)}
                    </Link>
                );
            })}
        </nav>
    );
}
