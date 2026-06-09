<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['campaign_id', 'trigger_type', 'config'])]
class CampaignTrigger extends Model
{
    use HasFactory;

    public const TYPE_PAGE_LOAD = 'page_load';
    public const TYPE_EXIT_INTENT = 'exit_intent';
    public const TYPE_SCROLL_50 = 'scroll_50';
    public const TYPE_ADD_TO_CART = 'add_to_cart';
    public const TYPE_CHECKOUT_START = 'checkout_start';
    public const TYPE_PURCHASE_COMPLETE = 'purchase_complete';
    public const TYPE_DELAY = 'delay';

    protected function casts(): array
    {
        return [
            'config' => 'array',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
