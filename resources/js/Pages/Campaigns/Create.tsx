import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { FormEventHandler } from 'react';

import { Button } from '@/components/ui/button';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { DictOption, PageProps } from '@/types';

import { CampaignForm, CampaignFormData, GameOption, StoreOption } from './campaign-form';

type CreatePageProps = {
    stores: StoreOption[];
    games: GameOption[];
    statuses: DictOption[];
    rule_types: DictOption[];
    trigger_types: DictOption[];
    rule_operators: string[];
} & Record<string, unknown>;

export default function CampaignsCreate() {
    const { props } = usePage<PageProps<CreatePageProps>>();
    const { stores, games, statuses, rule_types, trigger_types, rule_operators } = props;

    const { data, setData, post, processing, errors } = useForm<CampaignFormData>({
        name: '',
        slug: '',
        store_id: stores[0]?.id ?? '',
        game_id: games[0]?.id ?? '',
        status: 'draft',
        priority: 0,
        starts_at: null,
        ends_at: null,
        participation_limit_per_user: 1,
        global_participation_limit: null,
        rules: [],
        triggers: [{ trigger_type: 'page_load', config: {} }],
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('campaigns.store'));
    };

    return (
        <DashboardLayout
            title="New campaign"
            description="Configure rules, triggers and the game your visitors will play."
            actions={
                <Link href={route('campaigns.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                </Link>
            }
        >
            <Head title="New campaign" />

            <form onSubmit={submit} className="space-y-4">
                <CampaignForm
                    data={data}
                    setData={setData as CampaignFormProps['setData']}
                    errors={errors as Partial<Record<string, string>>}
                    stores={stores}
                    games={games}
                    statuses={statuses}
                    rule_types={rule_types}
                    trigger_types={trigger_types}
                    rule_operators={rule_operators}
                />
                <div className="flex justify-end">
                    <Button type="submit" disabled={processing}>
                        {processing ? 'Creating…' : 'Create campaign'}
                    </Button>
                </div>
            </form>
        </DashboardLayout>
    );
}

type CampaignFormProps = React.ComponentProps<typeof CampaignForm>;
