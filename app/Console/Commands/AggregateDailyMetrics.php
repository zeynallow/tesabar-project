<?php

namespace App\Console\Commands;

use App\Models\DailyMetric;
use App\Models\Event;
use App\Models\RewardGrant;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AggregateDailyMetrics extends Command
{
    protected $signature = 'tesabar:aggregate-metrics {--date= : YYYY-MM-DD (default: yesterday)} {--days=1 : Number of consecutive days to aggregate}';

    protected $description = 'Aggregate raw events and reward grants into daily_metrics.';

    /** @var array<string, string> */
    protected const EVENT_TO_METRIC = [
        Event::TYPE_WIDGET_SHOWN => DailyMetric::METRIC_IMPRESSIONS,
        Event::TYPE_GAME_OPENED => DailyMetric::METRIC_OPENS,
        Event::TYPE_GAME_PLAYED => DailyMetric::METRIC_SPINS,
        Event::TYPE_REWARD_WON => DailyMetric::METRIC_WINS,
        Event::TYPE_COUPON_COPIED => DailyMetric::METRIC_COUPON_COPIED,
    ];

    public function handle(): int
    {
        $start = $this->option('date')
            ? Carbon::parse((string) $this->option('date'))->startOfDay()
            : Carbon::yesterday()->startOfDay();
        $days = max(1, (int) $this->option('days'));

        for ($i = 0; $i < $days; $i++) {
            $day = $start->copy()->addDays($i);
            $this->aggregateDay($day);
        }

        return self::SUCCESS;
    }

    protected function aggregateDay(Carbon $day): void
    {
        $from = $day->copy()->startOfDay();
        $to = $day->copy()->endOfDay();
        $date = $day->toDateString();
        $this->info("Aggregating {$date}");

        $eventRows = Event::query()
            ->withoutGlobalScopes()
            ->whereBetween('occurred_at', [$from, $to])
            ->whereIn('event_type', array_keys(self::EVENT_TO_METRIC))
            ->select('tenant_id', 'store_id', 'campaign_id', 'event_type', DB::raw('COUNT(*) as c'))
            ->groupBy('tenant_id', 'store_id', 'campaign_id', 'event_type')
            ->get();

        foreach ($eventRows as $row) {
            $this->upsert(
                (int) $row->tenant_id,
                (int) $row->store_id,
                $row->campaign_id !== null ? (int) $row->campaign_id : null,
                $date,
                self::EVENT_TO_METRIC[$row->event_type],
                (int) $row->c,
                0,
            );
        }

        $grantRows = RewardGrant::query()
            ->withoutGlobalScopes()
            ->where('status', RewardGrant::STATUS_USED)
            ->whereBetween('used_at', [$from, $to])
            ->select('tenant_id', 'campaign_id', DB::raw('COUNT(*) as c'))
            ->groupBy('tenant_id', 'campaign_id')
            ->get();

        foreach ($grantRows as $row) {
            $storeId = $this->resolveStoreFromCampaign($row->campaign_id);
            if ($storeId === null) {
                continue;
            }
            $this->upsert(
                (int) $row->tenant_id,
                $storeId,
                $row->campaign_id !== null ? (int) $row->campaign_id : null,
                $date,
                DailyMetric::METRIC_COUPON_USED,
                (int) $row->c,
                0,
            );
        }
    }

    protected function upsert(int $tenantId, int $storeId, ?int $campaignId, string $date, string $metric, int $count, float $value): void
    {
        $now = now();
        DB::table('daily_metrics')->updateOrInsert(
            [
                'tenant_id' => $tenantId,
                'store_id' => $storeId,
                'campaign_id' => $campaignId,
                'date' => $date,
                'metric' => $metric,
            ],
            [
                'count' => $count,
                'value' => $value,
                'updated_at' => $now,
                'created_at' => $now,
            ],
        );
    }

    /** @var array<int, ?int> */
    protected array $campaignStoreCache = [];

    protected function resolveStoreFromCampaign(?int $campaignId): ?int
    {
        if ($campaignId === null) {
            return null;
        }
        if (array_key_exists($campaignId, $this->campaignStoreCache)) {
            return $this->campaignStoreCache[$campaignId];
        }
        $storeId = DB::table('campaigns')->where('id', $campaignId)->value('store_id');

        return $this->campaignStoreCache[$campaignId] = $storeId !== null ? (int) $storeId : null;
    }
}
