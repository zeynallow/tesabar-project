<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            \App\Http\Middleware\SetTenantContext::class,
            \App\Http\Middleware\SetLocale::class,
            \App\Http\Middleware\HandleInertiaRequests::class,
            \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->alias([
            'widget' => \App\Http\Middleware\WidgetAuth::class,
            'super-admin' => \App\Http\Middleware\EnsureSuperAdmin::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*'),
        );

        $exceptions->render(function (\Symfony\Component\HttpKernel\Exception\HttpException $e, Request $request) {
            if (! $request->is('api/widget/*')) {
                return null;
            }

            $status = $e->getStatusCode();
            $headers = $e->getHeaders();
            $payload = [
                'error' => $status === 429 ? 'rate_limited' : 'http_error',
                'message' => $e->getMessage() ?: 'Request rejected.',
            ];
            if (isset($headers['Retry-After'])) {
                $payload['retry_after'] = (int) $headers['Retry-After'];
            }

            $response = response()->json($payload, $status, $headers);
            $origin = $request->headers->get('Origin');
            $response->headers->set('Access-Control-Allow-Origin', $origin ?? '*');
            if ($origin !== null) {
                $response->headers->set('Vary', 'Origin');
            }
            $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
            $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, X-Tesabar-Key');

            return $response;
        });
    })->create();
