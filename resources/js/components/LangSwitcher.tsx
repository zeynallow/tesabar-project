import { router, usePage } from '@inertiajs/react';
import { Globe } from 'lucide-react';
import { useRef, useState } from 'react';

import { LOCALE_LABELS, type Locale } from '@/i18n';
import type { PageProps } from '@/types';

export function LangSwitcher({ className = '' }: { className?: string }) {
    const { props } = usePage<PageProps>();
    const current = (props.locale ?? 'en') as Locale;
    const supported = (props.supported_locales ?? ['en']) as Locale[];

    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    function select(locale: Locale) {
        setOpen(false);
        router.post(
            route('locale.set'),
            { locale },
            { preserveScroll: true, preserveState: true },
        );
    }

    return (
        <div ref={ref} className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                aria-label="Change language"
            >
                <Globe className="h-3.5 w-3.5" />
                <span className="uppercase">{current}</span>
            </button>

            {open && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
                    <div className="absolute right-0 top-full z-50 mt-1.5 min-w-[130px] overflow-hidden rounded-lg border border-border bg-background shadow-lg">
                        {supported.map((code) => (
                            <button
                                key={code}
                                type="button"
                                onClick={() => select(code)}
                                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-secondary/60 ${
                                    code === current
                                        ? 'font-semibold text-foreground'
                                        : 'text-muted-foreground'
                                }`}
                            >
                                <span className="w-7 font-mono uppercase text-[10px] opacity-60">
                                    {code}
                                </span>
                                {LOCALE_LABELS[code]}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
