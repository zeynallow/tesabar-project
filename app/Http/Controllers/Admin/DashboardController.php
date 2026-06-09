<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $now = Carbon::now();
        $monthStart = $now->copy()->startOfMonth();
        $thirtyDaysAgo = $now->copy()->subDays(30);

        $activeSubs = Subscription::query()
            ->withoutGlobalScopes()
            ->with('plan:id,monthly_price_cents,yearly_price_cents')
            ->whereIn('status', [Subscription::STATUS_ACTIVE, Subscription::STATUS_TRIALING])
            ->get();

        $mrrCents = 0;
        foreach ($activeSubs as $sub) {
            if (! $sub->plan) continue;
            $mrrCents += $sub->billing_cycle === Subscription::CYCLE_YEARLY && $sub->plan->yearly_price_cents
                ? (int) ($sub->plan->yearly_price_cents / 12)
                : (int) $sub->plan->monthly_price_cents;
        }

        $tenantsTotal = Tenant::query()->count();
        $tenantsActive = Tenant::query()->where('status', Tenant::STATUS_ACTIVE)->count();
        $tenantsSuspended = Tenant::query()->where('status', Tenant::STATUS_SUSPENDED)->count();

        $newTenants30d = Tenant::query()->where('created_at', '>=', $thirtyDaysAgo)->count();
        $cancelledSubs30d = Subscription::query()
            ->withoutGlobalScopes()
            ->where('status', Subscription::STATUS_CANCELLED)
            ->where('cancelled_at', '>=', $thirtyDaysAgo)
            ->count();

        $revenueMonth = Payment::query()
            ->withoutGlobalScopes()
            ->where('status', Payment::STATUS_SUCCEEDED)
            ->where('paid_at', '>=', $monthStart)
            ->sum('amount_cents');

        $spinsMonth = Event::query()
            ->withoutGlobalScopes()
            ->where('event_type', Event::TYPE_GAME_PLAYED)
            ->where('occurred_at', '>=', $monthStart)
            ->count();

        $topTenants = Event::query()
            ->withoutGlobalScopes()
            ->where('event_type', Event::TYPE_GAME_PLAYED)
            ->where('occurred_at', '>=', $monthStart)
            ->selectRaw('tenant_id, COUNT(*) as total')
            ->groupBy('tenant_id')
            ->orderByDesc('total')
            ->limit(10)
            ->get();

        $tenantNames = Tenant::query()
            ->whereIn('id', $topTenants->pluck('tenant_id'))
            ->pluck('name', 'id');

        $planDistribution = $activeSubs->groupBy('plan_id')->map(fn ($g) => $g->count());
        $planNames = Plan::query()->whereIn('id', $planDistribution->keys())->pluck('name', 'id');

        return Inertia::render('Admin/Dashboard', [
            'metrics' => [
                'mrr_cents' => $mrrCents,
                'arr_cents' => $mrrCents * 12,
                'active_subscriptions' => $activeSubs->count(),
                'tenants_total' => $tenantsTotal,
                'tenants_active' => $tenantsActive,
                'tenants_suspended' => $tenantsSuspended,
                'new_tenants_30d' => $newTenants30d,
                'cancelled_subs_30d' => $cancelledSubs30d,
                'revenue_month_cents' => (int) $revenueMonth,
                'spins_month' => $spinsMonth,
                'total_users' => User::query()->count(),
            ],
            'top_tenants' => $topTenants->map(fn ($row) => [
                'tenant_id' => $row->tenant_id,
                'name' => $tenantNames[$row->tenant_id] ?? "Tenant #{$row->tenant_id}",
                'spins' => (int) $row->total,
            ])->all(),
            'plan_distribution' => $planDistribution->map(fn ($count, $planId) => [
                'plan_id' => $planId,
                'name' => $planNames[$planId] ?? "Plan #{$planId}",
                'count' => $count,
            ])->values()->all(),
        ]);
    }
}
