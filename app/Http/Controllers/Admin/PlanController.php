<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PlanController extends Controller
{
    public function index(): Response
    {
        $plans = Plan::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Plan $p) => $this->serialize($p));

        return Inertia::render('Admin/Plans/Index', [
            'plans' => $plans,
            'limit_keys' => Plan::LIMIT_KEYS,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Plans/Edit', [
            'plan' => null,
            'limit_keys' => Plan::LIMIT_KEYS,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateData($request);
        Plan::create($data);

        return redirect()->route('admin.plans.index')->with('success', 'Plan created.');
    }

    public function edit(Plan $plan): Response
    {
        return Inertia::render('Admin/Plans/Edit', [
            'plan' => $this->serialize($plan),
            'limit_keys' => Plan::LIMIT_KEYS,
        ]);
    }

    public function update(Request $request, Plan $plan): RedirectResponse
    {
        $data = $this->validateData($request, $plan);
        $plan->update($data);

        return redirect()->route('admin.plans.index')->with('success', 'Plan updated.');
    }

    public function destroy(Plan $plan): RedirectResponse
    {
        if ($plan->subscriptions()->exists()) {
            return back()->with('error', 'Cannot delete a plan with existing subscriptions. Archive it instead.');
        }

        $plan->delete();

        return redirect()->route('admin.plans.index')->with('success', 'Plan deleted.');
    }

    protected function validateData(Request $request, ?Plan $plan = null): array
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'max:64', 'regex:/^[a-z0-9-]+$/', Rule::unique('plans', 'slug')->ignore($plan?->id)],
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'monthly_price_cents' => ['required', 'integer', 'min:0'],
            'yearly_price_cents' => ['nullable', 'integer', 'min:0'],
            'currency' => ['required', 'string', 'size:3'],
            'features' => ['nullable', 'array'],
            'features.*' => ['string', 'max:200'],
            'limits' => ['nullable', 'array'],
            'is_active' => ['required', 'boolean'],
            'is_public' => ['required', 'boolean'],
            'sort_order' => ['required', 'integer', 'min:0'],
        ]);

        $data['currency'] = strtoupper($data['currency']);
        $data['features'] = array_values(array_filter($data['features'] ?? []));

        $limits = [];
        foreach (Plan::LIMIT_KEYS as $key) {
            $value = $data['limits'][$key] ?? null;
            $limits[$key] = ($value === null || $value === '') ? null : (int) $value;
        }
        $data['limits'] = $limits;

        return $data;
    }

    protected function serialize(Plan $plan): array
    {
        return [
            'id' => $plan->id,
            'slug' => $plan->slug,
            'name' => $plan->name,
            'description' => $plan->description,
            'monthly_price_cents' => $plan->monthly_price_cents,
            'yearly_price_cents' => $plan->yearly_price_cents,
            'currency' => $plan->currency,
            'features' => $plan->features ?? [],
            'limits' => $plan->limits ?? [],
            'is_active' => $plan->is_active,
            'is_public' => $plan->is_public,
            'sort_order' => $plan->sort_order,
            'subscriber_count' => $plan->subscriptions()->count(),
        ];
    }
}
