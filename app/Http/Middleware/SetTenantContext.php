<?php

namespace App\Http\Middleware;

use App\Models\Tenant;
use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetTenantContext
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->tenant_id !== null) {
            TenantContext::set($user->tenant_id);

            $tenant = Tenant::query()->find($user->tenant_id);
            $isImpersonating = $request->session()->has('impersonator_id');
            if ($tenant && $tenant->isSuspended() && ! $user->isSuperAdmin() && ! $isImpersonating) {
                abort(403, 'This workspace has been suspended. Please contact support.');
            }
        }

        return $next($request);
    }

    public function terminate(Request $request, Response $response): void
    {
        TenantContext::clear();
    }
}
