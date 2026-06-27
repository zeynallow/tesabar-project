import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';

import { az } from './az';
import { en, type Dictionary } from './en';
import { ru } from './ru';
import { tr } from './tr';

export type Locale = 'en' | 'az' | 'ru' | 'tr';

const DICTIONARIES: Record<Locale, Dictionary> = { en, az, ru, tr };

export const LOCALE_LABELS: Record<Locale, string> = {
    en: 'English',
    az: 'Azərbaycan',
    ru: 'Русский',
    tr: 'Türkçe',
};

type Path = string;

function get(obj: any, path: Path): string | undefined {
    return path.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

function interpolate(template: string, params?: Record<string, string | number>): string {
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}

type I18nContext = {
    locale: Locale;
    setLocale: (locale: Locale) => void;
    t: (path: Path, params?: Record<string, string | number>) => string;
};

const Ctx = createContext<I18nContext>({ locale: 'en', setLocale: () => {}, t: (p) => p });

function readInitialLocale(): Locale {
    if (typeof document === 'undefined') return 'en';
    const el = document.getElementById('app');
    const data = el?.getAttribute('data-page');
    if (!data) return 'en';
    try {
        const page = JSON.parse(data);
        const raw = page?.props?.locale;
        return raw && raw in DICTIONARIES ? (raw as Locale) : 'en';
    } catch {
        return 'en';
    }
}

export function I18nProvider({ children }: { children: ReactNode }) {
    const [locale, setLocale] = useState<Locale>(() => readInitialLocale());

    useEffect(() => {
        return router.on('navigate', (event: any) => {
            const raw = event?.detail?.page?.props?.locale;
            if (raw && raw in DICTIONARIES) {
                setLocale(raw as Locale);
            }
        });
    }, []);

    const value = useMemo<I18nContext>(() => {
        const dict = DICTIONARIES[locale];
        const fallback = DICTIONARIES.en;
        return {
            locale,
            setLocale,
            t: (path, params) => {
                const v = get(dict, path) ?? get(fallback, path);
                return typeof v === 'string' ? interpolate(v, params) : path;
            },
        };
    }, [locale, setLocale]);

    return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useT(): I18nContext['t'] {
    return useContext(Ctx).t;
}

export function useLocale(): Locale {
    return useContext(Ctx).locale;
}

export function useSetLocale(): (locale: Locale) => void {
    return useContext(Ctx).setLocale;
}
