import { Head, router, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Check, MousePointerClick, ShoppingCart, Sparkles, Tag } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { useT } from '@/i18n';
import { PageProps } from '@/types';

type Template = {
    key: string;
    name: string;
    description: string;
    icon: string;
    game_type: string;
    campaign_status: string;
    default_discount: number;
};

type WizardProps = PageProps<{
    templates: Template[];
    store: { id: number; name: string; snippet_key: string } | null;
    embed: { script_url: string; api_base: string };
}>;

const ICON_MAP = {
    sparkles: Sparkles,
    'mouse-pointer-click': MousePointerClick,
    tag: Tag,
    'shopping-cart': ShoppingCart,
} as const;

type FormData = {
    template: string;
    campaign_name: string;
    discount_percent: number;
};

export default function OnboardingWizard() {
    const { props } = usePage<WizardProps>();
    const { templates } = props;
    const t = useT();
    const [step, setStep] = useState<1 | 2>(1);

    const { data, setData, post, processing, errors } = useForm<FormData>({
        template: templates[0]?.key ?? '',
        campaign_name: '',
        discount_percent: templates[0]?.default_discount ?? 10,
    });

    const selected = templates.find((tpl) => tpl.key === data.template) ?? templates[0];

    const pickTemplate = (tpl: Template) => {
        setData((d) => ({
            ...d,
            template: tpl.key,
            discount_percent: tpl.default_discount,
            campaign_name: d.campaign_name || tpl.name,
        }));
        setStep(2);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('onboarding.apply'));
    };

    return (
        <DashboardLayout title={t('onboarding.title')} description={t('onboarding.subtitle')}>
            <Head title="Onboarding" />

            <div className="mb-6 flex items-center gap-2 text-xs">
                <StepDot done={step > 1} active={step === 1} label={t('onboarding.step_pick')} index={1} />
                <div className="h-px w-8 bg-border" />
                <StepDot done={false} active={step === 2} label={t('onboarding.step_configure')} index={2} />
                <div className="ml-auto">
                    <Button variant="ghost" size="sm" onClick={() => router.post(route('onboarding.skip'))}>
                        {t('onboarding.skip')}
                    </Button>
                </div>
            </div>

            {step === 1 ? (
                <div className="grid gap-4 md:grid-cols-2">
                    {templates.map((tpl) => {
                        const Icon = ICON_MAP[tpl.icon as keyof typeof ICON_MAP] ?? Sparkles;
                        const isSelected = data.template === tpl.key;
                        return (
                            <button
                                key={tpl.key}
                                type="button"
                                onClick={() => pickTemplate(tpl)}
                                className={`group text-left rounded-lg border p-5 transition-colors ${
                                    isSelected ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/60'
                                }`}
                            >
                                <div className="flex items-start gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold">{tpl.name}</p>
                                        <p className="mt-1 text-xs text-muted-foreground">{tpl.description}</p>
                                        <p className="mt-2 text-[10px] uppercase tracking-wide text-muted-foreground">
                                            {tpl.game_type.replace('_', ' ')} · {tpl.default_discount}% default
                                        </p>
                                    </div>
                                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                                </div>
                            </button>
                        );
                    })}
                </div>
            ) : (
                <form onSubmit={submit} className="max-w-xl">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">{selected?.name}</CardTitle>
                            <CardDescription>{selected?.description}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="campaign_name">{t('onboarding.campaign_name')}</Label>
                                <Input
                                    id="campaign_name"
                                    value={data.campaign_name}
                                    onChange={(e) => setData('campaign_name', e.target.value)}
                                    placeholder={selected?.name}
                                />
                                {errors.campaign_name ? <p className="text-xs text-destructive">{errors.campaign_name}</p> : null}
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="discount_percent">{t('onboarding.discount_percent')}</Label>
                                <Input
                                    id="discount_percent"
                                    type="number"
                                    min={1}
                                    max={90}
                                    value={data.discount_percent}
                                    onChange={(e) => setData('discount_percent', Number(e.target.value) || 0)}
                                />
                                <p className="text-xs text-muted-foreground">{t('onboarding.discount_hint')}</p>
                                {errors.discount_percent ? <p className="text-xs text-destructive">{errors.discount_percent}</p> : null}
                            </div>
                        </CardContent>
                    </Card>

                    <div className="mt-4 flex items-center gap-2">
                        <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                            <ArrowLeft className="mr-1.5 h-4 w-4" /> {t('onboarding.back')}
                        </Button>
                        <Button type="submit" disabled={processing} className="ml-auto">
                            <Check className="mr-1.5 h-4 w-4" /> {t('onboarding.launch')}
                        </Button>
                    </div>
                </form>
            )}
        </DashboardLayout>
    );
}

function StepDot({ index, label, active, done }: { index: number; label: string; active: boolean; done: boolean }) {
    return (
        <div className="flex items-center gap-2">
            <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                    done ? 'bg-primary text-primary-foreground' : active ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                }`}
            >
                {done ? <Check className="h-3 w-3" /> : index}
            </span>
            <span className={active || done ? 'text-foreground' : 'text-muted-foreground'}>{label}</span>
        </div>
    );
}
