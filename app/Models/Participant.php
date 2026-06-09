<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'tenant_id', 'store_id', 'fingerprint', 'visitor_token', 'ip_hash',
    'country', 'device_type', 'user_agent', 'email', 'external_user_id',
    'is_blocked', 'first_seen_at', 'last_seen_at', 'metadata',
])]
class Participant extends Model
{
    use BelongsToTenant, HasFactory;

    protected function casts(): array
    {
        return [
            'first_seen_at' => 'datetime',
            'last_seen_at' => 'datetime',
            'metadata' => 'array',
            'is_blocked' => 'boolean',
        ];
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function rewardGrants(): HasMany
    {
        return $this->hasMany(RewardGrant::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(Event::class);
    }
}
