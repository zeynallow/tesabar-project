import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    BarChart3,
    Boxes,
    Check,
    Gauge,
    Gift,
    Layers,
    Puzzle,
    ShieldCheck,
    Sparkles,
    Zap,
} from 'lucide-react';
import { useEffect } from 'react';

import { useT } from '@/i18n';
import { LangSwitcher } from '@/components/LangSwitcher';
import { PageProps, Plan } from '@/types';
import { InteractiveWheel } from './Landing/interactive-wheel';

type WelcomeProps = PageProps<{
    canLogin: boolean;
    canRegister: boolean;
    plans: Plan[];
}>;

export default function Welcome({ auth, canLogin, canRegister, plans }: WelcomeProps) {
    const t = useT();

    useEffect(() => {
        document.documentElement.classList.add('dark');
    }, []);

    const primaryCta = auth.user
        ? { href: route('dashboard'), label: t('landing.hero_cta_primary_user') }
        : { href: route('register'), label: t('landing.hero_cta_primary') };

    return (
        <>
            <Head title="Tesabar — Gamification for e-commerce" />

            <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
                <BackgroundGrid />

                <SiteNav auth={auth} canLogin={canLogin} canRegister={canRegister} />

                <main className="relative z-10">
                    <Hero primaryCta={primaryCta} canLogin={canLogin} />
                    <LogosStrip />
                    <Features />
                    <HowItWorks />
                    <GameTypes />
                    <Pricing primaryCta={primaryCta} plans={plans} />
                    <FAQ />
                    <FinalCta primaryCta={primaryCta} />
                </main>

                <SiteFooter />
            </div>
        </>
    );
}

function BackgroundGrid() {
    return (
        <>
            <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[600px] bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.18),transparent_60%)]" />
            <div
                className="pointer-events-none absolute inset-0 -z-10 opacity-[0.08]"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
                    backgroundSize: '48px 48px',
                    maskImage:
                        'radial-gradient(ellipse at top, black 30%, transparent 75%)',
                }}
            />
        </>
    );
}

function SiteNav({
    auth,
    canLogin,
    canRegister,
}: {
    auth: WelcomeProps['auth'];
    canLogin: boolean;
    canRegister: boolean;
}) {
    const t = useT();
    return (
        <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-lg">
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:px-6">
                <Link href="/" className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <Sparkles className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-semibold tracking-tight">Tesabar</span>
                </Link>

                <nav className="hidden items-center gap-6 text-xs text-muted-foreground md:flex">
                    <a href="#features" className="transition-colors hover:text-foreground">{t('landing.nav_features')}</a>
                    <a href="#games" className="transition-colors hover:text-foreground">{t('landing.nav_games')}</a>
                    <a href="#how" className="transition-colors hover:text-foreground">{t('landing.nav_how')}</a>
                    <Link href="/pricing" className="transition-colors hover:text-foreground">{t('billing.available_plans')}</Link>
                    <a href="#faq" className="transition-colors hover:text-foreground">{t('landing.nav_faq')}</a>
                </nav>

                <div className="flex items-center gap-2">
                    <LangSwitcher />
                    {auth.user ? (
                        <Link
                            href={route('dashboard')}
                            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                        >
                            {t('nav.dashboard')}
                        </Link>
                    ) : (
                        <>
                            {canLogin ? (
                                <Link
                                    href={route('login')}
                                    className="rounded-md px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    {t('auth.sign_in')}
                                </Link>
                            ) : null}
                            {canRegister ? (
                                <Link
                                    href={route('register')}
                                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                                >
                                    {t('auth.register')}
                                </Link>
                            ) : null}
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}

type Cta = { href: string; label: string };

function Hero({ primaryCta, canLogin }: { primaryCta: Cta; canLogin: boolean }) {
    const t = useT();
    return (
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 md:px-6 md:pb-24 md:pt-24">
            <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
                <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-secondary/60 px-3 py-1 text-[11px] text-muted-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {t('landing.badge')}
                    </div>
                    <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
                        {t('landing.hero_headline_1')}
                        <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-300 bg-clip-text text-transparent"> {t('landing.hero_headline_player')}</span>.{' '}
                        {t('landing.hero_headline_2')}
                    </h1>
                    <p className="mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
                        {t('landing.hero_body')}
                    </p>
                    <div className="mt-7 flex flex-wrap items-center gap-3">
                        <Link
                            href={primaryCta.href}
                            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                        >
                            {primaryCta.label}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                        {canLogin ? (
                            <a
                                href="#how"
                                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/40 px-4 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                            >
                                {t('landing.see_how')}
                            </a>
                        ) : null}
                    </div>
                    <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-border/60 pt-6">
                        <Stat value="+38%" label={t('landing.stat_email_optin')} />
                        <Stat value="+19%" label={t('landing.stat_checkout')} />
                        <Stat value="<5min" label={t('landing.stat_install')} />
                    </dl>
                </div>
                <div className="relative">
                    <InteractiveWheel />
                </div>
            </div>
        </section>
    );
}

function Stat({ value, label }: { value: string; label: string }) {
    return (
        <div>
            <dt className="text-2xl font-semibold tracking-tight md:text-3xl">{value}</dt>
            <dd className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                {label}
            </dd>
        </div>
    );
}

function LogosStrip() {
    const t = useT();
    const items = ['SHOPIFY', 'WOOCOMMERCE', 'MAGENTO', 'BIGCOMMERCE', 'CUSTOM HTML', 'NEXT.JS'];
    return (
        <section className="border-y border-border/60 bg-secondary/20 py-8">
            <div className="mx-auto max-w-6xl px-4 md:px-6">
                <p className="text-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                    {t('landing.logos_label')}
                </p>
                <div className="mt-5 grid grid-cols-3 gap-4 text-center text-xs font-semibold tracking-[0.18em] text-muted-foreground/80 md:grid-cols-6">
                    {items.map((item) => (
                        <div key={item} className="opacity-70 transition-opacity hover:opacity-100">
                            {item}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function Features() {
    const t = useT();
    const FEATURES = [
        { icon: Zap, title: t('landing.feature_snippet_title'), body: t('landing.feature_snippet_body') },
        { icon: Layers, title: t('landing.feature_campaigns_title'), body: t('landing.feature_campaigns_body') },
        { icon: Gift, title: t('landing.feature_rewards_title'), body: t('landing.feature_rewards_body') },
        { icon: BarChart3, title: t('landing.feature_analytics_title'), body: t('landing.feature_analytics_body') },
        { icon: ShieldCheck, title: t('landing.feature_fraud_title'), body: t('landing.feature_fraud_body') },
        { icon: Gauge, title: t('landing.feature_scale_title'), body: t('landing.feature_scale_body') },
    ];
    return (
        <section id="features" className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
            <SectionHeader
                eyebrow={t('landing.features_eyebrow')}
                title={t('landing.features_title')}
                description={t('landing.features_desc')}
            />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {FEATURES.map((f) => {
                    const Icon = f.icon;
                    return (
                        <div
                            key={f.title}
                            className="group rounded-xl border border-border/80 bg-card/40 p-5 transition-colors hover:bg-card/70"
                        >
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/80 text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                                <Icon className="h-4 w-4" />
                            </div>
                            <h3 className="mt-4 text-sm font-semibold tracking-tight">{f.title}</h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                                {f.body}
                            </p>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

function SectionHeader({
    eyebrow,
    title,
    description,
}: {
    eyebrow: string;
    title: string;
    description?: string;
}) {
    return (
        <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.2em] text-indigo-300/80">{eyebrow}</p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight md:text-4xl">
                {title}
            </h2>
            {description ? (
                <p className="mt-3 text-base text-muted-foreground">{description}</p>
            ) : null}
        </div>
    );
}

function HowItWorks() {
    const t = useT();
    const STEPS = [
        { title: t('landing.step1_title'), body: t('landing.step1_body') },
        { title: t('landing.step2_title'), body: t('landing.step2_body') },
        { title: t('landing.step3_title'), body: t('landing.step3_body') },
        { title: t('landing.step4_title'), body: t('landing.step4_body') },
    ];
    return (
        <section id="how" className="border-t border-border/60 bg-secondary/10">
            <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
                <SectionHeader
                    eyebrow={t('landing.how_eyebrow')}
                    title={t('landing.how_title')}
                />
                <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {STEPS.map((s, i) => (
                        <li
                            key={i}
                            className="relative rounded-xl border border-border/80 bg-card/40 p-5"
                        >
                            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-xs font-semibold text-foreground">
                                {String(i + 1).padStart(2, '0')}
                            </div>
                            <h3 className="mt-4 text-sm font-semibold tracking-tight">{s.title}</h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                                {s.body}
                            </p>
                        </li>
                    ))}
                </ol>
                <div className="mt-10 overflow-hidden rounded-xl border border-border/80 bg-background">
                    <div className="flex items-center gap-2 border-b border-border/60 bg-secondary/40 px-3 py-2">
                        <div className="flex gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
                            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                        </div>
                        <span className="ml-2 text-[11px] text-muted-foreground">
                            shop.example.com — install snippet
                        </span>
                    </div>
                    <pre className="overflow-x-auto p-4 text-[12px] leading-relaxed text-muted-foreground">
                        <code className="font-mono">{`<script async
  src="https://app.tesabar.com/widget/tesabar.js"
  data-key="pk_live_••••••••••••••••"
  data-api-url="https://app.tesabar.com/api"></script>`}</code>
                    </pre>
                </div>
            </div>
        </section>
    );
}

function GameTypes() {
    const t = useT();
    const GAMES = [
        { icon: Sparkles, name: t('landing.game_wheel_name'), statusKey: 'live', body: t('landing.game_wheel_body') },
        { icon: Boxes, name: t('landing.game_scratch_name'), statusKey: 'beta', body: t('landing.game_scratch_body') },
        { icon: Puzzle, name: t('landing.game_mystery_name'), statusKey: 'soon', body: t('landing.game_mystery_body') },
    ];
    const statusLabels: Record<string, string> = {
        live: t('landing.status_live'),
        beta: t('landing.status_beta'),
        soon: t('landing.status_soon'),
    };
    const statusTones: Record<string, string> = {
        live: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        beta: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        soon: 'bg-secondary text-muted-foreground border-border',
    };
    return (
        <section id="games" className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
            <SectionHeader
                eyebrow={t('landing.games_eyebrow')}
                title={t('landing.games_title')}
                description={t('landing.games_desc')}
            />
            <div className="mt-12 grid gap-4 md:grid-cols-3">
                {GAMES.map((g) => {
                    const Icon = g.icon;
                    return (
                        <div
                            key={g.name}
                            className="flex flex-col rounded-xl border border-border/80 bg-card/40 p-5"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/80">
                                    <Icon className="h-4 w-4" />
                                </div>
                                <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide ${statusTones[g.statusKey]}`}>
                                    {statusLabels[g.statusKey]}
                                </span>
                            </div>
                            <h3 className="mt-4 text-sm font-semibold tracking-tight">{g.name}</h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{g.body}</p>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}


function Pricing({ primaryCta, plans }: { primaryCta: Cta; plans: Plan[] }) {
    const t = useT();
    const highlightSlug = plans.length >= 2 ? plans[Math.floor(plans.length / 2)].slug : null;

    return (
        <section id="pricing" className="border-t border-border/60 bg-secondary/10">
            <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
                <SectionHeader
                    eyebrow={t('landing.pricing_eyebrow')}
                    title={t('landing.pricing_title')}
                    description={t('landing.pricing_desc')}
                />
                <div className="mt-12 grid gap-4 md:grid-cols-3">
                    {plans.map((p) => {
                        const highlight = p.slug === highlightSlug;
                        const isFree = p.monthly_price_cents === 0;
                        const price = isFree ? t('landing.price_free') : `$${(p.monthly_price_cents / 100).toFixed(0)}`;
                        return (
                            <div
                                key={p.id}
                                className={`relative flex flex-col rounded-xl border p-6 ${
                                    highlight
                                        ? 'border-indigo-500/60 bg-gradient-to-b from-indigo-500/10 via-card/40 to-card/40 shadow-[0_0_0_1px_rgba(99,102,241,0.2),0_20px_60px_-20px_rgba(99,102,241,0.4)]'
                                        : 'border-border/80 bg-card/40'
                                }`}
                            >
                                {highlight ? (
                                    <span className="absolute -top-2.5 left-6 rounded-full border border-indigo-500/60 bg-background px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300">
                                        {t('landing.most_popular')}
                                    </span>
                                ) : null}
                                <h3 className="text-sm font-semibold tracking-tight">{p.name}</h3>
                                <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                                <div className="mt-4 flex items-baseline gap-1.5">
                                    <span className="text-3xl font-semibold tracking-tight">{price}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {isFree ? t('landing.price_forever') : t('landing.price_per_month')}
                                    </span>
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
                                    href={primaryCta.href}
                                    className={`mt-6 inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 ${
                                        highlight
                                            ? 'bg-primary text-primary-foreground'
                                            : 'border border-border bg-secondary/40 text-foreground'
                                    }`}
                                >
                                    {isFree ? t('landing.start_free') : t('landing.start_trial')}
                                </Link>
                            </div>
                        );
                    })}
                </div>
                <p className="mt-8 text-center text-xs text-muted-foreground">
                    {t('landing.pricing_more')}{' '}
                    <Link href="/pricing" className="text-foreground underline-offset-4 hover:underline">
                        {t('landing.pricing_full')}
                    </Link>
                </p>
            </div>
        </section>
    );
}

function FAQ() {
    const t = useT();
    const FAQS = [
        { q: t('landing.faq1_q'), a: t('landing.faq1_a') },
        { q: t('landing.faq2_q'), a: t('landing.faq2_a') },
        { q: t('landing.faq3_q'), a: t('landing.faq3_a') },
        { q: t('landing.faq4_q'), a: t('landing.faq4_a') },
        { q: t('landing.faq5_q'), a: t('landing.faq5_a') },
    ];
    return (
        <section id="faq" className="mx-auto max-w-3xl px-4 py-20 md:px-6 md:py-28">
            <SectionHeader eyebrow={t('landing.faq_eyebrow')} title={t('landing.faq_title')} />
            <div className="mt-10 divide-y divide-border/60 rounded-xl border border-border/80 bg-card/40">
                {FAQS.map((item, i) => (
                    <details key={i} className="group px-5 py-4">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                            <span>{item.q}</span>
                            <span className="text-muted-foreground transition-transform group-open:rotate-45">+</span>
                        </summary>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                    </details>
                ))}
            </div>
        </section>
    );
}

function FinalCta({ primaryCta }: { primaryCta: Cta }) {
    const t = useT();
    return (
        <section className="mx-auto max-w-6xl px-4 pb-24 md:px-6">
            <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-background p-10 md:p-16">
                <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
                <div className="relative max-w-2xl">
                    <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
                        {t('landing.final_title')}
                    </h2>
                    <p className="mt-3 text-base text-muted-foreground">{t('landing.final_body')}</p>
                    <div className="mt-7 flex flex-wrap items-center gap-3">
                        <Link
                            href={primaryCta.href}
                            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                        >
                            {primaryCta.label}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                        <a
                            href="#pricing"
                            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/40 px-4 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                        >
                            {t('landing.see_pricing')}
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}

function SiteFooter() {
    const t = useT();
    const year = new Date().getFullYear();
    return (
        <footer className="border-t border-border/60">
            <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 md:flex-row md:items-center md:px-6">
                <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <Sparkles className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-semibold tracking-tight">Tesabar</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                        © {year} — {t('landing.footer_tagline')}
                    </span>
                </div>
                <nav className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <a href="#features" className="hover:text-foreground">{t('landing.nav_features')}</a>
                    <a href="#games" className="hover:text-foreground">{t('landing.nav_games')}</a>
                    <a href="#pricing" className="hover:text-foreground">{t('landing.pricing_eyebrow')}</a>
                    <a href="#faq" className="hover:text-foreground">{t('landing.nav_faq')}</a>
                </nav>
            </div>
        </footer>
    );
}

