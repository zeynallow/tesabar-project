<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'slug', 'name', 'description',
    'monthly_price_cents', 'yearly_price_cents', 'currency',
    'features', 'limits', 'is_active', 'is_public', 'sort_order',
])]
class Plan extends Model
{
    use HasFactory;

    public const LIMIT_KEYS = [
        'max_campaigns',
        'max_games',
        'max_rewards',
        'max_team_members',
        'max_monthly_spins',
        'max_webhooks',
        'max_stores',
    ];

    protected function casts(): array
    {
        return [
            'features' => 'array',
            'limits' => 'array',
            'is_active' => 'boolean',
            'is_public' => 'boolean',
        ];
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function limit(string $key): ?int
    {
        $limits = $this->limits ?? [];
        $value = $limits[$key] ?? null;
        return $value === null ? null : (int) $value;
    }

    public function priceCentsFor(string $cycle): int
    {
        return $cycle === 'yearly'
            ? (int) ($this->yearly_price_cents ?? $this->monthly_price_cents * 12)
            : (int) $this->monthly_price_cents;
    }
}
