import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { FormEventHandler } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps } from '@/types';

type FieldSchema = {
    label: string;
    type?: 'text' | 'password' | 'select' | 'checkbox';
    required?: boolean;
    help?: string;
    options?: { value: string; label: string }[];
};

type GatewayPayload = {
    slug: string;
    name: string;
    is_enabled: boolean;
    mode: 'test' | 'live';
    sort_order: number;
    config: Record<string, string>;
    schema: Record<string, FieldSchema>;
};

type PageData = {
    gateway: GatewayPayload;
    webhook_url: string | null;
} & Record<string, unknown>;

type FormData = {
    is_enabled: boolean;
    mode: 'test' | 'live';
    sort_order: number;
    config: Record<string, string>;
};

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export default function PaymentGatewayEdit() {
    const { props } = usePage<PageProps<PageData>>();
    const { gateway, webhook_url } = props;
    const schemaEntries = Object.entries(gateway.schema ?? {});

    const initialConfig: Record<string, string> = {};
    schemaEntries.forEach(([key, field]) => {
        const existing = gateway.config?.[key];
        initialConfig[key] = field.type === 'password'
            ? existing ? '••••••••••••' : ''
            : existing ?? '';
    });

    const form = useForm<FormData>({
        is_enabled: gateway.is_enabled,
        mode: gateway.mode,
        sort_order: gateway.sort_order ?? 0,
        config: initialConfig,
    });
    const { data, setData, processing, errors } = form;

    const setConfig = (key: string, value: string) => {
        setData('config', { ...data.config, [key]: value });
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        form
            .transform((current) => {
                const config = { ...current.config };
                schemaEntries.forEach(([key, field]) => {
                    if (field.type === 'password' && config[key] === '••••••••••••') {
                        config[key] = '';
                    }
                });
                return { ...current, config };
            })
            .patch(route('admin.payment-gateways.update', { slug: gateway.slug }));
    };

    return (
        <DashboardLayout
            title={gateway.name}
            description="Configure provider credentials and activation."
            actions={
                <Link href={route('admin.payment-gateways.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" /> Back
                    </Button>
                </Link>
            }
        >
            <Head title={`${gateway.name} · Gateway`} />

            <form onSubmit={submit} className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Credentials</CardTitle>
                            <CardDescription>
                                {schemaEntries.length === 0
                                    ? 'This gateway does not require any configuration.'
                                    : 'Sensitive fields are stored encrypted at rest.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {schemaEntries.map(([key, field]) => (
                                <Field
                                    key={key}
                                    label={field.label}
                                    hint={field.help}
                                    error={errors[`config.${key}` as keyof typeof errors] as string | undefined}
                                >
                                    <Input
                                        type={field.type === 'password' ? 'password' : 'text'}
                                        value={data.config[key] ?? ''}
                                        onChange={(e) => setConfig(key, e.target.value)}
                                        placeholder={field.required ? 'Required' : 'Optional'}
                                    />
                                </Field>
                            ))}
                        </CardContent>
                    </Card>

                    {webhook_url ? (
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Webhook endpoint</CardTitle>
                                <CardDescription>Register this URL in the provider dashboard.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <code className="block break-all rounded-md bg-muted px-3 py-2 font-mono text-xs">
                                    {webhook_url}
                                </code>
                            </CardContent>
                        </Card>
                    ) : null}
                </div>

                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Activation</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Toggle
                                label="Enabled"
                                checked={data.is_enabled}
                                onChange={(v) => setData('is_enabled', v)}
                            />
                            <Field label="Mode" error={errors.mode}>
                                <select
                                    className={selectClass}
                                    value={data.mode}
                                    onChange={(e) => setData('mode', e.target.value as 'test' | 'live')}
                                >
                                    <option value="test">Test</option>
                                    <option value="live">Live</option>
                                </select>
                            </Field>
                            <Field label="Sort order" error={errors.sort_order} hint="Lower numbers appear first.">
                                <Input
                                    type="number"
                                    min={0}
                                    value={data.sort_order}
                                    onChange={(e) => setData('sort_order', Number(e.target.value || 0))}
                                />
                            </Field>
                        </CardContent>
                    </Card>

                    <Button type="submit" disabled={processing} className="w-full">
                        {processing ? 'Saving…' : 'Save changes'}
                    </Button>
                </div>
            </form>
        </DashboardLayout>
    );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
    return (
        <div>
            <Label className="mb-1.5 block text-xs font-medium">{label}</Label>
            {children}
            {hint ? <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p> : null}
            {error ? <p className="mt-1 text-xs text-red-400">{error}</p> : null}
        </div>
    );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
    return (
        <label className="flex items-center gap-2 text-sm">
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="h-4 w-4 rounded border-input"
            />
            {label}
        </label>
    );
}
