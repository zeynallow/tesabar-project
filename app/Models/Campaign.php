<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'tenant_id', 'store_id', 'game_id', 'name', 'slug', 'status',
    'priority', 'starts_at', 'ends_at', 'participation_limit_per_user',
    'global_participation_limit', 'settings',
])]
class Campaign extends Model
{
    use BelongsToTenant, HasFactory;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_ACTIVE = 'active';
    public const STATUS_PAUSED = 'paused';
    public const STATUS_ENDED = 'ended';

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'settings' => 'array',
        ];
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function game(): BelongsTo
    {
        return $this->belongsTo(Game::class);
    }

    public function rules(): HasMany
    {
        return $this->hasMany(CampaignRule::class);
    }

    public function triggers(): HasMany
    {
        return $this->hasMany(CampaignTrigger::class);
    }

    public function rewardGrants(): HasMany
    {
        return $this->hasMany(RewardGrant::class);
    }
}
