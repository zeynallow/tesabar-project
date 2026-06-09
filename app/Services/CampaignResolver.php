<?php

namespace App\Services;

use App\Models\Campaign;
use App\Models\CampaignRule;
use App\Models\Store;
use Illuminate\Support\Carbon;

class CampaignResolver
{
    /**
     * Find the highest-priority active campaign that matches the given context.
     *
     * Context keys (all optional):
     *   url:           string current page URL
     *   is_returning:  bool
     *   device:        'desktop'|'mobile'|'tablet'
     *   country:       ISO code, e.g. 'US'
     *   cart_value:    numeric
     *   trigger:       trigger_type string (filters by trigger if provided)
     */
    public function resolve(Store $store, array $context = []): ?Campaign
    {
        $now = Carbon::now();
        $candidates = Campaign::query()
            ->where('store_id', $store->id)
            ->where('status', Campaign::STATUS_ACTIVE)
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $now))
            ->with(['rules', 'triggers'])
            ->orderByDesc('priority')
            ->orderBy('id')
            ->get();

        foreach ($candidates as $campaign) {
            if (! $this->triggerMatches($campaign, $context)) {
                continue;
            }
            if (! $this->rulesMatch($campaign, $context)) {
                continue;
            }

            return $campaign;
        }

        return null;
    }

    protected function triggerMatches(Campaign $campaign, array $context): bool
    {
        $trigger = $context['trigger'] ?? null;
        if ($trigger === null) {
            return true;
        }

        return $campaign->triggers->contains('trigger_type', $trigger);
    }

    protected function rulesMatch(Campaign $campaign, array $context): bool
    {
        foreach ($campaign->rules as $rule) {
            if (! $this->ruleMatches($rule, $context)) {
                return false;
            }
        }

        return true;
    }

    protected function ruleMatches(CampaignRule $rule, array $context): bool
    {
        $value = $rule->value ?? [];
        $op = $rule->operator;

        return match ($rule->rule_type) {
            CampaignRule::TYPE_AUDIENCE => $this->matchValues(
                $value['values'] ?? [],
                ($context['is_returning'] ?? false) ? 'returning' : 'new',
                $op,
            ),
            CampaignRule::TYPE_DEVICE => $this->matchValues(
                $value['values'] ?? [],
                (string) ($context['device'] ?? 'desktop'),
                $op,
            ),
            CampaignRule::TYPE_GEO => $this->matchValues(
                $value['values'] ?? [],
                strtoupper((string) ($context['country'] ?? '')),
                $op,
            ),
            CampaignRule::TYPE_PAGE_URL => $this->matchString(
                (string) ($value['pattern'] ?? ''),
                (string) ($context['url'] ?? ''),
                $op,
            ),
            CampaignRule::TYPE_CART_VALUE => $this->matchNumber(
                (float) ($value['amount'] ?? 0),
                (float) ($context['cart_value'] ?? 0),
                $op,
            ),
            CampaignRule::TYPE_FIRST_VISIT => ! ($context['is_returning'] ?? false) === (bool) ($value['enabled'] ?? true),
            default => true,
        };
    }

    protected function matchValues(array $haystack, string $needle, string $op): bool
    {
        $haystack = array_map(fn ($v) => is_string($v) ? strtolower($v) : $v, $haystack);
        $needle = strtolower($needle);

        return match ($op) {
            'in', 'equals' => in_array($needle, $haystack, true),
            'not_in', 'not_equals' => ! in_array($needle, $haystack, true),
            default => true,
        };
    }

    protected function matchString(string $pattern, string $subject, string $op): bool
    {
        return match ($op) {
            'equals' => $subject === $pattern,
            'not_equals' => $subject !== $pattern,
            'contains' => $pattern === '' || str_contains($subject, $pattern),
            'not_contains' => $pattern !== '' && ! str_contains($subject, $pattern),
            'regex' => $pattern !== '' && @preg_match('/'.str_replace('/', '\\/', $pattern).'/i', $subject) === 1,
            default => true,
        };
    }

    protected function matchNumber(float $threshold, float $actual, string $op): bool
    {
        return match ($op) {
            'equals' => $actual === $threshold,
            'not_equals' => $actual !== $threshold,
            'gte' => $actual >= $threshold,
            'lte' => $actual <= $threshold,
            default => true,
        };
    }
}
