<?php

namespace App\Support;

use App\Models\Campaign;
use App\Models\CampaignRule;
use App\Models\CampaignTrigger;

class CampaignDictionary
{
    public const RULE_TYPES = [
        CampaignRule::TYPE_AUDIENCE,
        CampaignRule::TYPE_DEVICE,
        CampaignRule::TYPE_GEO,
        CampaignRule::TYPE_PAGE_URL,
        CampaignRule::TYPE_CART_VALUE,
        CampaignRule::TYPE_FIRST_VISIT,
    ];

    public const TRIGGER_TYPES = [
        CampaignTrigger::TYPE_PAGE_LOAD,
        CampaignTrigger::TYPE_EXIT_INTENT,
        CampaignTrigger::TYPE_SCROLL_50,
        CampaignTrigger::TYPE_ADD_TO_CART,
        CampaignTrigger::TYPE_CHECKOUT_START,
        CampaignTrigger::TYPE_PURCHASE_COMPLETE,
        CampaignTrigger::TYPE_DELAY,
    ];

    public const STATUSES = [
        Campaign::STATUS_DRAFT,
        Campaign::STATUS_ACTIVE,
        Campaign::STATUS_PAUSED,
        Campaign::STATUS_ENDED,
    ];

    public const RULE_OPERATORS = [
        'equals', 'not_equals', 'in', 'not_in',
        'contains', 'not_contains', 'regex', 'gte', 'lte',
    ];

    public static function ruleOptions(): array
    {
        return [
            ['value' => CampaignRule::TYPE_AUDIENCE, 'label' => 'Audience', 'description' => 'Match by new or returning visitors.'],
            ['value' => CampaignRule::TYPE_DEVICE, 'label' => 'Device', 'description' => 'Match by device category.'],
            ['value' => CampaignRule::TYPE_GEO, 'label' => 'Country', 'description' => 'Match by ISO country code.'],
            ['value' => CampaignRule::TYPE_PAGE_URL, 'label' => 'Page URL', 'description' => 'Match by current URL.'],
            ['value' => CampaignRule::TYPE_CART_VALUE, 'label' => 'Cart value', 'description' => 'Match by total cart amount.'],
            ['value' => CampaignRule::TYPE_FIRST_VISIT, 'label' => 'First visit', 'description' => 'Match only on the visitor\'s first session.'],
        ];
    }

    public static function triggerOptions(): array
    {
        return [
            ['value' => CampaignTrigger::TYPE_PAGE_LOAD, 'label' => 'Page load', 'description' => 'Fires when the page finishes loading.'],
            ['value' => CampaignTrigger::TYPE_DELAY, 'label' => 'Time delay', 'description' => 'Fires after N seconds on page.'],
            ['value' => CampaignTrigger::TYPE_SCROLL_50, 'label' => 'Scroll 50%', 'description' => 'Fires when visitor scrolls past 50%.'],
            ['value' => CampaignTrigger::TYPE_EXIT_INTENT, 'label' => 'Exit intent', 'description' => 'Fires when the cursor leaves the viewport.'],
            ['value' => CampaignTrigger::TYPE_ADD_TO_CART, 'label' => 'Add to cart', 'description' => 'Fires when an item is added to cart.'],
            ['value' => CampaignTrigger::TYPE_CHECKOUT_START, 'label' => 'Checkout start', 'description' => 'Fires on the checkout page.'],
            ['value' => CampaignTrigger::TYPE_PURCHASE_COMPLETE, 'label' => 'Purchase complete', 'description' => 'Fires after a successful order.'],
        ];
    }

    public static function statusOptions(): array
    {
        return [
            ['value' => Campaign::STATUS_DRAFT, 'label' => 'Draft'],
            ['value' => Campaign::STATUS_ACTIVE, 'label' => 'Active'],
            ['value' => Campaign::STATUS_PAUSED, 'label' => 'Paused'],
            ['value' => Campaign::STATUS_ENDED, 'label' => 'Ended'],
        ];
    }

    public static function defaultRuleValue(string $ruleType): array
    {
        return match ($ruleType) {
            CampaignRule::TYPE_AUDIENCE => ['values' => ['new']],
            CampaignRule::TYPE_DEVICE => ['values' => ['desktop']],
            CampaignRule::TYPE_GEO => ['values' => []],
            CampaignRule::TYPE_PAGE_URL => ['pattern' => ''],
            CampaignRule::TYPE_CART_VALUE => ['amount' => 0],
            CampaignRule::TYPE_FIRST_VISIT => ['enabled' => true],
            default => [],
        };
    }

    public static function defaultOperator(string $ruleType): string
    {
        return match ($ruleType) {
            CampaignRule::TYPE_AUDIENCE,
            CampaignRule::TYPE_DEVICE,
            CampaignRule::TYPE_GEO => 'in',
            CampaignRule::TYPE_PAGE_URL => 'contains',
            CampaignRule::TYPE_CART_VALUE => 'gte',
            CampaignRule::TYPE_FIRST_VISIT => 'equals',
            default => 'equals',
        };
    }

    public static function defaultTriggerConfig(string $triggerType): array
    {
        return match ($triggerType) {
            CampaignTrigger::TYPE_DELAY => ['seconds' => 10],
            default => [],
        };
    }
}
