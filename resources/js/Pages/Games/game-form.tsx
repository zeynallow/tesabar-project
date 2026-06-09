import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FortuneWheelConfig, GameType, GameTypeOption, ScratchCardConfig } from '@/types';

import { FortuneWheelEditor } from './fortune-wheel-editor';
import { ScratchCardEditor } from './scratch-card-editor';

export type GameConfig = FortuneWheelConfig | ScratchCardConfig;

export interface GameFormData {
    name: string;
    type: GameType;
    config: GameConfig;
    is_active: boolean;
}

interface RewardOption {
    id: number;
    name: string;
    type: string;
}

interface Props {
    data: GameFormData;
    setData: <K extends keyof GameFormData>(key: K, value: GameFormData[K]) => void;
    errors: Partial<Record<string, string>>;
    types: GameTypeOption[];
    defaults: Record<GameType, GameConfig>;
    rewards: RewardOption[];
}

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring';

export function GameForm({ data, setData, errors, types, defaults, rewards }: Props) {
    const onTypeChange = (value: GameType) => {
        setData('type', value);
        setData('config', { ...(defaults[value] ?? {}) });
    };

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Game basics</CardTitle>
                    <CardDescription>Internal name and game type.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label>Name</Label>
                        <Input value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="Welcome wheel" />
                        {errors.name ? <p className="text-xs text-destructive">{errors.name}</p> : null}
                    </div>
                    <div className="space-y-1.5">
                        <Label>Type</Label>
                        <select className={selectClass} value={data.type} onChange={(e) => onTypeChange(e.target.value as GameType)}>
                            {types.map((t) => (
                                <option key={t.value} value={t.value}>{t.label}</option>
                            ))}
                        </select>
                        <p className="text-xs text-muted-foreground">
                            {types.find((t) => t.value === data.type)?.description}
                        </p>
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="h-4 w-4 rounded border-input"
                        />
                        Active
                    </label>
                </CardContent>
            </Card>

            {data.type === 'fortune_wheel' ? (
                <FortuneWheelEditor
                    config={data.config as FortuneWheelConfig}
                    setConfig={(next) => setData('config', next)}
                    rewards={rewards}
                    errors={errors}
                />
            ) : data.type === 'scratch_card' ? (
                <ScratchCardEditor
                    config={data.config as ScratchCardConfig}
                    setConfig={(next) => setData('config', next)}
                    rewards={rewards}
                    errors={errors}
                />
            ) : (
                <Card>
                    <CardContent className="py-8 text-center text-sm text-muted-foreground">
                        Editor for "{data.type}" is not implemented yet.
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
