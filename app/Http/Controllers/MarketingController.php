<?php

namespace App\Http\Controllers;

use App\Http\Middleware\SetLocale;
use App\Models\Plan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MarketingController extends Controller
{
    public function home(): Response
    {
        return Inertia::render('Welcome', [
            'canLogin' => Route::has('login'),
            'canRegister' => Route::has('register'),
            'plans' => $this->publicPlans(),
        ]);
    }

    public function pricing(): Response
    {
        return Inertia::render('Pricing', [
            'canLogin' => Route::has('login'),
            'canRegister' => Route::has('register'),
            'plans' => $this->publicPlans(),
        ]);
    }

    public function setLocale(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'locale' => ['required', Rule::in(SetLocale::SUPPORTED)],
        ]);

        $request->session()->put('locale', $data['locale']);

        if ($user = $request->user()) {
            $user->update(['locale' => $data['locale']]);
        }

        return back();
    }

    protected function publicPlans(): array
    {
        return Plan::query()
            ->where('is_active', true)
            ->where('is_public', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Plan $p) => [
                'id' => $p->id,
                'slug' => $p->slug,
                'name' => $p->name,
                'description' => $p->description,
                'monthly_price_cents' => $p->monthly_price_cents,
                'yearly_price_cents' => $p->yearly_price_cents,
                'currency' => $p->currency,
                'features' => $p->features ?? [],
                'limits' => $p->limits ?? [],
                'sort_order' => $p->sort_order,
            ])
            ->all();
    }
}
