<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Event;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Services\UsageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class TenantController extends Controller
{
    public function __construct(protected UsageService $usage) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $status = (string) $request->query('status', '');

        $monthStart = Carbon::now()->startOfMonth();

        $query = Tenant::query()
            ->withCount(['users', 'campaigns'])
            ->orderByDesc('id');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }
        if (in_array($status, [Tenant::STATUS_ACTIVE, Tenant::STATUS_SUSPENDED], true)) {
            $query->where('status', $status);
        }

        $tenants = $query->paginate(20)->withQueryString();

        $activeSubs = Subscription::query()
            ->withoutGlobalScopes()
            ->with('plan:id,name,slug,monthly_price_cents,yearly_price_cents')
            ->whereIn('status', [Subscription::STATUS_ACTIVE, Subscription::STATUS_TRIALING])
            ->get()
            ->keyBy('tenant_id');

        $spinsByTenant = Event::query()
            ->withoutGlobalScopes()
            ->where('event_type', Event::TYPE_GAME_PLAYED)
            ->where('occurred_at', '>=', $monthStart)
            ->selectRaw('tenant_id, COUNT(*) as total')
            ->groupBy('tenant_id')
            ->pluck('total', 'tenant_id');

        $tenants->setCollection($tenants->getCollection()->map(function (Tenant $t) use ($activeSubs, $spinsByTenant) {
            $sub = $activeSubs->get($t->id);
            $plan = $sub?->plan;
            $mrr = 0;
            if ($plan) {
                $mrr = $sub->billing_cycle === Subscription::CYCLE_YEARLY && $plan->yearly_price_cents
                    ? (int) ($plan->yearly_price_cents / 12)
                    : (int) $plan->monthly_price_cents;
            }
            return [
                'id' => $t->id,
                'name' => $t->name,
                'slug' => $t->slug,
                'status' => $t->status,
                'users_count' => $t->users_count,
                'campaigns_count' => $t->campaigns_count,
                'spins_this_month' => (int) ($spinsByTenant[$t->id] ?? 0),
                'plan' => $plan ? ['id' => $plan->id, 'name' => $plan->name, 'slug' => $plan->slug] : null,
                'mrr_cents' => $mrr,
                'created_at' => $t->created_at?->toIso8601String(),
            ];
        }));

        return Inertia::render('Admin/Tenants/Index', [
            'tenants' => $tenants,
            'filters' => ['q' => $search, 'status' => $status],
        ]);
    }

    public function show(Tenant $tenant): Response
    {
        $subscription = $tenant->activeSubscription();
        $subscription?->load('plan');

        $owner = User::query()
            ->where('tenant_id', $tenant->id)
            ->orderBy('id')
            ->first();

        $users = User::query()
            ->where('tenant_id', $tenant->id)
            ->orderBy('id')
            ->get(['id', 'name', 'email', 'role', 'created_at']);

        $campaignsCount = Campaign::query()->withoutGlobalScopes()->where('tenant_id', $tenant->id)->count();

        return Inertia::render('Admin/Tenants/Show', [
            'tenant' => [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'slug' => $tenant->slug,
                'status' => $tenant->status,
                'created_at' => $tenant->created_at?->toIso8601String(),
                'campaigns_count' => $campaignsCount,
            ],
            'subscription' => $subscription ? [
                'status' => $subscription->status,
                'billing_cycle' => $subscription->billing_cycle,
                'current_period_end' => $subscription->current_period_end?->toIso8601String(),
                'plan' => $subscription->plan ? ['id' => $subscription->plan->id, 'name' => $subscription->plan->name] : null,
            ] : null,
            'owner' => $owner ? ['id' => $owner->id, 'name' => $owner->name, 'email' => $owner->email] : null,
            'users' => $users,
            'usage' => $this->usage->summary($tenant, $this->usage->planFor($tenant)),
        ]);
    }

    public function suspend(Tenant $tenant): RedirectResponse
    {
        $tenant->update(['status' => Tenant::STATUS_SUSPENDED]);
        return back()->with('success', "Tenant \"{$tenant->name}\" suspended.");
    }

    public function activate(Tenant $tenant): RedirectResponse
    {
        $tenant->update(['status' => Tenant::STATUS_ACTIVE]);
        return back()->with('success', "Tenant \"{$tenant->name}\" reactivated.");
    }
}
