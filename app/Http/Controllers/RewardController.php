<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRewardRequest;
use App\Http\Requests\UpdateRewardRequest;
use App\Models\Reward;
use App\Models\RewardCode;
use App\Services\UsageService;
use App\Support\RewardTypes;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class RewardController extends Controller
{
    public function __construct(protected UsageService $usage) {}

    public function index(): Response
    {
        $rewards = Reward::query()
            ->withCount('grants')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Reward $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'type' => $r->type,
                'config' => $r->config,
                'usage_limit' => $r->usage_limit,
                'per_user_limit' => $r->per_user_limit,
                'starts_at' => $r->starts_at?->toIso8601String(),
                'ends_at' => $r->ends_at?->toIso8601String(),
                'is_active' => $r->is_active,
                'grants_count' => $r->grants_count,
            ]);

        return Inertia::render('Rewards/Index', [
            'rewards' => $rewards,
            'types' => RewardTypes::options(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Rewards/Create', [
            'types' => RewardTypes::options(),
            'defaults' => RewardTypes::defaults(),
        ]);
    }

    public function store(StoreRewardRequest $request): RedirectResponse
    {
        $tenant = $request->user()->tenant;
        if ($tenant && ! $this->usage->canCreate($tenant, 'max_rewards')) {
            return back()->with('error', $this->usage->limitMessage($tenant, 'max_rewards'));
        }

        Reward::create($request->validated());

        return redirect()
            ->route('rewards.index')
            ->with('success', 'Reward created.');
    }

    public function edit(Reward $reward): Response
    {
        $poolCounts = RewardCode::query()
            ->where('reward_id', $reward->id)
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $recentCodes = RewardCode::query()
            ->where('reward_id', $reward->id)
            ->where('status', RewardCode::STATUS_AVAILABLE)
            ->orderByDesc('id')
            ->limit(20)
            ->get(['id', 'code', 'status', 'created_at']);

        return Inertia::render('Rewards/Edit', [
            'reward' => [
                'id' => $reward->id,
                'name' => $reward->name,
                'type' => $reward->type,
                'config' => $reward->config,
                'usage_limit' => $reward->usage_limit,
                'per_user_limit' => $reward->per_user_limit,
                'starts_at' => $reward->starts_at?->format('Y-m-d\TH:i'),
                'ends_at' => $reward->ends_at?->format('Y-m-d\TH:i'),
                'is_active' => $reward->is_active,
            ],
            'pool' => [
                'available' => (int) ($poolCounts[RewardCode::STATUS_AVAILABLE] ?? 0),
                'assigned' => (int) ($poolCounts[RewardCode::STATUS_ASSIGNED] ?? 0),
                'recent' => $recentCodes->map(fn (RewardCode $c) => [
                    'id' => $c->id,
                    'code' => $c->code,
                    'created_at' => $c->created_at?->toIso8601String(),
                ]),
            ],
            'types' => RewardTypes::options(),
            'defaults' => RewardTypes::defaults(),
        ]);
    }

    public function update(UpdateRewardRequest $request, Reward $reward): RedirectResponse
    {
        $reward->update($request->validated());

        return redirect()
            ->route('rewards.index')
            ->with('success', 'Reward updated.');
    }

    public function destroy(Reward $reward): RedirectResponse
    {
        $reward->delete();

        return redirect()
            ->route('rewards.index')
            ->with('success', 'Reward deleted.');
    }
}
