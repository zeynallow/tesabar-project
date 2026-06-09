import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { FormEventHandler } from 'react';

import { Button } from '@/components/ui/button';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps, RewardType, RewardTypeOption } from '@/types';

import { RewardConfigValue, RewardForm, RewardFormData } from './reward-form';

type CreatePageProps = {
    types: RewardTypeOption[];
    defaults: Record<RewardType, Record<string, RewardConfigValue>>;
} & Record<string, unknown>;

export default function RewardsCreate() {
    const { props } = usePage<PageProps<CreatePageProps>>();
    const { types, defaults } = props;

    const { data, setData, post, processing, errors } = useForm<RewardFormData>({
        name: '',
        type: 'coupon',
        config: { ...(defaults.coupon ?? {}) },
        usage_limit: null,
        per_user_limit: null,
        starts_at: null,
        ends_at: null,
        is_active: true,
    });

    const setConfig = (key: string, value: RewardConfigValue) => {
        setData('config', { ...(data.config ?? {}), [key]: value });
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('rewards.store'));
    };

    return (
        <DashboardLayout
            title="New reward"
            description="Configure a reward that can be granted from games and campaigns."
            actions={
                <Link href={route('rewards.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                </Link>
            }
        >
            <Head title="New reward" />

            <form onSubmit={submit} className="space-y-4">
                <RewardForm
                    data={data}
                    setData={setData as RewardFormProps['setData']}
                    setConfig={setConfig}
                    errors={errors as Partial<Record<string, string>>}
                    types={types}
                    defaults={defaults}
                />
                <div className="flex justify-end">
                    <Button type="submit" disabled={processing}>
                        {processing ? 'Creating…' : 'Create reward'}
                    </Button>
                </div>
            </form>
        </DashboardLayout>
    );
}

type RewardFormProps = React.ComponentProps<typeof RewardForm>;
