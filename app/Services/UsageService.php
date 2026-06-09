<?php

namespace App\Services;

use App\Models\Campaign;
use App\Models\Event;
use App\Models\Game;
use App\Models\Plan;
use App\Models\Reward;
use App\Models\Store;
use App\Models\Tenant;
use App\Models\User;
use App\Models\Webhook;
use Illuminate\Support\Carbon;

class UsageService
{
    public function snapshot(Tenant $tenant): array
    {
        $monthStart = Carbon::now()->startOfMonth();

        return [
            'max_campaigns' => Campaign::query()->withoutGlobalScopes()->where('tenant_id', $tenant->id)->count(),
            'max_games' => Game::query()->withoutGlobalScopes()->where('tenant_id', $tenant->id)->count(),
            'max_rewards' => Reward::query()->withoutGlobalScopes()->where('tenant_id', $tenant->id)->count(),
            'max_team_members' => User::query()->where('tenant_id', $tenant->id)->count(),
            'max_monthly_spins' => Event::query()
                ->withoutGlobalScopes()
                ->where('tenant_id', $tenant->id)
                ->where('event_type', Event::TYPE_GAME_PLAYED)
                ->where('occurred_at', '>=', $monthStart)
                ->count(),
            'max_webhooks' => Webhook::query()->withoutGlobalScopes()->where('tenant_id', $tenant->id)->count(),
            'max_stores' => Store::query()->withoutGlobalScopes()->where('tenant_id', $tenant->id)->count(),
        ];
    }

    public function planFor(Tenant $tenant): ?Plan
    {
        $sub = $tenant->activeSubscription();
        if ($sub) {
            $sub->loadMissing('plan');
            if ($sub->plan) {
                return $sub->plan;
            }
        }

        return Plan::query()
            ->where('slug', 'free')
            ->where('is_active', true)
            ->first();
    }

    public function hasReached(Tenant $tenant, Plan $plan, string $key): bool
    {
        $limit = $plan->limit($key);
        if ($limit === null) {
            return false;
        }

        $usage = $this->snapshot($tenant);
        return ($usage[$key] ?? 0) >= $limit;
    }

    public function canCreate(Tenant $tenant, string $key): bool
    {
        $plan = $this->planFor($tenant);
        if ($plan === null) {
            return true;
        }

        return ! $this->hasReached($tenant, $plan, $key);
    }

    public function limitMessage(Tenant $tenant, string $key): string
    {
        $plan = $this->planFor($tenant);
        $limit = $plan?->limit($key);
        $label = ucfirst(str_replace(['max_', '_'], ['', ' '], $key));

        if ($plan === null || $limit === null) {
            return "You've reached your plan's {$label} limit.";
        }

        return "You've reached your {$plan->name} plan's {$label} limit ({$limit}). Upgrade to add more.";
    }

    public function summary(Tenant $tenant, ?Plan $plan): array
    {
        $usage = $this->snapshot($tenant);
        $limits = $plan?->limits ?? [];

        $rows = [];
        foreach (Plan::LIMIT_KEYS as $key) {
            $limit = $limits[$key] ?? null;
            $rows[] = [
                'key' => $key,
                'label' => ucfirst(str_replace(['max_', '_'], ['', ' '], $key)),
                'used' => $usage[$key] ?? 0,
                'limit' => $limit === null ? null : (int) $limit,
            ];
        }

        return $rows;
    }
}
