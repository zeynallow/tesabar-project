<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'tenant_id', 'store_id', 'campaign_id', 'participant_id',
    'session_id', 'event_type', 'page_url', 'payload', 'occurred_at',
])]
class Event extends Model
{
    use BelongsToTenant, HasFactory;

    public const TYPE_PAGE_VIEW = 'page_view';
    public const TYPE_WIDGET_LOADED = 'widget_loaded';
    public const TYPE_WIDGET_SHOWN = 'widget_shown';
    public const TYPE_WIDGET_CLOSED = 'widget_closed';
    public const TYPE_GAME_OPENED = 'game_opened';
    public const TYPE_GAME_PLAYED = 'game_played';
    public const TYPE_REWARD_WON = 'reward_won';
    public const TYPE_COUPON_COPIED = 'coupon_copied';
    public const TYPE_COUPON_USED = 'coupon_used';
    public const TYPE_PURCHASE = 'purchase';

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'occurred_at' => 'datetime',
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

    public function participant(): BelongsTo
    {
        return $this->belongsTo(Participant::class);
    }
}
