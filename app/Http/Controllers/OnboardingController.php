<?php

namespace App\Http\Controllers;

use App\Models\Campaign;
use App\Models\CampaignTrigger;
use App\Models\Game;
use App\Models\Reward;
use App\Models\Store;
use App\Services\UsageService;
use App\Support\CampaignTemplates;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OnboardingController extends Controller
{
    public function __construct(protected UsageService $usage) {}

    public function show(Request $request): Response
    {
        $store = Store::query()->orderBy('id')->first();

        return Inertia::render('Onboarding/Wizard', [
            'templates' => array_values(CampaignTemplates::all()),
            'store' => $store ? [
                'id' => $store->id,
                'name' => $store->name,
                'snippet_key' => $store->snippet_key,
            ] : null,
            'embed' => [
                'script_url' => url('/widget/tesabar.js'),
                'api_base' => url('/api'),
            ],
        ]);
    }

    public function apply(Request $request): RedirectResponse
    {
        $tenant = $request->user()->tenant;
        abort_unless($tenant, 403);

        $data = $request->validate([
            'template' => ['required', Rule::in(CampaignTemplates::keys())],
            'campaign_name' => ['required', 'string', 'max:120'],
            'discount_percent' => ['required', 'integer', 'min:1', 'max:90'],
        ]);

        foreach (['max_campaigns', 'max_games', 'max_rewards'] as $key) {
            if (! $this->usage->canCreate($tenant, $key)) {
                return back()->with('error', $this->usage->limitMessage($tenant, $key));
            }
        }

        $store = Store::query()->orderBy('id')->first();
        if (! $store) {
            return back()->with('error', 'Create a store before launching a campaign.');
        }

        $tpl = CampaignTemplates::get($data['template']);
        $slugBase = Str::slug($data['campaign_name']);
        $slug = $this->uniqueSlug($tenant->id, $slugBase);

        DB::transaction(function () use ($tpl, $data, $store, $slug) {
            $game = Game::create([
                'name' => $tpl['name'],
                'type' => $tpl['game_type'],
                'config' => CampaignTemplates::gameConfig($tpl['key'], (int) $data['discount_percent']),
                'appearance' => [],
                'is_active' => true,
            ]);

            $reward = Reward::create([
                'name' => $data['discount_percent'] . '% off — ' . $tpl['name'],
                'type' => Reward::TYPE_COUPON,
                'config' => CampaignTemplates::rewardConfig((int) $data['discount_percent']),
                'usage_limit' => null,
                'per_user_limit' => 1,
                'starts_at' => null,
                'ends_at' => null,
                'is_active' => true,
            ]);

            $this->linkRewardToGame($game, $reward);

            $campaign = Campaign::create([
                'store_id' => $store->id,
                'game_id' => $game->id,
                'name' => $data['campaign_name'],
                'slug' => $slug,
                'status' => $tpl['campaign_status'],
                'priority' => 10,
                'starts_at' => null,
                'ends_at' => null,
                'participation_limit_per_user' => 1,
                'global_participation_limit' => null,
                'settings' => ['template' => $tpl['key']],
            ]);

            foreach (CampaignTemplates::triggers($tpl['key']) as $trigger) {
                CampaignTrigger::create([
                    'campaign_id' => $campaign->id,
                    'trigger_type' => $trigger['trigger_type'],
                    'config' => $trigger['config'],
                ]);
            }
        });

        $request->user()->tenant->update(['onboarding_completed_at' => now()]);

        return redirect()->route('dashboard')->with('success', 'Your first campaign is live. Install the snippet to start collecting spins.');
    }

    public function skip(Request $request): RedirectResponse
    {
        $tenant = $request->user()->tenant;
        if ($tenant && ! $tenant->hasCompletedOnboarding()) {
            $tenant->update(['onboarding_completed_at' => now()]);
        }

        return redirect()->route('dashboard');
    }

    protected function uniqueSlug(int $tenantId, string $base): string
    {
        $slug = $base !== '' ? $base : 'campaign';
        $i = 1;
        while (Campaign::query()->where('tenant_id', $tenantId)->where('slug', $slug)->exists()) {
            $slug = $base . '-' . (++$i);
        }
        return $slug;
    }

    protected function linkRewardToGame(Game $game, Reward $reward): void
    {
        $config = $game->config;
        $key = $game->type === Game::TYPE_SCRATCH_CARD ? 'prizes' : 'slices';
        if (! isset($config[$key]) || ! is_array($config[$key])) {
            return;
        }
        foreach ($config[$key] as $i => $slot) {
            if (($slot['is_winning'] ?? false) && empty($slot['reward_id'])) {
                $config[$key][$i]['reward_id'] = $reward->id;
                break;
            }
        }
        $game->update(['config' => $config]);
    }
}
