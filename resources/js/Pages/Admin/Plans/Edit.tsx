import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps, Plan } from '@/types';

type AdminPlanEditPageProps = {
    plan: Plan | null;
    limit_keys: string[];
} & Record<string, unknown>;

type PlanFormData = {
    slug: string;
    name: string;
    description: string;
    monthly_price_cents: number;
    yearly_price_cents: number | null;
    currency: string;
    features: string[];
    limits: Record<string, number | null>;
    is_active: boolean;
    is_public: boolean;
    sort_order: number;
};

export default function AdminPlanEdit() {
    const { props } = usePage<PageProps<AdminPlanEditPageProps>>();
    const { plan, limit_keys } = props;
    const isEditing = plan !== null;

    const { data, setData, post, patch, processing, errors } = useForm<PlanFormData>({
        slug: plan?.slug ?? '',
        name: plan?.name ?? '',
        description: plan?.description ?? '',
        monthly_price_cents: plan?.monthly_price_cents ?? 0,
        yearly_price_cents: plan?.yearly_price_cents ?? null,
        currency: plan?.currency ?? 'USD',
        features: plan?.features ?? [],
        limits: limit_keys.reduce<Record<string, number | null>>((acc, key) => {
            acc[key] = plan?.limits?.[key] ?? null;
            return acc;
        }, {}),
        is_active: plan?.is_active ?? true,
        is_public: plan?.is_public ?? true,
        sort_order: plan?.sort_order ?? 0,
    });

    const [featureDraft, setFeatureDraft] = useState('');

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (isEditing) {
            patch(route('admin.plans.update', { plan: plan!.id }));
        } else {
            post(route('admin.plans.store'));
        }
    };

    const addFeature = () => {
        const v = featureDraft.trim();
        if (!v) return;
        setData('features', [...data.features, v]);
        setFeatureDraft('');
    };

    const removeFeature = (idx: number) => {
        setData('features', data.features.filter((_, i) => i !== idx));
    };

    const setLimit = (key: string, value: string) => {
        const next = { ...data.limits };
        next[key] = value === '' ? null : Number(value);
        setData('limits', next);
    };

    const dollars = (cents: number) => (cents / 100).toFixed(2);

    return (
        <DashboardLayout
            title={isEditing ? `Edit ${plan!.name}` : 'New plan'}
            description="Pricing, features and per-resource limits."
            actions={
                <Link href={route('admin.plans.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                </Link>
            }
        >
            <Head title={isEditing ? `Edit ${plan!.name}` : 'New plan'} />

            <form onSubmit={submit} className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Basics</CardTitle>
                            <CardDescription>Slug is used in URLs and cannot be changed easily.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <Field label="Name" error={errors.name}>
                                <Input value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="Starter" />
                            </Field>
                            <Field label="Slug" error={errors.slug}>
                                <Input value={data.slug} onChange={(e) => setData('slug', e.target.value)} placeholder="starter" />
                            </Field>
                            <Field label="Description" error={errors.description} className="sm:col-span-2">
                                <textarea
                                    className="flex min-h-[72px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                />
                            </Field>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Pricing</CardTitle>
                            <CardDescription>Prices entered in major units, stored as cents.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-3">
                            <Field label="Monthly price" error={errors.monthly_price_cents}>
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={dollars(data.monthly_price_cents)}
                                    onChange={(e) => setData('monthly_price_cents', Math.round(parseFloat(e.target.value || '0') * 100))}
                                />
                            </Field>
                            <Field label="Yearly price" error={errors.yearly_price_cents}>
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={data.yearly_price_cents == null ? '' : dollars(data.yearly_price_cents)}
                                    onChange={(e) => {
                                        const raw = e.target.value;
                                        setData('yearly_price_cents', raw === '' ? null : Math.round(parseFloat(raw) * 100));
                                    }}
                                />
                            </Field>
                            <Field label="Currency" error={errors.currency}>
                                <Input maxLength={3} value={data.currency} onChange={(e) => setData('currency', e.target.value.toUpperCase())} />
                            </Field>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Features</CardTitle>
                            <CardDescription>Marketing bullet points shown on the pricing page.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="flex gap-2">
                                <Input
                                    value={featureDraft}
                                    onChange={(e) => setFeatureDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            addFeature();
                                        }
                                    }}
                                    placeholder="Unlimited campaigns"
                                />
                                <Button type="button" variant="outline" size="sm" onClick={addFeature}>
                                    <Plus className="h-4 w-4" />
                                    Add
                                </Button>
                            </div>
                            {data.features.length === 0 ? (
                                <p className="text-xs text-muted-foreground">No features added.</p>
                            ) : (
                                <ul className="space-y-1">
                                    {data.features.map((f, i) => (
                                        <li key={i} className="flex items-center justify-between rounded-md border border-border px-3 py-1.5 text-sm">
                                            <span>{f}</span>
                                            <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeFeature(i)}>
                                                <X className="h-3 w-3" />
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Limits</CardTitle>
                            <CardDescription>Leave blank for unlimited.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {limit_keys.map((key) => (
                                <Field key={key} label={key.replace(/^max_/, '').replace(/_/g, ' ')}>
                                    <Input
                                        type="number"
                                        min="0"
                                        value={data.limits[key] == null ? '' : String(data.limits[key])}
                                        onChange={(e) => setLimit(key, e.target.value)}
                                        placeholder="∞"
                                    />
                                </Field>
                            ))}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Visibility</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <Toggle label="Active" checked={data.is_active} onChange={(v) => setData('is_active', v)} />
                            <Toggle label="Public (shown on pricing page)" checked={data.is_public} onChange={(v) => setData('is_public', v)} />
                            <Field label="Sort order" error={errors.sort_order}>
                                <Input
                                    type="number"
                                    min="0"
                                    value={data.sort_order}
                                    onChange={(e) => setData('sort_order', Number(e.target.value || 0))}
                                />
                            </Field>
                        </CardContent>
                    </Card>

                    <Button type="submit" disabled={processing} className="w-full">
                        {processing ? 'Saving…' : isEditing ? 'Save changes' : 'Create plan'}
                    </Button>
                </div>
            </form>
        </DashboardLayout>
    );
}

function Field({ label, error, children, className }: { label: string; error?: string; children: React.ReactNode; className?: string }) {
    return (
        <div className={className}>
            <Label className="mb-1.5 block text-xs font-medium capitalize">{label}</Label>
            {children}
            {error ? <p className="mt-1 text-xs text-red-400">{error}</p> : null}
        </div>
    );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
    return (
        <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded border-input" />
            {label}
        </label>
    );
}
