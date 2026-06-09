<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'tenant_id', 'store_id', 'campaign_id', 'date', 'metric', 'count', 'value',
])]
class DailyMetric extends Model
{
    use BelongsToTenant, HasFactory;

    public const METRIC_IMPRESSIONS = 'impressions';
    public const METRIC_OPENS = 'opens';
    public const METRIC_SPINS = 'spins';
    public const METRIC_WINS = 'wins';
    public const METRIC_COUPON_COPIED = 'coupon_copied';
    public const METRIC_COUPON_USED = 'coupon_used';
    public const METRIC_REVENUE = 'revenue';

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'count' => 'integer',
            'value' => 'decimal:2',
        ];
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
