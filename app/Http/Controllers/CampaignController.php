<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCampaignRequest;
use App\Http\Requests\UpdateCampaignRequest;
use App\Models\Campaign;
use App\Models\Game;
use App\Models\Store;
use App\Services\UsageService;
use App\Support\CampaignDictionary;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CampaignController extends Controller
{
    public function __construct(protected UsageService $usage) {}

    public function index(): Response
    {
        $campaigns = Campaign::query()
            ->with(['store:id,name', 'game:id,name,type'])
            ->orderByDesc('priority')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Campaign $c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
                'status' => $c->status,
                'priority' => $c->priority,
                'starts_at' => $c->starts_at?->toIso8601String(),
                'ends_at' => $c->ends_at?->toIso8601String(),
                'store' => $c->store ? ['id' => $c->store->id, 'name' => $c->store->name] : null,
                'game' => $c->game ? ['id' => $c->game->id, 'name' => $c->game->name, 'type' => $c->game->type] : null,
            ]);

        return Inertia::render('Campaigns/Index', [
            'campaigns' => $campaigns,
            'statuses' => CampaignDictionary::statusOptions(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Campaigns/Create', $this->editorProps());
    }

    public function store(StoreCampaignRequest $request): RedirectResponse
    {
        $tenant = $request->user()->tenant;
        if ($tenant && ! $this->usage->canCreate($tenant, 'max_campaigns')) {
            return back()->with('error', $this->usage->limitMessage($tenant, 'max_campaigns'));
        }

        $data = $request->validated();

        DB::transaction(function () use ($data) {
            $campaign = Campaign::create($this->campaignAttributes($data));
            $this->syncRules($campaign, $data['rules'] ?? []);
            $this->syncTriggers($campaign, $data['triggers'] ?? []);
        });

        return redirect()
            ->route('campaigns.index')
            ->with('success', 'Campaign created.');
    }

    public function edit(Campaign $campaign): Response
    {
        $campaign->load(['rules', 'triggers']);

        return Inertia::render('Campaigns/Edit', array_merge($this->editorProps(), [
            'campaign' => [
                'id' => $campaign->id,
                'name' => $campaign->name,
                'slug' => $campaign->slug,
                'store_id' => $campaign->store_id,
                'game_id' => $campaign->game_id,
                'status' => $campaign->status,
                'priority' => $campaign->priority,
                'starts_at' => $campaign->starts_at?->format('Y-m-d\TH:i'),
                'ends_at' => $campaign->ends_at?->format('Y-m-d\TH:i'),
                'participation_limit_per_user' => $campaign->participation_limit_per_user,
                'global_participation_limit' => $campaign->global_participation_limit,
                'rules' => $campaign->rules->map(fn ($r) => [
                    'rule_type' => $r->rule_type,
                    'operator' => $r->operator,
                    'value' => $r->value,
                ])->all(),
                'triggers' => $campaign->triggers->map(fn ($t) => [
                    'trigger_type' => $t->trigger_type,
                    'config' => $t->config ?? [],
                ])->all(),
            ],
        ]));
    }

    public function update(UpdateCampaignRequest $request, Campaign $campaign): RedirectResponse
    {
        $data = $request->validated();

        DB::transaction(function () use ($campaign, $data) {
            $campaign->update($this->campaignAttributes($data));
            $this->syncRules($campaign, $data['rules'] ?? []);
            $this->syncTriggers($campaign, $data['triggers'] ?? []);
        });

        return redirect()
            ->route('campaigns.index')
            ->with('success', 'Campaign updated.');
    }

    public function destroy(Campaign $campaign): RedirectResponse
    {
        $campaign->delete();

        return redirect()
            ->route('campaigns.index')
            ->with('success', 'Campaign deleted.');
    }

    protected function editorProps(): array
    {
        return [
            'stores' => Store::query()->orderBy('name')->get(['id', 'name'])->all(),
            'games' => Game::query()->orderBy('name')->get(['id', 'name', 'type'])->all(),
            'statuses' => CampaignDictionary::statusOptions(),
            'rule_types' => CampaignDictionary::ruleOptions(),
            'trigger_types' => CampaignDictionary::triggerOptions(),
            'rule_operators' => CampaignDictionary::RULE_OPERATORS,
        ];
    }

    protected function campaignAttributes(array $data): array
    {
        return collect($data)->only([
            'name', 'slug', 'store_id', 'game_id', 'status', 'priority',
            'starts_at', 'ends_at', 'participation_limit_per_user',
            'global_participation_limit',
        ])->all();
    }

    protected function syncRules(Campaign $campaign, array $rules): void
    {
        $campaign->rules()->delete();
        foreach ($rules as $rule) {
            $campaign->rules()->create([
                'rule_type' => $rule['rule_type'],
                'operator' => $rule['operator'],
                'value' => $rule['value'] ?? [],
            ]);
        }
    }

    protected function syncTriggers(Campaign $campaign, array $triggers): void
    {
        $campaign->triggers()->delete();
        foreach ($triggers as $trigger) {
            $campaign->triggers()->create([
                'trigger_type' => $trigger['trigger_type'],
                'config' => $trigger['config'] ?? [],
            ]);
        }
    }
}
