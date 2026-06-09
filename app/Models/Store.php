<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'tenant_id', 'name', 'domain', 'allowed_origins', 'logo_url',
    'brand_primary', 'brand_secondary', 'currency', 'timezone',
    'snippet_key', 'snippet_secret', 'is_active', 'settings',
])]
class Store extends Model
{
    use BelongsToTenant, HasFactory;

    protected function casts(): array
    {
        return [
            'allowed_origins' => 'array',
            'settings' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function campaigns(): HasMany
    {
        return $this->hasMany(Campaign::class);
    }

    public function participants(): HasMany
    {
        return $this->hasMany(Participant::class);
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }
}
