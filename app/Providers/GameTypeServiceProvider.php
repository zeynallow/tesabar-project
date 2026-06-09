<?php

namespace App\Providers;

use App\GameTypes\FortuneWheel;
use App\GameTypes\GameTypeRegistry;
use App\GameTypes\ScratchCard;
use Illuminate\Support\ServiceProvider;

class GameTypeServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(GameTypeRegistry::class, function () {
            $registry = new GameTypeRegistry();
            $registry->register(new FortuneWheel());
            $registry->register(new ScratchCard());

            return $registry;
        });
    }
}
