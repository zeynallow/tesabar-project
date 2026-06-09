import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { FormEventHandler } from 'react';

import { Button } from '@/components/ui/button';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { GameType, GameTypeOption, PageProps } from '@/types';

import { GameConfig, GameForm, GameFormData } from './game-form';

interface RewardOption {
    id: number;
    name: string;
    type: string;
}

type CreatePageProps = {
    types: GameTypeOption[];
    defaults: Record<GameType, GameConfig>;
    rewards: RewardOption[];
} & Record<string, unknown>;

export default function GamesCreate() {
    const { props } = usePage<PageProps<CreatePageProps>>();
    const { types, defaults, rewards } = props;

    const initialType: GameType = (types[0]?.value as GameType) ?? 'fortune_wheel';

    const { data, setData, post, processing, errors } = useForm<GameFormData>({
        name: '',
        type: initialType,
        config: { ...(defaults[initialType] ?? defaults.fortune_wheel) } as GameConfig,
        is_active: true,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('games.store'));
    };

    return (
        <DashboardLayout
            title="New game"
            description="Configure a game template that can be attached to campaigns."
            actions={
                <Link href={route('games.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                </Link>
            }
        >
            <Head title="New game" />

            <form onSubmit={submit} className="space-y-4">
                <GameForm
                    data={data}
                    setData={setData as GameFormProps['setData']}
                    errors={errors as Partial<Record<string, string>>}
                    types={types}
                    defaults={defaults}
                    rewards={rewards}
                />
                <div className="flex justify-end">
                    <Button type="submit" disabled={processing}>
                        {processing ? 'Creating…' : 'Create game'}
                    </Button>
                </div>
            </form>
        </DashboardLayout>
    );
}

type GameFormProps = React.ComponentProps<typeof GameForm>;
