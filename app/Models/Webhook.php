<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'tenant_id', 'name', 'url', 'secret', 'events',
    'is_active', 'last_delivered_at', 'failure_count',
])]
class Webhook extends Model
{
    use BelongsToTenant, HasFactory;

    public const EVENT_REWARD_WON = 'reward.won';
    public const EVENT_COUPON_USED = 'coupon.used';

    public const EVENTS = [
        self::EVENT_REWARD_WON,
        self::EVENT_COUPON_USED,
    ];

    protected function casts(): array
    {
        return [
            'events' => 'array',
            'is_active' => 'boolean',
            'last_delivered_at' => 'datetime',
        ];
    }

    protected $hidden = ['secret'];

    public function deliveries(): HasMany
    {
        return $this->hasMany(WebhookDelivery::class);
    }

    public function subscribesTo(string $event): bool
    {
        return in_array($event, $this->events ?? [], true);
    }
}
