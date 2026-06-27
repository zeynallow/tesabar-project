<?php

namespace App\Providers;

use App\Billing\Drivers\MockDriver;
use App\Billing\Drivers\PayriffDriver;
use App\Billing\Drivers\StripeDriver;
use App\Billing\GatewayManager;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(GatewayManager::class, function () {
            $manager = new GatewayManager();
            $manager->register(MockDriver::class);
            $manager->register(StripeDriver::class);
            $manager->register(PayriffDriver::class);
            return $manager;
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        $this->registerWidgetRateLimiters();
    }

    protected function registerWidgetRateLimiters(): void
    {
        $keyFor = fn (Request $request, string $scope): string => $scope
            .':'.($request->header('X-Tesabar-Key') ?? $request->input('snippet_key', 'unknown'))
            .':'.$request->ip();

        RateLimiter::for('widget-bootstrap', fn (Request $r) => Limit::perMinute(60)->by($keyFor($r, 'bs')));
        RateLimiter::for('widget-spin', fn (Request $r) => Limit::perMinute(10)->by($keyFor($r, 'sp')));
        RateLimiter::for('widget-track', fn (Request $r) => Limit::perMinute(240)->by($keyFor($r, 'tr')));
        RateLimiter::for('widget-redeem', fn (Request $r) => Limit::perMinute(20)->by($keyFor($r, 'rd')));
        RateLimiter::for('widget-claim', fn (Request $r) => Limit::perMinute(10)->by($keyFor($r, 'cl')));
    }
}
