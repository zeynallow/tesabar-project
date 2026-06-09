<?php

namespace App\GameTypes\Contracts;

interface GameType
{
    public function key(): string;

    public function label(): string;

    public function description(): string;

    public function defaultConfig(): array;

    public function configRules(): array;

    /**
     * Pick a winning outcome from the game config.
     *
     * @return array{index:int, slice:array, reward_id:?int, is_winning:bool}
     */
    public function pick(array $config): array;
}
