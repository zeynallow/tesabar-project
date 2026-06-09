import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { FormEventHandler, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps, Store } from '@/types';

import { SettingsNav } from './settings-nav';

type SettingsPageProps = {
    store: Store & {
        allowed_origins: string[] | null;
        snippet_key: string;
    };
    currencies: string[];
    timezones: string[];
    embed: {
        script_url: string;
        api_base: string;
    };
} & Record<string, unknown>;

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export default function SettingsIndex() {
    const { props } = usePage<PageProps<SettingsPageProps>>();
    const { store, currencies, timezones, embed } = props;
    const flash = props.flash;
    const [copiedKey, setCopiedKey] = useState(false);
    const [copiedSnippet, setCopiedSnippet] = useState(false);

    const snippetCode = useMemo(
        () =>
            `<script async src="${embed.script_url}" data-key="${store.snippet_key}" data-api-url="${embed.api_base}"></script>`,
        [embed.script_url, embed.api_base, store.snippet_key],
    );

    const rotateSnippet = () => {
        if (!confirm('Rotate snippet credentials? The current key will stop working immediately and you will need to update your embed code.')) {
            return;
        }
        router.post(
            route('settings.store.rotate-snippet', { store: store.id }),
            {},
            { preserveScroll: true },
        );
    };

    const copyTo = async (text: string, setter: (v: boolean) => void) => {
        await navigator.clipboard.writeText(text);
        setter(true);
        setTimeout(() => setter(false), 1500);
    };

    const { data, setData, patch, processing, errors, recentlySuccessful } =
        useForm({
            name: store.name,
            domain: store.domain ?? '',
            allowed_origins: (store.allowed_origins ?? []).join('\n'),
            logo_url: store.logo_url ?? '',
            brand_primary: store.brand_primary,
            brand_secondary: store.brand_secondary,
            currency: store.currency,
            timezone: store.timezone,
            is_active: store.is_active,
        });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('settings.store.update', { store: store.id }), {
            preserveScroll: true,
        });
    };

    return (
        <DashboardLayout
            title="Settings"
            description="Configure your store profile, branding and integration."
        >
            <Head title="Settings" />
            <SettingsNav current="store" />

            {flash.success || recentlySuccessful ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {flash.success ?? 'Saved.'}
                </div>
            ) : null}

            <form onSubmit={submit} className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Store profile</CardTitle>
                            <CardDescription>Public identity used in widgets.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Field label="Store name" error={errors.name}>
                                <Input value={data.name} onChange={(e) => setData('name', e.target.value)} />
                            </Field>
                            <Field
                                label="Primary domain"
                                hint="The hostname where you will install the widget."
                                error={errors.domain}
                            >
                                <Input
                                    value={data.domain}
                                    onChange={(e) => setData('domain', e.target.value)}
                                    placeholder="shop.example.com"
                                />
                            </Field>
                            <Field
                                label="Allowed origins"
                                hint="One per line. Used for CORS on the widget API."
                                error={errors.allowed_origins as string | undefined}
                            >
                                <Textarea
                                    rows={3}
                                    value={data.allowed_origins}
                                    onChange={(e) => setData('allowed_origins', e.target.value)}
                                    placeholder="https://shop.example.com"
                                />
                            </Field>
                            <Field label="Logo URL" error={errors.logo_url}>
                                <Input
                                    value={data.logo_url}
                                    onChange={(e) => setData('logo_url', e.target.value)}
                                    placeholder="https://cdn.example.com/logo.svg"
                                />
                            </Field>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Branding</CardTitle>
                            <CardDescription>Colors applied to all game widgets.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <ColorField
                                label="Primary"
                                value={data.brand_primary}
                                onChange={(v) => setData('brand_primary', v)}
                                error={errors.brand_primary}
                            />
                            <ColorField
                                label="Secondary"
                                value={data.brand_secondary}
                                onChange={(v) => setData('brand_secondary', v)}
                                error={errors.brand_secondary}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Localization</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <Field label="Currency" error={errors.currency}>
                                <select
                                    className={selectClass}
                                    value={data.currency}
                                    onChange={(e) => setData('currency', e.target.value)}
                                >
                                    {currencies.map((c) => (
                                        <option key={c} value={c}>{c}</option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Timezone" error={errors.timezone}>
                                <select
                                    className={selectClass}
                                    value={data.timezone}
                                    onChange={(e) => setData('timezone', e.target.value)}
                                >
                                    {timezones.map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </Field>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Status</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <label className="flex cursor-pointer items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={data.is_active}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                    className="h-4 w-4 rounded border-input"
                                />
                                Store is active
                            </label>
                            <Badge variant={data.is_active ? 'success' : 'secondary'}>
                                {data.is_active ? 'Live' : 'Disabled'}
                            </Badge>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Install snippet</CardTitle>
                            <CardDescription>
                                Paste this before <code className="font-mono">&lt;/body&gt;</code> on every page where the widget should appear.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div>
                                <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
                                    Snippet key
                                </Label>
                                <div className="mt-1 flex items-center gap-2">
                                    <code className="flex-1 truncate rounded-md bg-secondary px-2 py-1.5 text-xs">
                                        {store.snippet_key}
                                    </code>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        onClick={() => copyTo(store.snippet_key, setCopiedKey)}
                                    >
                                        {copiedKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                    </Button>
                                </div>
                            </div>

                            <div>
                                <Label className="text-[11px] uppercase tracking-wide text-muted-foreground">
                                    Embed code
                                </Label>
                                <div className="mt-1 space-y-2">
                                    <pre className="overflow-x-auto rounded-md border border-border bg-secondary/50 p-2 text-[11px] leading-relaxed">
                                        <code className="font-mono">{snippetCode}</code>
                                    </pre>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="w-full"
                                        onClick={() => copyTo(snippetCode, setCopiedSnippet)}
                                    >
                                        {copiedSnippet ? (
                                            <>
                                                <Check className="h-3.5 w-3.5" />
                                                Copied
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="h-3.5 w-3.5" />
                                                Copy snippet
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>

                            <div className="border-t border-border pt-3">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-destructive hover:text-destructive"
                                    onClick={rotateSnippet}
                                >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                    Rotate credentials
                                </Button>
                                <p className="mt-1.5 text-[11px] text-muted-foreground">
                                    Invalidates the current key and secret. Use if you suspect exposure.
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex justify-end">
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Saving…' : 'Save changes'}
                        </Button>
                    </div>
                </div>
            </form>
        </DashboardLayout>
    );
}

function Field({
    label,
    hint,
    error,
    children,
}: {
    label: string;
    hint?: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            {children}
            {hint && !error ? (
                <p className="text-xs text-muted-foreground">{hint}</p>
            ) : null}
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
    );
}

function ColorField({
    label,
    value,
    onChange,
    error,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
}) {
    return (
        <div className="space-y-1.5">
            <Label>{label}</Label>
            <div className="flex items-center gap-2">
                <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={cn(
                        'h-9 w-12 cursor-pointer rounded-md border border-input bg-transparent p-1',
                    )}
                />
                <Input
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="font-mono uppercase"
                />
            </div>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
    );
}
