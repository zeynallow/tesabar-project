<?php

namespace App\Http\Controllers;

use App\Models\Campaign;
use App\Models\DailyMetric;
use App\Models\Event;
use App\Models\Game;
use App\Models\Participant;
use App\Models\Reward;
use App\Models\RewardGrant;
use App\Models\Store;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $tenant = $request->user()?->tenant;
        if ($tenant && ! $tenant->hasCompletedOnboarding() && Campaign::query()->count() === 0) {
            return redirect()->route('onboarding.show');
        }

        $to = Carbon::today();
        $from = $to->copy()->subDays(29);

        $counts = [
            'stores' => Store::query()->count(),
            'games' => Game::query()->count(),
            'rewards' => Reward::query()->count(),
            'campaigns_total' => Campaign::query()->count(),
            'campaigns_active' => Campaign::query()->where('status', Campaign::STATUS_ACTIVE)->count(),
            'participants' => Participant::query()->count(),
            'grants_issued' => RewardGrant::query()->where('status', 'issued')->count(),
            'grants_used' => RewardGrant::query()->where('status', 'used')->count(),
        ];

        $metricRows = DailyMetric::query()
            ->whereBetween('date', [$from->toDateString(), $to->toDateString()])
            ->get(['date', 'metric', 'count']);

        $totals = [
            DailyMetric::METRIC_IMPRESSIONS => 0,
            DailyMetric::METRIC_SPINS => 0,
            DailyMetric::METRIC_WINS => 0,
            DailyMetric::METRIC_COUPON_USED => 0,
        ];
        $series = $this->emptySeries($from, $to);

        foreach ($metricRows as $row) {
            if (array_key_exists($row->metric, $totals)) {
                $totals[$row->metric] += (int) $row->count;
            }
            $dateKey = Carbon::parse($row->date)->toDateString();
            if (isset($series[$dateKey]) && array_key_exists($row->metric, $series[$dateKey])) {
                $series[$dateKey][$row->metric] += (int) $row->count;
            }
        }

        $conversion = $totals[DailyMetric::METRIC_SPINS] > 0
            ? round($totals[DailyMetric::METRIC_WINS] / $totals[DailyMetric::METRIC_SPINS], 4)
            : 0.0;

        $recent = Event::query()
            ->with(['campaign:id,name', 'participant:id,country,device_type'])
            ->whereIn('event_type', [
                Event::TYPE_REWARD_WON,
                Event::TYPE_COUPON_COPIED,
                Event::TYPE_COUPON_USED,
                Event::TYPE_GAME_PLAYED,
            ])
            ->orderByDesc('occurred_at')
            ->limit(8)
            ->get(['id', 'event_type', 'campaign_id', 'participant_id', 'occurred_at', 'payload'])
            ->map(fn (Event $e) => [
                'id' => $e->id,
                'type' => $e->event_type,
                'occurred_at' => $e->occurred_at?->toIso8601String(),
                'campaign' => $e->campaign ? ['id' => $e->campaign->id, 'name' => $e->campaign->name] : null,
                'country' => $e->participant?->country,
                'device' => $e->participant?->device_type,
            ])
            ->all();

        $checklist = [
            ['key' => 'store', 'label' => 'Configure your store', 'href' => route('settings.index'), 'done' => $counts['stores'] > 0],
            ['key' => 'reward', 'label' => 'Create a reward', 'href' => route('rewards.index'), 'done' => $counts['rewards'] > 0],
            ['key' => 'game', 'label' => 'Set up a game', 'href' => route('games.index'), 'done' => $counts['games'] > 0],
            ['key' => 'campaign', 'label' => 'Launch a campaign', 'href' => route('campaigns.index'), 'done' => $counts['campaigns_active'] > 0],
            ['key' => 'snippet', 'label' => 'Install the snippet', 'href' => route('settings.index'), 'done' => $totals[DailyMetric::METRIC_IMPRESSIONS] > 0],
        ];

        return Inertia::render('Dashboard', [
            'range' => ['from' => $from->toDateString(), 'to' => $to->toDateString(), 'days' => 30],
            'counts' => $counts,
            'totals' => $totals,
            'conversion' => $conversion,
            'series' => array_values($series),
            'recent' => $recent,
            'checklist' => $checklist,
        ]);
    }

    /**
     * @return array<string, array<string,int>>
     */
    protected function emptySeries(Carbon $from, Carbon $to): array
    {
        $series = [];
        $cursor = $from->copy();
        while ($cursor->lte($to)) {
            $series[$cursor->toDateString()] = [
                'date' => $cursor->toDateString(),
                DailyMetric::METRIC_IMPRESSIONS => 0,
                DailyMetric::METRIC_SPINS => 0,
                DailyMetric::METRIC_WINS => 0,
                DailyMetric::METRIC_COUPON_USED => 0,
            ];
            $cursor->addDay();
        }

        return $series;
    }
}
