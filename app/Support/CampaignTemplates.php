<?php

namespace App\Support;

use App\Models\Campaign;
use App\Models\CampaignTrigger;
use App\Models\Game;
use App\Models\Reward;

class CampaignTemplates
{
    public const WELCOME_SPIN = 'welcome_spin';
    public const EXIT_INTENT_SCRATCH = 'exit_intent_scratch';
    public const BLACK_FRIDAY_WHEEL = 'black_friday_wheel';
    public const CART_RECOVERY = 'cart_recovery';

    public static function all(): array
    {
        return [
            self::WELCOME_SPIN => [
                'key' => self::WELCOME_SPIN,
                'name' => 'Welcome spin',
                'description' => 'Greet new visitors with a fortune wheel after 3 seconds on any page.',
                'icon' => 'sparkles',
                'game_type' => Game::TYPE_FORTUNE_WHEEL,
                'campaign_status' => Campaign::STATUS_ACTIVE,
                'default_discount' => 10,
            ],
            self::EXIT_INTENT_SCRATCH => [
                'key' => self::EXIT_INTENT_SCRATCH,
                'name' => 'Exit intent scratch',
                'description' => 'Catch leaving visitors with a scratch card right before they bounce.',
                'icon' => 'mouse-pointer-click',
                'game_type' => Game::TYPE_SCRATCH_CARD,
                'campaign_status' => Campaign::STATUS_ACTIVE,
                'default_discount' => 15,
            ],
            self::BLACK_FRIDAY_WHEEL => [
                'key' => self::BLACK_FRIDAY_WHEEL,
                'name' => 'Black Friday wheel',
                'description' => 'Bold multi-tier discount wheel for seasonal sales and promotions.',
                'icon' => 'tag',
                'game_type' => Game::TYPE_FORTUNE_WHEEL,
                'campaign_status' => Campaign::STATUS_DRAFT,
                'default_discount' => 25,
            ],
            self::CART_RECOVERY => [
                'key' => self::CART_RECOVERY,
                'name' => 'Cart recovery',
                'description' => 'Trigger a wheel when a visitor adds to cart to nudge them to checkout.',
                'icon' => 'shopping-cart',
                'game_type' => Game::TYPE_FORTUNE_WHEEL,
                'campaign_status' => Campaign::STATUS_ACTIVE,
                'default_discount' => 10,
            ],
        ];
    }

    public static function get(string $key): ?array
    {
        return self::all()[$key] ?? null;
    }

    public static function keys(): array
    {
        return array_keys(self::all());
    }

    public static function gameConfig(string $key, int $discountPercent): array
    {
        $tpl = self::get($key);
        $type = $tpl['game_type'] ?? Game::TYPE_FORTUNE_WHEEL;
        $win = max(5, min(50, $discountPercent));

        if ($type === Game::TYPE_SCRATCH_CARD) {
            return [
                'prizes' => [
                    ['label' => "$win% off", 'reward_id' => null, 'weight' => 25, 'color' => '#6366f1', 'is_winning' => true],
                    ['label' => 'Try again', 'reward_id' => null, 'weight' => 50, 'color' => '#475569', 'is_winning' => false],
                    ['label' => 'Free shipping', 'reward_id' => null, 'weight' => 20, 'color' => '#22c55e', 'is_winning' => true],
                    ['label' => 'Mystery gift', 'reward_id' => null, 'weight' => 5, 'color' => '#f59e0b', 'is_winning' => true],
                ],
                'cover_color' => '#94a3b8',
                'cover_label' => 'Scratch to reveal',
                'reveal_threshold' => 55,
                'reveal_button_label' => 'Reveal',
                'intro_title' => 'Wait — one last offer!',
                'intro_description' => 'Scratch the foil to reveal your reward.',
            ];
        }

        return [
            'slices' => [
                ['label' => "$win% off", 'reward_id' => null, 'weight' => 20, 'color' => '#6366f1', 'is_winning' => true],
                ['label' => 'Try again', 'reward_id' => null, 'weight' => 40, 'color' => '#475569', 'is_winning' => false],
                ['label' => 'Free shipping', 'reward_id' => null, 'weight' => 20, 'color' => '#22c55e', 'is_winning' => true],
                ['label' => '5% off', 'reward_id' => null, 'weight' => 15, 'color' => '#0ea5e9', 'is_winning' => true],
                ['label' => 'Mystery gift', 'reward_id' => null, 'weight' => 5, 'color' => '#f59e0b', 'is_winning' => true],
            ],
            'spin_button_label' => 'Spin to win',
            'intro_title' => 'You unlocked a spin!',
            'intro_description' => 'Try your luck and grab an exclusive reward.',
        ];
    }

    public static function rewardConfig(int $discountPercent): array
    {
        return [
            'discount_type' => 'percentage',
            'amount' => max(1, min(90, $discountPercent)),
            'code_source' => 'generated',
            'code_prefix' => 'WIN',
            'min_order_amount' => null,
            'max_discount' => null,
            'expires_in_days' => 7,
        ];
    }

    public static function triggers(string $key): array
    {
        return match ($key) {
            self::EXIT_INTENT_SCRATCH => [
                ['trigger_type' => CampaignTrigger::TYPE_EXIT_INTENT, 'config' => []],
            ],
            self::CART_RECOVERY => [
                ['trigger_type' => CampaignTrigger::TYPE_ADD_TO_CART, 'config' => []],
            ],
            self::BLACK_FRIDAY_WHEEL => [
                ['trigger_type' => CampaignTrigger::TYPE_PAGE_LOAD, 'config' => []],
            ],
            default => [
                ['trigger_type' => CampaignTrigger::TYPE_DELAY, 'config' => ['seconds' => 3]],
            ],
        };
    }
}
