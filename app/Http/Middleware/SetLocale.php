<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public const SUPPORTED = ['en', 'az', 'ru', 'tr'];

    public function handle(Request $request, Closure $next): Response
    {
        $locale = $this->resolve($request);
        App::setLocale($locale);

        return $next($request);
    }

    protected function resolve(Request $request): string
    {
        $user = $request->user();
        if ($user && in_array($user->locale, self::SUPPORTED, true)) {
            return $user->locale;
        }

        $session = $request->hasSession() ? $request->session()->get('locale') : null;
        if ($session && in_array($session, self::SUPPORTED, true)) {
            return $session;
        }

        $browser = $request->getPreferredLanguage(self::SUPPORTED);
        if ($browser && in_array($browser, self::SUPPORTED, true)) {
            return $browser;
        }

        return config('app.locale', 'en');
    }
}
