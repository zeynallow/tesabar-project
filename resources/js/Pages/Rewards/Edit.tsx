import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { FormEventHandler } from 'react';

import { Button } from '@/components/ui/button';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { PageProps, RewardType, RewardTypeOption } from '@/types';

import { CodePoolCard } from './code-pool-card';
import { RewardConfig, RewardConfigValue, RewardForm, RewardFormData } from './reward-form';

interface EditableReward {
    id: number;
    name: string;
    type: RewardType;
    config: RewardConfig;
    usage_limit: number | null;
    per_user_limit: number | null;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
}

interface PoolState {
    available: number;
    assigned: number;
    recent: { id: number; code: string; created_at: string | null }[];
}

type EditPageProps = {
    reward: EditableReward;
    pool: PoolState;
    types: RewardTypeOption[];
    defaults: Record<RewardType, RewardConfig>;
} & Record<string, unknown>;

export default function RewardsEdit() {
    const { props } = usePage<PageProps<EditPageProps>>();
    const { reward, pool, types, defaults } = props;

    const { data, setData, patch, processing, errors } = useForm<RewardFormData>({
        name: reward.name,
        type: reward.type,
        config: reward.config ?? {},
        usage_limit: reward.usage_limit,
        per_user_limit: reward.per_user_limit,
        starts_at: reward.starts_at,
        ends_at: reward.ends_at,
        is_active: reward.is_active,
    });

    const setConfig = (key: string, value: RewardConfigValue) => {
        setData('config', { ...(data.config ?? {}), [key]: value });
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('rewards.update', { reward: reward.id }));
    };

    return (
        <DashboardLayout
            title="Edit reward"
            description="Update the reward configuration."
            actions={
                <Link href={route('rewards.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                </Link>
            }
        >
            <Head title="Edit reward" />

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
                        {processing ? 'Saving…' : 'Save changes'}
                    </Button>
                </div>
            </form>

            {data.type === 'coupon' && data.config?.code_source === 'pool' && (
                <div className="mt-4">
                    <CodePoolCard
                        rewardId={reward.id}
                        available={pool.available}
                        assigned={pool.assigned}
                        recent={pool.recent}
                    />
                </div>
            )}
        </DashboardLayout>
    );
}

type RewardFormProps = React.ComponentProps<typeof RewardForm>;
