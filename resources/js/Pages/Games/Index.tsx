import { Head, Link, router, usePage } from '@inertiajs/react';
import { Gamepad2, Pencil, Plus, Trash2 } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Game, GameTypeOption, PageProps } from '@/types';

type GamesPageProps = {
    games: Game[];
    types: GameTypeOption[];
} & Record<string, unknown>;

const typeLabel = (types: GameTypeOption[], value: string) =>
    types.find((t) => t.value === value)?.label ?? value;

export default function GamesIndex() {
    const { props } = usePage<PageProps<GamesPageProps>>();
    const { games, types } = props;

    const handleDelete = (game: Game) => {
        if (!confirm(`Delete "${game.name}"? This cannot be undone.`)) return;
        router.delete(route('games.destroy', { game: game.id }), { preserveScroll: true });
    };

    return (
        <DashboardLayout
            title="Games"
            description="Configure game templates and probability tables."
            actions={
                <Link href={route('games.create')}>
                    <Button size="sm">
                        <Plus className="h-4 w-4" />
                        New game
                    </Button>
                </Link>
            }
        >
            <Head title="Games" />

            {props.flash.success ? (
                <div className="mb-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    {props.flash.success}
                </div>
            ) : null}

            {games.length === 0 ? (
                <EmptyState
                    icon={Gamepad2}
                    title="No games yet"
                    description="Start by configuring a Fortune Wheel — the foundation of your first campaign."
                    action={
                        <Link href={route('games.create')}>
                            <Button size="sm">
                                <Plus className="h-4 w-4" />
                                Create game
                            </Button>
                        </Link>
                    }
                />
            ) : (
                <Card className="overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="border-b border-border bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                            <tr>
                                <th className="px-4 py-2.5 text-left font-medium">Name</th>
                                <th className="px-4 py-2.5 text-left font-medium">Type</th>
                                <th className="px-4 py-2.5 text-left font-medium">Status</th>
                                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {games.map((game) => (
                                <tr key={game.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                                    <td className="px-4 py-3 font-medium">{game.name}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{typeLabel(types, game.type)}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant={game.is_active ? 'success' : 'secondary'}>
                                            {game.is_active ? 'Active' : 'Disabled'}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-1">
                                            <Link href={route('games.edit', { game: game.id })}>
                                                <Button variant="ghost" size="icon" className="h-7 w-7">
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                            </Link>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-destructive hover:text-destructive"
                                                onClick={() => handleDelete(game)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            )}
        </DashboardLayout>
    );
}
