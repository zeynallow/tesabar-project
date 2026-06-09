import { useForm, usePage } from '@inertiajs/react';
import { Languages } from 'lucide-react';
import { FormEventHandler } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LOCALE_LABELS, type Locale, useT } from '@/i18n';
import { PageProps } from '@/types';

export function LanguageCard() {
    const t = useT();
    const { props } = usePage<PageProps<{ locale: string; supported_locales: string[] }>>();
    const supported = (props.supported_locales ?? ['en']) as Locale[];

    const { data, setData, patch, processing, recentlySuccessful } = useForm({
        locale: (props.locale ?? 'en') as Locale,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('profile.locale'), { preserveScroll: true });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Languages className="h-4 w-4" />
                    {t('settings.language')}
                </CardTitle>
                <CardDescription>{t('settings.language_description')}</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                        {supported.map((code) => (
                            <button
                                key={code}
                                type="button"
                                onClick={() => setData('locale', code)}
                                className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm transition-colors ${
                                    data.locale === code
                                        ? 'border-primary bg-primary/10 text-foreground'
                                        : 'border-border bg-background text-muted-foreground hover:bg-muted/40'
                                }`}
                            >
                                <span className="font-medium">{LOCALE_LABELS[code]}</span>
                                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{code}</span>
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-3">
                        <Button type="submit" size="sm" disabled={processing}>
                            {t('common.save')}
                        </Button>
                        {recentlySuccessful ? (
                            <span className="text-xs text-emerald-400">{t('common.save')} ✓</span>
                        ) : null}
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
