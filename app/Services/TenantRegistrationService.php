<?php

namespace App\Services;

use App\Models\Store;
use App\Models\Tenant;
use App\Models\User;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class TenantRegistrationService
{
    public function register(string $companyName, string $userName, string $email, string $password): User
    {
        return DB::transaction(function () use ($companyName, $userName, $email, $password) {
            $tenant = Tenant::create([
                'name' => $companyName,
                'slug' => $this->uniqueSlug($companyName),
                'plan' => 'free',
                'status' => 'active',
            ]);

            TenantContext::set($tenant->id);

            $user = User::create([
                'tenant_id' => $tenant->id,
                'name' => $userName,
                'email' => $email,
                'password' => Hash::make($password),
                'role' => User::ROLE_OWNER,
            ]);

            Store::create([
                'tenant_id' => $tenant->id,
                'name' => $companyName,
                'snippet_key' => 'tsb_pk_' . Str::random(32),
                'snippet_secret' => 'tsb_sk_' . Str::random(48),
            ]);

            return $user;
        });
    }

    protected function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'workspace';
        $slug = $base;
        $i = 1;

        while (Tenant::where('slug', $slug)->exists()) {
            $slug = $base . '-' . $i++;
        }

        return $slug;
    }
}
