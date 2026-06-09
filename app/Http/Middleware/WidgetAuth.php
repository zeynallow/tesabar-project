<?php

namespace App\Http\Middleware;

use App\Models\Store;
use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class WidgetAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isMethod('OPTIONS')) {
            return $this->applyCors($request, response('', 204));
        }

        $key = $this->resolveKey($request);
        if ($key === null) {
            return $this->applyCors($request, response()->json(['error' => 'missing_key'], 401));
        }

        $store = Store::query()
            ->withoutGlobalScopes()
            ->where('snippet_key', $key)
            ->where('is_active', true)
            ->first();

        if ($store === null) {
            return $this->applyCors($request, response()->json(['error' => 'invalid_key'], 401));
        }

        if (! $this->originAllowed($request, $store)) {
            return $this->applyCors($request, response()->json(['error' => 'origin_not_allowed'], 403));
        }

        TenantContext::set($store->tenant_id);

        $request->attributes->set('widget_store', $store);

        $response = $next($request);

        return $this->applyCors($request, $response);
    }

    public function terminate(Request $request, Response $response): void
    {
        TenantContext::clear();
    }

    protected function resolveKey(Request $request): ?string
    {
        $header = $request->header('X-Tesabar-Key');
        if (is_string($header) && $header !== '') {
            return $header;
        }

        $body = $request->input('snippet_key');
        if (is_string($body) && $body !== '') {
            return $body;
        }

        return null;
    }

    protected function originAllowed(Request $request, Store $store): bool
    {
        $origin = $request->headers->get('Origin');
        if ($origin === null) {
            return true;
        }

        $allowed = (array) ($store->allowed_origins ?? []);
        if (empty($allowed)) {
            return true;
        }

        $host = parse_url($origin, PHP_URL_HOST);
        foreach ($allowed as $entry) {
            $entry = strtolower(trim((string) $entry));
            if ($entry === '' || $entry === '*') {
                return true;
            }
            if ($entry === strtolower((string) $host) || $entry === strtolower((string) $origin)) {
                return true;
            }
        }

        return false;
    }

    protected function applyCors(Request $request, Response $response): Response
    {
        $origin = $request->headers->get('Origin');
        if ($origin !== null) {
            $response->headers->set('Access-Control-Allow-Origin', $origin);
            $response->headers->set('Vary', 'Origin');
        } else {
            $response->headers->set('Access-Control-Allow-Origin', '*');
        }
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, X-Tesabar-Key');
        $response->headers->set('Access-Control-Max-Age', '3600');

        return $response;
    }
}
