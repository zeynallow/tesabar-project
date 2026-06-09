import { Link, router, usePage } from '@inertiajs/react';
import { Check, Globe, Sparkles } from 'lucide-react';
import { PropsWithChildren, ReactNode, useEffect, useState } from 'react';

import { LOCALE_LABELS, type Locale, useLocale } from '@/i18n';
import { PageProps } from '@/types';

type GuestLayoutProps = {
    title?: string;
    description?: string;
    aside?: ReactNode;
};

export default function GuestLayout({
    title,
    description,
    aside,
    children,
}: PropsWithChildren<GuestLayoutProps>) {
    const { props } = usePage<PageProps<{ supported_locales?: string[] }>>();
    const supported = (props.supported_locales ?? ['en']) as Locale[];

    useEffect(() => {
        document.documentElement.classList.add('dark');
    }, []);

    return (
        <div className="relative flex min-h-screen flex-col bg-background text-foreground">
            <div
                className="pointer-events-none absolute inset-0 -z-10 opacity-[0.04]"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
                    backgroundSize: '32px 32px',
                }}
            />
            <div
                className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[480px] opacity-30"
                style={{
                    background:
                        'radial-gradient(60% 50% at 50% 0%, oklch(0.45 0.18 280 / 0.35), transparent 70%)',
                }}
            />

            <header className="flex items-center justify-between px-6 py-5">
                <Link href={route('home')} className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                        <Sparkles className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-semibold">Tesabar</span>
                </Link>
                <LocaleSwitcher supported={supported} />
            </header>

            <main className="relative flex flex-1 items-center justify-center px-6 pb-12">
                <div className="grid w-full max-w-5xl gap-10 lg:grid-cols-2 lg:gap-16">
                    <div className="hidden flex-col justify-center lg:flex">
                        {aside ?? <DefaultAside />}
                    </div>

                    <div className="flex items-center justify-center">
                        <div className="w-full max-w-md">
                            {title ? (
                                <div className="mb-6">
                                    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                                    {description ? (
                                        <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
                                    ) : null}
                                </div>
                            ) : null}
                            <div className="rounded-xl border border-border/60 bg-card/60 p-6 shadow-xl backdrop-blur sm:p-8">
                                {children}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <footer className="px-6 pb-6 text-center text-xs text-muted-foreground">
                © {new Date().getFullYear()} Tesabar
            </footer>
        </div>
    );
}

function DefaultAside() {
    const points = [
        'Spin-to-win, scratch cards, and reward popups',
        'Drop-in widget with a single snippet',
        'Built-in coupon engine and analytics',
    ];
    return (
        <div>
            <p className="mb-3 text-xs uppercase tracking-wide text-muted-foreground">
                Gamification for e-commerce
            </p>
            <h2 className="text-3xl font-semibold leading-tight">
                Turn anonymous visitors into engaged customers.
            </h2>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
                Launch interactive campaigns in minutes — no developer required.
            </p>
            <ul className="mt-6 space-y-2.5">
                {points.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <span className="mt-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary/15 text-primary">
                            <Check className="h-3 w-3" />
                        </span>
                        <span>{p}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function LocaleSwitcher({ supported }: { supported: Locale[] }) {
    const current = useLocale();
    const [open, setOpen] = useState(false);

    const choose = (code: Locale) => {
        setOpen(false);
        if (code === current) return;
        router.post(route('locale.set'), { locale: code }, { preserveScroll: true });
    };

    return (
        <div className="relative">
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card/50 px-2.5 text-xs text-foreground transition-colors hover:bg-accent"
            >
                <Globe className="h-3.5 w-3.5" />
                <span className="font-medium">{LOCALE_LABELS[current]}</span>
            </button>
            {open ? (
                <div className="absolute right-0 top-full z-50 mt-1.5 w-44 overflow-hidden rounded-md border border-border bg-popover shadow-lg">
                    {supported.map((code) => (
                        <button
                            key={code}
                            type="button"
                            onClick={() => choose(code)}
                            className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors hover:bg-accent ${
                                code === current ? 'text-foreground' : 'text-muted-foreground'
                            }`}
                        >
                            <span>{LOCALE_LABELS[code]}</span>
                            <span className="text-[10px] uppercase tracking-wide">{code}</span>
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}
