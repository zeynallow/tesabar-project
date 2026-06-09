<?php

namespace App\GameTypes;

use App\GameTypes\Contracts\GameType;
use InvalidArgumentException;

class GameTypeRegistry
{
    /** @var array<string, GameType> */
    protected array $types = [];

    public function register(GameType $type): void
    {
        $this->types[$type->key()] = $type;
    }

    public function get(string $key): GameType
    {
        if (! isset($this->types[$key])) {
            throw new InvalidArgumentException("Unknown game type: {$key}");
        }

        return $this->types[$key];
    }

    public function has(string $key): bool
    {
        return isset($this->types[$key]);
    }

    /** @return array<string, GameType> */
    public function all(): array
    {
        return $this->types;
    }

    /** @return array<int, array{value:string,label:string,description:string}> */
    public function options(): array
    {
        return array_values(array_map(
            fn (GameType $t) => [
                'value' => $t->key(),
                'label' => $t->label(),
                'description' => $t->description(),
            ],
            $this->types,
        ));
    }
}
