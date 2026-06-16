<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['slug', 'name', 'is_enabled', 'mode', 'config', 'sort_order'])]
class PaymentGateway extends Model
{
    use HasFactory;

    public const MODE_TEST = 'test';
    public const MODE_LIVE = 'live';

    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
            'config' => 'encrypted:array',
        ];
    }

    public function isLive(): bool
    {
        return $this->mode === self::MODE_LIVE;
    }
}
