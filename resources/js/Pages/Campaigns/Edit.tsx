import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { FormEventHandler } from 'react';

import { Button } from '@/components/ui/button';
import DashboardLayout from '@/Layouts/DashboardLayout';
import {
    CampaignRulePayload,
    CampaignStatus,
    CampaignTriggerPayload,
    DictOption,
    PageProps,
} from '@/types';

import { CampaignForm, CampaignFormData, GameOption, StoreOption } from './campaign-form';

interface EditableCampaign {
    id: number;
    name: string;
    slug: string;
    store_id: number;
    game_id: number;
    status: CampaignStatus;
    priority: number;
    starts_at: string | null;
    ends_at: string | null;
    participation_limit_per_user: number;
    global_participation_limit: number | null;
    rules: CampaignRulePayload[];
    triggers: CampaignTriggerPayload[];
}

type EditPageProps = {
    campaign: EditableCampaign;
    stores: StoreOption[];
    games: GameOption[];
    statuses: DictOption[];
    rule_types: DictOption[];
    trigger_types: DictOption[];
    rule_operators: string[];
} & Record<string, unknown>;

export default function CampaignsEdit() {
    const { props } = usePage<PageProps<EditPageProps>>();
    const { campaign, stores, games, statuses, rule_types, trigger_types, rule_operators } = props;

    const { data, setData, put, processing, errors } = useForm<CampaignFormData>({
        name: campaign.name,
        slug: campaign.slug,
        store_id: campaign.store_id,
        game_id: campaign.game_id,
        status: campaign.status,
        priority: campaign.priority,
        starts_at: campaign.starts_at,
        ends_at: campaign.ends_at,
        participation_limit_per_user: campaign.participation_limit_per_user,
        global_participation_limit: campaign.global_participation_limit,
        rules: campaign.rules,
        triggers: campaign.triggers,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put(route('campaigns.update', { campaign: campaign.id }));
    };

    return (
        <DashboardLayout
            title="Edit campaign"
            description="Update rules, triggers, and the assigned game."
            actions={
                <Link href={route('campaigns.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                </Link>
            }
        >
            <Head title="Edit campaign" />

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
                        {processing ? 'Saving…' : 'Save changes'}
                    </Button>
                </div>
            </form>
        </DashboardLayout>
    );
}

type CampaignFormProps = React.ComponentProps<typeof CampaignForm>;
