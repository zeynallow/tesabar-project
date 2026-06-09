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

interface EditableGame {
    id: number;
    name: string;
    type: GameType;
    config: GameConfig;
    is_active: boolean;
}

type EditPageProps = {
    game: EditableGame;
    types: GameTypeOption[];
    defaults: Record<GameType, GameConfig>;
    rewards: RewardOption[];
} & Record<string, unknown>;

export default function GamesEdit() {
    const { props } = usePage<PageProps<EditPageProps>>();
    const { game, types, defaults, rewards } = props;

    const { data, setData, patch, processing, errors } = useForm<GameFormData>({
        name: game.name,
        type: game.type,
        config: game.config,
        is_active: game.is_active,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('games.update', { game: game.id }));
    };

    return (
        <DashboardLayout
            title="Edit game"
            description="Tune the configuration of this game."
            actions={
                <Link href={route('games.index')}>
                    <Button variant="outline" size="sm">
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                </Link>
            }
        >
            <Head title="Edit game" />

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
                        {processing ? 'Saving…' : 'Save changes'}
                    </Button>
                </div>
            </form>
        </DashboardLayout>
    );
}

type GameFormProps = React.ComponentProps<typeof GameForm>;
