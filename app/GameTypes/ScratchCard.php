<?php

namespace App\GameTypes;

use App\GameTypes\Contracts\GameType;
use App\Models\Game;
use RuntimeException;

class ScratchCard implements GameType
{
    public function key(): string
    {
        return Game::TYPE_SCRATCH_CARD;
    }

    public function label(): string
    {
        return 'Scratch Card';
    }

    public function description(): string
    {
        return 'A foil card the visitor scratches to reveal a weighted random prize.';
    }

    public function defaultConfig(): array
    {
        return [
            'prizes' => [
                ['label' => '10% off', 'reward_id' => null, 'weight' => 30, 'color' => '#6366f1', 'is_winning' => true],
                ['label' => 'No luck', 'reward_id' => null, 'weight' => 50, 'color' => '#475569', 'is_winning' => false],
                ['label' => 'Free shipping', 'reward_id' => null, 'weight' => 15, 'color' => '#22c55e', 'is_winning' => true],
                ['label' => 'Mystery gift', 'reward_id' => null, 'weight' => 5, 'color' => '#f59e0b', 'is_winning' => true],
            ],
            'cover_color' => '#94a3b8',
            'cover_label' => 'Scratch to reveal',
            'reveal_threshold' => 55,
            'reveal_button_label' => 'Reveal',
            'intro_title' => 'You unlocked a scratch card!',
            'intro_description' => 'Scratch the foil to reveal your prize.',
        ];
    }

    public function configRules(): array
    {
        return [
            'config.prizes' => ['required', 'array', 'min:2', 'max:12'],
            'config.prizes.*.label' => ['required', 'string', 'max:48'],
            'config.prizes.*.reward_id' => ['nullable', 'integer'],
            'config.prizes.*.weight' => ['required', 'integer', 'min:1', 'max:1000'],
            'config.prizes.*.color' => ['required', 'string', 'regex:/^#[0-9a-f]{6}$/i'],
            'config.prizes.*.is_winning' => ['required', 'boolean'],
            'config.cover_color' => ['required', 'string', 'regex:/^#[0-9a-f]{6}$/i'],
            'config.cover_label' => ['required', 'string', 'max:48'],
            'config.reveal_threshold' => ['required', 'integer', 'min:10', 'max:95'],
            'config.reveal_button_label' => ['required', 'string', 'max:32'],
            'config.intro_title' => ['required', 'string', 'max:80'],
            'config.intro_description' => ['nullable', 'string', 'max:240'],
        ];
    }

    public function pick(array $config): array
    {
        $prizes = $config['prizes'] ?? [];
        if (! is_array($prizes) || count($prizes) === 0) {
            throw new RuntimeException('Scratch card has no prizes.');
        }

        $total = 0;
        foreach ($prizes as $prize) {
            $total += max(0, (int) ($prize['weight'] ?? 0));
        }

        if ($total <= 0) {
            throw new RuntimeException('Scratch card prizes have zero total weight.');
        }

        $roll = random_int(1, $total);
        $cursor = 0;

        foreach ($prizes as $index => $prize) {
            $cursor += max(0, (int) ($prize['weight'] ?? 0));
            if ($roll <= $cursor) {
                return $this->outcome($index, $prize);
            }
        }

        $lastIndex = array_key_last($prizes);

        return $this->outcome($lastIndex, $prizes[$lastIndex]);
    }

    /**
     * @return array{index:int, slice:array, reward_id:?int, is_winning:bool}
     */
    protected function outcome(int $index, array $prize): array
    {
        return [
            'index' => $index,
            'slice' => $prize,
            'reward_id' => isset($prize['reward_id']) && $prize['reward_id'] !== null
                ? (int) $prize['reward_id']
                : null,
            'is_winning' => (bool) ($prize['is_winning'] ?? false),
        ];
    }
}
