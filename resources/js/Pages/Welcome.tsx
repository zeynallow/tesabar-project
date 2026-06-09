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

import { PageProps, Plan } from '@/types';
import { InteractiveWheel } from './Landing/interactive-wheel';

type WelcomeProps = PageProps<{
    canLogin: boolean;
    canRegister: boolean;
    plans: Plan[];
}>;

export default function Welcome({ auth, canLogin, canRegister, plans }: WelcomeProps) {
    useEffect(() => {
        document.documentElement.classList.add('dark');
    }, []);

    const primaryCta = auth.user
        ? { href: route('dashboard'), label: 'Open dashboard' }
        : { href: route('register'), label: 'Start free' };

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
                    <a href="#features" className="transition-colors hover:text-foreground">Features</a>
                    <a href="#games" className="transition-colors hover:text-foreground">Games</a>
                    <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
                    <Link href="/pricing" className="transition-colors hover:text-foreground">Pricing</Link>
                    <a href="#faq" className="transition-colors hover:text-foreground">FAQ</a>
                </nav>

                <div className="flex items-center gap-2">
                    {auth.user ? (
                        <Link
                            href={route('dashboard')}
                            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                        >
                            Dashboard
                        </Link>
                    ) : (
                        <>
                            {canLogin ? (
                                <Link
                                    href={route('login')}
                                    className="rounded-md px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    Sign in
                                </Link>
                            ) : null}
                            {canRegister ? (
                                <Link
                                    href={route('register')}
                                    className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                                >
                                    Get started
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
    return (
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 md:px-6 md:pb-24 md:pt-24">
            <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
                <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-secondary/60 px-3 py-1 text-[11px] text-muted-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Now in public beta — invite codes welcome
                    </div>
                    <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
                        Turn every visitor into a
                        <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-300 bg-clip-text text-transparent"> player</span>.
                        Not a bounce.
                    </h1>
                    <p className="mt-5 max-w-xl text-pretty text-base text-muted-foreground md:text-lg">
                        Tesabar is a drop-in gamification layer for any storefront. Spin-to-win,
                        scratch cards and mystery boxes — fully managed, conversion-first, and
                        wired into your CRM with one snippet.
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
                                See how it works
                            </a>
                        ) : null}
                    </div>
                    <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-border/60 pt-6">
                        <Stat value="+38%" label="email opt-in" />
                        <Stat value="+19%" label="checkout conv." />
                        <Stat value="<5min" label="time to install" />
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
    const items = ['SHOPIFY', 'WOOCOMMERCE', 'MAGENTO', 'BIGCOMMERCE', 'CUSTOM HTML', 'NEXT.JS'];
    return (
        <section className="border-y border-border/60 bg-secondary/20 py-8">
            <div className="mx-auto max-w-6xl px-4 md:px-6">
                <p className="text-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                    Drops into any storefront stack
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


const FEATURES = [
    {
        icon: Zap,
        title: 'Plug & play snippet',
        body: 'One script tag, Shadow-DOM-isolated. Zero CSS conflicts with your storefront theme.',
    },
    {
        icon: Layers,
        title: 'Composable campaigns',
        body: 'Audience rules, page targeting, exit-intent, scroll & cart triggers — combinable per campaign.',
    },
    {
        icon: Gift,
        title: 'Rewards that matter',
        body: 'Coupons, free shipping, gift products, cashback and points — each with usage caps and expiry.',
    },
    {
        icon: BarChart3,
        title: 'Honest analytics',
        body: 'Daily-aggregated impressions, spins, wins and redemptions. No vanity metrics.',
    },
    {
        icon: ShieldCheck,
        title: 'Fraud-resistant',
        body: 'Signed participant tokens, per-user limits, store-scoped secrets and idempotent redemption.',
    },
    {
        icon: Gauge,
        title: 'Built for scale',
        body: 'Multi-tenant by default. Per-store branding, currencies and timezones with first-class isolation.',
    },
];

function Features() {
    return (
        <section id="features" className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
            <SectionHeader
                eyebrow="Why Tesabar"
                title="Conversion mechanics, without the developer ticket"
                description="Everything you need to launch and iterate gamified offers — and nothing you don't."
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

const STEPS = [
    {
        title: 'Design the offer',
        body: 'Pick a game type, define slices or cards, attach rewards with caps and expiry rules.',
    },
    {
        title: 'Target the moment',
        body: 'Audience rules + triggers (exit-intent, scroll, cart-value) decide who sees what, when.',
    },
    {
        title: 'Drop the snippet',
        body: 'One <script> tag installs the widget. It auto-bootstraps and reports back to Tesabar.',
    },
    {
        title: 'Measure and iterate',
        body: 'Daily metrics, conversion rates and redemption rates feed an editor-friendly dashboard.',
    },
];

function HowItWorks() {
    return (
        <section id="how" className="border-t border-border/60 bg-secondary/10">
            <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
                <SectionHeader
                    eyebrow="How it works"
                    title="Launch a campaign in an afternoon"
                />
                <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {STEPS.map((s, i) => (
                        <li
                            key={s.title}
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

const GAMES = [
    {
        icon: Sparkles,
        name: 'Fortune Wheel',
        status: 'Live',
        body: 'Classic spin-to-win with weighted slices, branded colors and configurable spin sounds.',
    },
    {
        icon: Boxes,
        name: 'Scratch Card',
        status: 'Beta',
        body: 'Canvas-based scratch mechanic with revealed reward tiles. Touch & mouse, mobile-first.',
    },
    {
        icon: Puzzle,
        name: 'Mystery Box',
        status: 'Soon',
        body: 'Pick one of N boxes — a low-cognition game perfect for first-time visitors.',
    },
];

function GameTypes() {
    return (
        <section id="games" className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
            <SectionHeader
                eyebrow="Game library"
                title="More than a wheel"
                description="Start with the format your audience expects, then A/B test new mechanics from the same dashboard."
            />
            <div className="mt-12 grid gap-4 md:grid-cols-3">
                {GAMES.map((g) => {
                    const Icon = g.icon;
                    const statusTone =
                        g.status === 'Live'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : g.status === 'Beta'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-secondary text-muted-foreground border-border';
                    return (
                        <div
                            key={g.name}
                            className="flex flex-col rounded-xl border border-border/80 bg-card/40 p-5"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/80">
                                    <Icon className="h-4 w-4" />
                                </div>
                                <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide ${statusTone}`}
                                >
                                    {g.status}
                                </span>
                            </div>
                            <h3 className="mt-4 text-sm font-semibold tracking-tight">{g.name}</h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                                {g.body}
                            </p>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}


function Pricing({ primaryCta, plans }: { primaryCta: Cta; plans: Plan[] }) {
    const highlightSlug = plans.length >= 2 ? plans[Math.floor(plans.length / 2)].slug : null;

    return (
        <section id="pricing" className="border-t border-border/60 bg-secondary/10">
            <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
                <SectionHeader
                    eyebrow="Pricing"
                    title="Simple, usage-aligned pricing"
                    description="Pay for impressions, not seats. Cancel anytime."
                />
                <div className="mt-12 grid gap-4 md:grid-cols-3">
                    {plans.map((p) => {
                        const highlight = p.slug === highlightSlug;
                        const isFree = p.monthly_price_cents === 0;
                        const price = isFree ? 'Free' : `$${(p.monthly_price_cents / 100).toFixed(0)}`;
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
                                        Most popular
                                    </span>
                                ) : null}
                                <h3 className="text-sm font-semibold tracking-tight">{p.name}</h3>
                                <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>
                                <div className="mt-4 flex items-baseline gap-1.5">
                                    <span className="text-3xl font-semibold tracking-tight">{price}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {isFree ? 'forever' : '/ month'}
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
                                    {isFree ? 'Start free' : 'Start trial'}
                                </Link>
                            </div>
                        );
                    })}
                </div>
                <p className="mt-8 text-center text-xs text-muted-foreground">
                    Want a deeper breakdown?{' '}
                    <Link href="/pricing" className="text-foreground underline-offset-4 hover:underline">
                        See full pricing comparison →
                    </Link>
                </p>
            </div>
        </section>
    );
}

const FAQS = [
    {
        q: 'Will the widget slow down my store?',
        a: 'No. The script is loaded asynchronously, lives in a Shadow DOM, and the entire bundle is under 6 KB gzipped. It only fetches data when a campaign actually matches.',
    },
    {
        q: 'Does it work with Shopify, WooCommerce or my custom stack?',
        a: 'Yes. Tesabar is storefront-agnostic. If you can paste a <script> tag before </body>, it works — including headless Next.js / Nuxt setups.',
    },
    {
        q: 'How are coupon codes generated and redeemed?',
        a: 'We mint unique codes per winner with configurable prefix and expiry. Your storefront calls a single signed endpoint to mark a code as used — idempotent by design.',
    },
    {
        q: 'Is it GDPR-friendly?',
        a: 'We only collect first-party event data with a privacy-preserving fingerprint. No third-party cookies, no cross-site tracking. You own the participant data.',
    },
    {
        q: 'Can I self-host?',
        a: 'Business plan customers can self-host the Laravel app and CDN-deliver the widget. Reach out and we will walk through the deployment.',
    },
];

function FAQ() {
    return (
        <section id="faq" className="mx-auto max-w-3xl px-4 py-20 md:px-6 md:py-28">
            <SectionHeader eyebrow="FAQ" title="Frequently asked questions" />
            <div className="mt-10 divide-y divide-border/60 rounded-xl border border-border/80 bg-card/40">
                {FAQS.map((item) => (
                    <details key={item.q} className="group px-5 py-4">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                            <span>{item.q}</span>
                            <span className="text-muted-foreground transition-transform group-open:rotate-45">
                                +
                            </span>
                        </summary>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            {item.a}
                        </p>
                    </details>
                ))}
            </div>
        </section>
    );
}

function FinalCta({ primaryCta }: { primaryCta: Cta }) {
    return (
        <section className="mx-auto max-w-6xl px-4 pb-24 md:px-6">
            <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-background p-10 md:p-16">
                <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
                <div className="relative max-w-2xl">
                    <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-4xl">
                        Ship gamification this week, not this quarter.
                    </h2>
                    <p className="mt-3 text-base text-muted-foreground">
                        Spin up your first campaign in minutes. Free plan, no credit card.
                    </p>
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
                            See pricing
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}

function SiteFooter() {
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
                        © {year} — Gamification for e-commerce
                    </span>
                </div>
                <nav className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <a href="#features" className="hover:text-foreground">Features</a>
                    <a href="#games" className="hover:text-foreground">Games</a>
                    <a href="#pricing" className="hover:text-foreground">Pricing</a>
                    <a href="#faq" className="hover:text-foreground">FAQ</a>
                </nav>
            </div>
        </footer>
    );
}

