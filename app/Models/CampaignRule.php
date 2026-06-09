<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['campaign_id', 'rule_type', 'operator', 'value'])]
class CampaignRule extends Model
{
    use HasFactory;

    public const TYPE_AUDIENCE = 'audience';
    public const TYPE_GEO = 'geo';
    public const TYPE_DEVICE = 'device';
    public const TYPE_PAGE_URL = 'page_url';
    public const TYPE_CART_VALUE = 'cart_value';
    public const TYPE_FIRST_VISIT = 'first_visit';

    protected function casts(): array
    {
        return [
            'value' => 'array',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
