<?php

namespace App\GameTypes;

use App\GameTypes\Contracts\GameType;
use App\Models\Game;
use RuntimeException;

class FortuneWheel implements GameType
{
    public function key(): string
    {
        return Game::TYPE_FORTUNE_WHEEL;
    }

    public function label(): string
    {
        return 'Fortune Wheel';
    }

    public function description(): string
    {
        return 'A spinning wheel divided into reward slices with weighted probabilities.';
    }

    public function defaultConfig(): array
    {
        return [
            'slices' => [
                ['label' => '10% off', 'reward_id' => null, 'weight' => 30, 'color' => '#6366f1', 'is_winning' => true],
                ['label' => 'Try again', 'reward_id' => null, 'weight' => 40, 'color' => '#475569', 'is_winning' => false],
                ['label' => 'Free shipping', 'reward_id' => null, 'weight' => 20, 'color' => '#22c55e', 'is_winning' => true],
                ['label' => 'Mystery gift', 'reward_id' => null, 'weight' => 10, 'color' => '#f59e0b', 'is_winning' => true],
            ],
            'spin_button_label' => 'Spin to win',
            'intro_title' => 'You unlocked a spin!',
            'intro_description' => 'Try your luck and grab an exclusive reward.',
        ];
    }

    public function configRules(): array
    {
        return [
            'config.slices' => ['required', 'array', 'min:2', 'max:12'],
            'config.slices.*.label' => ['required', 'string', 'max:48'],
            'config.slices.*.reward_id' => ['nullable', 'integer'],
            'config.slices.*.weight' => ['required', 'integer', 'min:1', 'max:1000'],
            'config.slices.*.color' => ['required', 'string', 'regex:/^#[0-9a-f]{6}$/i'],
            'config.slices.*.is_winning' => ['required', 'boolean'],
            'config.spin_button_label' => ['required', 'string', 'max:32'],
            'config.intro_title' => ['required', 'string', 'max:80'],
            'config.intro_description' => ['nullable', 'string', 'max:240'],
        ];
    }

    public function pick(array $config): array
    {
        $slices = $config['slices'] ?? [];
        if (! is_array($slices) || count($slices) === 0) {
            throw new RuntimeException('Fortune wheel has no slices.');
        }

        $total = 0;
        foreach ($slices as $slice) {
            $total += max(0, (int) ($slice['weight'] ?? 0));
        }

        if ($total <= 0) {
            throw new RuntimeException('Fortune wheel slices have zero total weight.');
        }

        $roll = random_int(1, $total);
        $cursor = 0;

        foreach ($slices as $index => $slice) {
            $cursor += max(0, (int) ($slice['weight'] ?? 0));
            if ($roll <= $cursor) {
                return [
                    'index' => $index,
                    'slice' => $slice,
                    'reward_id' => isset($slice['reward_id']) && $slice['reward_id'] !== null
                        ? (int) $slice['reward_id']
                        : null,
                    'is_winning' => (bool) ($slice['is_winning'] ?? false),
                ];
            }
        }

        $lastIndex = array_key_last($slices);

        return [
            'index' => $lastIndex,
            'slice' => $slices[$lastIndex],
            'reward_id' => isset($slices[$lastIndex]['reward_id']) && $slices[$lastIndex]['reward_id'] !== null
                ? (int) $slices[$lastIndex]['reward_id']
                : null,
            'is_winning' => (bool) ($slices[$lastIndex]['is_winning'] ?? false),
        ];
    }
}
