import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Check, Minus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useT } from '@/i18n';
import { LangSwitcher } from '@/components/LangSwitcher';
import { PageProps, Plan } from '@/types';

type PricingProps = PageProps<{
    canLogin: boolean;
    canRegister: boolean;
    plans: Plan[];
}>;

type Cycle = 'monthly' | 'yearly';

const LIMIT_ORDER = [
    'max_campaigns',
    'max_games',
    'max_rewards',
    'max_monthly_spins',
    'max_team_members',
    'max_webhooks',
    'max_stores',
];

function formatLimit(value: number | null | undefined, unlimited: string): string {
    if (value === null || value === undefined) return unlimited;
    if (value === 0) return '—';
    return value.toLocaleString();
}

export default function Pricing({ auth, canLogin, canRegister, plans }: PricingProps) {
    const t = useT();
    const [cycle, setCycle] = useState<Cycle>('monthly');

    useEffect(() => {
        document.documentElement.classList.add('dark');
    }, []);

    const cta = auth.user
        ? { href: route('settings.billing.index'), label: t('pricing_page.go_to_billing') }
        : { href: route('register'), label: t('pricing_page.start_free') };

    const highlightSlug = plans.length >= 2 ? plans[Math.floor(plans.length / 2)].slug : null;

    const LIMIT_LABELS: Record<string, string> = {
        max_campaigns: t('pricing_page.limit_campaigns'),
        max_games: t('pricing_page.limit_games'),
        max_rewards: t('pricing_page.limit_rewards'),
        max_team_members: t('pricing_page.limit_team'),
        max_monthly_spins: t('pricing_page.limit_spins'),
        max_webhooks: t('pricing_page.limit_webhooks'),
        max_stores: t('pricing_page.limit_stores'),
    };

    function formatPrice(cents: number, cycleVal: Cycle, monthlyCents: number) {
        if (cents === 0) return { amount: t('pricing_page.free'), cadence: t('pricing_page.forever') };
        if (cycleVal === 'yearly') {
            return {
                amount: `$${(cents / 12 / 100).toFixed(0)}`,
                cadence: t('pricing_page.per_mo_yearly'),
            };
        }
        return { amount: `$${(cents / 100).toFixed(0)}`, cadence: t('pricing_page.per_month') };
    }

    return (
        <>
            <Head title="Pricing — Tesabar" />
            <div className="relative min-h-screen bg-background text-foreground">
                <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-lg">
                    <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-6">
                        <Link href="/" className="flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                                <Sparkles className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-semibold tracking-tight">Tesabar</span>
                        </Link>
                        <div className="flex items-center gap-2">
                            <LangSwitcher />
                            {auth.user ? (
                                <Link href={route('dashboard')} className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90">
                                    {t('nav.dashboard')}
                                </Link>
                            ) : (
                                <>
                                    {canLogin ? (
                                        <Link href={route('login')} className="rounded-md px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">
                                            {t('auth.sign_in')}
                                        </Link>
                                    ) : null}
                                    {canRegister ? (
                                        <Link href={route('register')} className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90">
                                            {t('auth.register')}
                                        </Link>
                                    ) : null}
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
                    <div className="text-center">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-400">
                            {t('landing.pricing_eyebrow')}
                        </p>
                        <h1 className="mt-3 text-balance text-4xl font-semibold leading-[1.1] tracking-tight md:text-5xl">
                            {t('pricing_page.title')}
                        </h1>
                        <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground md:text-base">
                            {t('pricing_page.desc')}
                        </p>

                        <div className="mt-8 inline-flex items-center rounded-full border border-border bg-secondary/40 p-1 text-xs">
                            {(['monthly', 'yearly'] as Cycle[]).map((c) => (
                                <button
                                    key={c}
                                    type="button"
                                    onClick={() => setCycle(c)}
                                    className={`relative rounded-full px-3.5 py-1.5 capitalize transition-colors ${
                                        cycle === c ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'
                                    }`}
                                >
                                    {c === 'monthly' ? t('billing.monthly') : t('billing.yearly')}
                                    {c === 'yearly' ? (
                                        <span className="ml-1.5 rounded-sm bg-emerald-500/20 px-1 py-0.5 text-[9px] font-semibold text-emerald-300">
                                            -17%
                                        </span>
                                    ) : null}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-12 grid gap-4 md:grid-cols-3">
                        {plans.map((p) => {
                            const highlight = p.slug === highlightSlug;
                            const priceCents = cycle === 'yearly' && p.yearly_price_cents !== null
                                ? p.yearly_price_cents
                                : p.monthly_price_cents;
                            const pricing = formatPrice(priceCents, cycle, p.monthly_price_cents);
                            return (
                                <div
                                    key={p.id}
                                    className={`relative flex flex-col rounded-xl border p-6 ${
                                        highlight
                                            ? 'border-indigo-500/60 bg-gradient-to-b from-indigo-500/10 via-card/40 to-card/40'
                                            : 'border-border/80 bg-card/40'
                                    }`}
                                >
                                    {highlight ? (
                                        <span className="absolute -top-2.5 left-6 rounded-full border border-indigo-500/60 bg-background px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300">
                                            {t('pricing_page.most_popular')}
                                        </span>
                                    ) : null}
                                    <h3 className="text-sm font-semibold tracking-tight">{p.name}</h3>
                                    <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                                    <div className="mt-4 flex items-baseline gap-1.5">
                                        <span className="text-3xl font-semibold tracking-tight">{pricing.amount}</span>
                                        <span className="text-xs text-muted-foreground">{pricing.cadence}</span>
                                    </div>
                                    <ul className="mt-5 space-y-2 text-sm">
                                        {p.features.map((f) => (
                                            <li key={f} className="flex items-start gap-2 text-muted-foreground">
                                                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                                <span>{f}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    <Link
                                        href={cta.href}
                                        className={`mt-6 inline-flex items-center justify-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 ${
                                            highlight
                                                ? 'bg-primary text-primary-foreground'
                                                : 'border border-border bg-secondary/40 text-foreground'
                                        }`}
                                    >
                                        {p.monthly_price_cents === 0 ? t('pricing_page.start_free') : cta.label}
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-16">
                        <h2 className="text-center text-lg font-semibold tracking-tight">
                            {t('pricing_page.compare_title')}
                        </h2>
                        <div className="mt-6 overflow-hidden rounded-xl border border-border/80 bg-card/40">
                            <table className="w-full text-sm">
                                <thead className="border-b border-border bg-secondary/40 text-[10px] uppercase tracking-wide text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3 text-left font-medium">{t('pricing_page.limit_col')}</th>
                                        {plans.map((p) => (
                                            <th key={p.id} className="px-4 py-3 text-left font-medium">{p.name}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {LIMIT_ORDER.map((key) => (
                                        <tr key={key} className="border-b border-border last:border-0">
                                            <td className="px-4 py-3 text-muted-foreground">{LIMIT_LABELS[key]}</td>
                                            {plans.map((p) => {
                                                const v = p.limits?.[key];
                                                return (
                                                    <td key={p.id} className="px-4 py-3">
                                                        {v === 0 ? (
                                                            <Minus className="h-3.5 w-3.5 text-muted-foreground/50" />
                                                        ) : (
                                                            <span className={v === null || v === undefined ? 'text-emerald-400' : 'text-foreground'}>
                                                                {formatLimit(v, t('pricing_page.unlimited'))}
                                                            </span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="mt-16 rounded-xl border border-border/80 bg-card/40 p-8 text-center">
                        <h2 className="text-xl font-semibold tracking-tight">{t('pricing_page.custom_title')}</h2>
                        <p className="mt-2 text-sm text-muted-foreground">{t('pricing_page.custom_desc')}</p>
                        <a
                            href="mailto:hello@tesabar.com"
                            className="mt-5 inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/40 px-4 py-2 text-sm hover:bg-secondary"
                        >
                            {t('pricing_page.contact_sales')}
                            <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                    </div>
                </main>

                <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
                    © {new Date().getFullYear()} Tesabar · <Link href="/" className="hover:text-foreground">Home</Link>
                </footer>
            </div>
        </>
    );
}
