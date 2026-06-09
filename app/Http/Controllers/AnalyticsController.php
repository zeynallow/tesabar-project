<?php

namespace App\Http\Controllers;

use App\Models\Campaign;
use App\Models\DailyMetric;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AnalyticsController extends Controller
{
    protected const METRICS = [
        DailyMetric::METRIC_IMPRESSIONS,
        DailyMetric::METRIC_OPENS,
        DailyMetric::METRIC_SPINS,
        DailyMetric::METRIC_WINS,
        DailyMetric::METRIC_COUPON_COPIED,
        DailyMetric::METRIC_COUPON_USED,
    ];

    protected const PRESETS = [7, 14, 30, 90];

    public function index(Request $request): Response
    {
        [$from, $to, $preset] = $this->resolveRange($request);

        $rows = DailyMetric::query()
            ->whereBetween('date', [$from->toDateString(), $to->toDateString()])
            ->get(['campaign_id', 'date', 'metric', 'count', 'value']);

        $totals = array_fill_keys(self::METRICS, 0);
        $series = $this->emptySeries($from, $to);

        foreach ($rows as $row) {
            $metric = $row->metric;
            if (! array_key_exists($metric, $totals)) {
                continue;
            }
            $totals[$metric] += (int) $row->count;
            $dateKey = Carbon::parse($row->date)->toDateString();
            if (isset($series[$dateKey])) {
                $series[$dateKey][$metric] = ($series[$dateKey][$metric] ?? 0) + (int) $row->count;
            }
        }

        $campaigns = $this->campaignBreakdown($rows);

        return Inertia::render('Analytics/Index', [
            'range' => [
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
                'preset' => $preset,
                'days' => $from->diffInDays($to) + 1,
            ],
            'presets' => self::PRESETS,
            'totals' => $totals,
            'conversion' => $totals[DailyMetric::METRIC_SPINS] > 0
                ? round($totals[DailyMetric::METRIC_WINS] / $totals[DailyMetric::METRIC_SPINS], 4)
                : 0.0,
            'series' => array_values($series),
            'campaigns' => $campaigns,
        ]);
    }

    /**
     * @return array{0: Carbon, 1: Carbon, 2: int|null}
     */
    protected function resolveRange(Request $request): array
    {
        $today = Carbon::today();

        if ($request->filled('from') && $request->filled('to')) {
            $from = Carbon::parse((string) $request->query('from'))->startOfDay();
            $to = Carbon::parse((string) $request->query('to'))->startOfDay();
            if ($to->lt($from)) {
                [$from, $to] = [$to, $from];
            }

            return [$from, $to, null];
        }

        $preset = (int) $request->query('preset', 30);
        if (! in_array($preset, self::PRESETS, true)) {
            $preset = 30;
        }

        return [$today->copy()->subDays($preset - 1), $today, $preset];
    }

    /**
     * @return array<string, array<string, int|string>>
     */
    protected function emptySeries(Carbon $from, Carbon $to): array
    {
        $series = [];
        $cursor = $from->copy();
        while ($cursor->lte($to)) {
            $key = $cursor->toDateString();
            $row = ['date' => $key];
            foreach (self::METRICS as $metric) {
                $row[$metric] = 0;
            }
            $series[$key] = $row;
            $cursor->addDay();
        }

        return $series;
    }

    /**
     * @param  \Illuminate\Support\Collection<int, DailyMetric>  $rows
     * @return array<int, array<string, int|string|null>>
     */
    protected function campaignBreakdown($rows): array
    {
        $byCampaign = [];
        foreach ($rows as $row) {
            $id = $row->campaign_id;
            if (! isset($byCampaign[$id])) {
                $byCampaign[$id] = array_fill_keys(self::METRICS, 0);
            }
            if (isset($byCampaign[$id][$row->metric])) {
                $byCampaign[$id][$row->metric] += (int) $row->count;
            }
        }

        if (empty($byCampaign)) {
            return [];
        }

        $names = Campaign::query()
            ->whereIn('id', array_filter(array_keys($byCampaign), fn ($v) => $v !== null))
            ->pluck('name', 'id');

        $out = [];
        foreach ($byCampaign as $id => $metrics) {
            $spins = $metrics[DailyMetric::METRIC_SPINS];
            $out[] = array_merge($metrics, [
                'campaign_id' => $id,
                'campaign_name' => $id !== null ? ($names[$id] ?? '—') : 'Unattributed',
                'conversion' => $spins > 0 ? round($metrics[DailyMetric::METRIC_WINS] / $spins, 4) : 0.0,
            ]);
        }

        usort($out, fn ($a, $b) => $b[DailyMetric::METRIC_IMPRESSIONS] <=> $a[DailyMetric::METRIC_IMPRESSIONS]);

        return $out;
    }
}
