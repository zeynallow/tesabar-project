<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['tenant_id', 'name', 'type', 'config', 'appearance', 'is_active'])]
class Game extends Model
{
    use BelongsToTenant, HasFactory;

    public const TYPE_FORTUNE_WHEEL = 'fortune_wheel';
    public const TYPE_SCRATCH_CARD = 'scratch_card';
    public const TYPE_MYSTERY_BOX = 'mystery_box';
    public const TYPE_DAILY_REWARD = 'daily_reward';
    public const TYPE_QUIZ = 'quiz';
    public const TYPE_REFERRAL = 'referral';

    protected function casts(): array
    {
        return [
            'config' => 'array',
            'appearance' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function campaigns(): HasMany
    {
        return $this->hasMany(Campaign::class);
    }
}
