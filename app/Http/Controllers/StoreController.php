<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateStoreRequest;
use App\Models\Store;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class StoreController extends Controller
{
    public function edit(Request $request): Response
    {
        $store = Store::query()
            ->where('tenant_id', $request->user()->tenant_id)
            ->orderBy('id')
            ->firstOrFail();

        return Inertia::render('Settings/Index', [
            'store' => $store,
            'currencies' => ['USD', 'EUR', 'GBP', 'AZN', 'TRY', 'RUB', 'UAH', 'AED', 'SAR'],
            'timezones' => $this->commonTimezones(),
            'embed' => [
                'script_url' => url('/widget/tesabar.js'),
                'api_base' => url('/api'),
            ],
        ]);
    }

    public function update(UpdateStoreRequest $request, Store $store): RedirectResponse
    {
        $store->update($request->validated());

        return redirect()
            ->route('settings.index')
            ->with('success', 'Store settings updated.');
    }

    public function rotateSnippet(Request $request, Store $store): RedirectResponse
    {
        abort_unless($store->tenant_id === $request->user()->tenant_id, 403);

        $store->update([
            'snippet_key' => Str::lower(Str::random(40)),
            'snippet_secret' => Str::random(64),
        ]);

        return redirect()
            ->route('settings.index')
            ->with('success', 'Snippet credentials rotated. Update your embed script.');
    }

    protected function commonTimezones(): array
    {
        return [
            'UTC',
            'Europe/London',
            'Europe/Berlin',
            'Europe/Paris',
            'Europe/Istanbul',
            'Europe/Moscow',
            'Asia/Baku',
            'Asia/Dubai',
            'Asia/Riyadh',
            'Asia/Tehran',
            'Asia/Tashkent',
            'America/New_York',
            'America/Chicago',
            'America/Denver',
            'America/Los_Angeles',
        ];
    }
}
