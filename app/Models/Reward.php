<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'tenant_id', 'name', 'type', 'config', 'usage_limit',
    'per_user_limit', 'starts_at', 'ends_at', 'is_active',
])]
class Reward extends Model
{
    use BelongsToTenant, HasFactory;

    public const TYPE_COUPON = 'coupon';
    public const TYPE_FREE_SHIPPING = 'free_shipping';
    public const TYPE_GIFT_PRODUCT = 'gift_product';
    public const TYPE_CASHBACK = 'cashback';
    public const TYPE_POINTS = 'points';
    public const TYPE_EXTERNAL_URL = 'external_url';
    public const TYPE_NONE = 'none';

    protected function casts(): array
    {
        return [
            'config' => 'array',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function grants(): HasMany
    {
        return $this->hasMany(RewardGrant::class);
    }
}
