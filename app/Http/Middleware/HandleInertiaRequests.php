<?php

namespace App\Http\Middleware;

use App\Http\Controllers\Admin\ImpersonationController;
use App\Models\Store;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user()?->loadMissing('tenant');

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user,
            ],
            'tenant' => fn () => $user?->tenant,
            'onboarding' => fn () => $user?->tenant ? [
                'completed' => $user->tenant->onboarding_completed_at !== null,
            ] : null,
            'currentStore' => fn () => $user
                ? Store::query()
                    ->where('tenant_id', $user->tenant_id)
                    ->orderBy('id')
                    ->first()
                : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'webhook_secret' => fn () => $request->session()->get('webhook_secret'),
            ],
            'impersonator' => fn () => $this->impersonator($request),
            'locale' => fn () => App::getLocale(),
            'supported_locales' => SetLocale::SUPPORTED,
        ];
    }

    protected function impersonator(Request $request): ?array
    {
        $id = $request->session()->get(ImpersonationController::SESSION_KEY);
        if (! $id) return null;

        $admin = User::query()->find($id);
        if (! $admin) return null;

        return ['id' => $admin->id, 'name' => $admin->name, 'email' => $admin->email];
    }
}
