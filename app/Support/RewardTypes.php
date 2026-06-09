<?php

namespace App\Support;

use App\Models\Reward;

class RewardTypes
{
    public const ALL = [
        Reward::TYPE_COUPON,
        Reward::TYPE_FREE_SHIPPING,
        Reward::TYPE_GIFT_PRODUCT,
        Reward::TYPE_CASHBACK,
        Reward::TYPE_POINTS,
        Reward::TYPE_EXTERNAL_URL,
        Reward::TYPE_NONE,
    ];

    public static function options(): array
    {
        return [
            ['value' => Reward::TYPE_COUPON, 'label' => 'Coupon code', 'description' => 'Percentage or fixed amount discount.'],
            ['value' => Reward::TYPE_FREE_SHIPPING, 'label' => 'Free shipping', 'description' => 'Waives shipping cost on checkout.'],
            ['value' => Reward::TYPE_GIFT_PRODUCT, 'label' => 'Gift product', 'description' => 'Auto-attach a product to the order.'],
            ['value' => Reward::TYPE_CASHBACK, 'label' => 'Cashback', 'description' => 'Refund a portion back to the customer.'],
            ['value' => Reward::TYPE_POINTS, 'label' => 'Loyalty points', 'description' => 'Grant loyalty points to a wallet.'],
            ['value' => Reward::TYPE_EXTERNAL_URL, 'label' => 'External link', 'description' => 'Redirect the customer to a URL.'],
            ['value' => Reward::TYPE_NONE, 'label' => 'Better luck next time', 'description' => 'A "no win" placeholder slot.'],
        ];
    }

    public static function defaults(): array
    {
        return [
            Reward::TYPE_COUPON => [
                'discount_type' => 'percentage',
                'amount' => 10,
                'code_source' => 'generated',
                'code_prefix' => 'WIN',
                'min_order_amount' => null,
                'max_discount' => null,
                'expires_in_days' => 7,
            ],
            Reward::TYPE_FREE_SHIPPING => [
                'min_order_amount' => null,
                'expires_in_days' => 7,
            ],
            Reward::TYPE_GIFT_PRODUCT => [
                'product_sku' => '',
                'product_name' => '',
                'expires_in_days' => 14,
            ],
            Reward::TYPE_CASHBACK => [
                'amount' => 5,
                'min_order_amount' => null,
                'expires_in_days' => 14,
            ],
            Reward::TYPE_POINTS => [
                'amount' => 100,
            ],
            Reward::TYPE_EXTERNAL_URL => [
                'url' => '',
                'button_label' => 'Claim',
            ],
            Reward::TYPE_NONE => new \stdClass(),
        ];
    }

    public static function configRules(string $type): array
    {
        return match ($type) {
            Reward::TYPE_COUPON => [
                'config.discount_type' => ['required', 'in:percentage,fixed'],
                'config.amount' => ['required', 'numeric', 'min:0.01'],
                'config.code_source' => ['required', 'in:generated,pool'],
                'config.code_prefix' => ['required_if:config.code_source,generated', 'nullable', 'string', 'min:2', 'max:12', 'regex:/^[A-Z0-9]+$/'],
                'config.min_order_amount' => ['nullable', 'numeric', 'min:0'],
                'config.max_discount' => ['nullable', 'numeric', 'min:0'],
                'config.expires_in_days' => ['nullable', 'integer', 'min:1', 'max:365'],
            ],
            Reward::TYPE_FREE_SHIPPING => [
                'config.min_order_amount' => ['nullable', 'numeric', 'min:0'],
                'config.expires_in_days' => ['nullable', 'integer', 'min:1', 'max:365'],
            ],
            Reward::TYPE_GIFT_PRODUCT => [
                'config.product_sku' => ['required', 'string', 'max:64'],
                'config.product_name' => ['required', 'string', 'max:255'],
                'config.expires_in_days' => ['nullable', 'integer', 'min:1', 'max:365'],
            ],
            Reward::TYPE_CASHBACK => [
                'config.amount' => ['required', 'numeric', 'min:0.01'],
                'config.min_order_amount' => ['nullable', 'numeric', 'min:0'],
                'config.expires_in_days' => ['nullable', 'integer', 'min:1', 'max:365'],
            ],
            Reward::TYPE_POINTS => [
                'config.amount' => ['required', 'integer', 'min:1'],
            ],
            Reward::TYPE_EXTERNAL_URL => [
                'config.url' => ['required', 'url', 'max:2048'],
                'config.button_label' => ['required', 'string', 'max:48'],
            ],
            default => [],
        };
    }
}
