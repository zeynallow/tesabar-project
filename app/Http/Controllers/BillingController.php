<?php

namespace App\Http\Controllers;

use App\Billing\GatewayManager;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Services\BillingService;
use App\Services\UsageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BillingController extends Controller
{
    public function __construct(
        protected BillingService $billing,
        protected UsageService $usage,
        protected GatewayManager $gateways,
    ) {}

    public function index(Request $request): Response|\Illuminate\Http\RedirectResponse
    {
        // Handle Payriff redirect-back with ?payriff= query param
        $payriff = $request->query('payriff');
        if ($payriff === 'success') {
            return redirect()->route('settings.billing.index')
                ->with('success', 'Payment successful! Your subscription is now active.');
        }
        if ($payriff === 'error') {
            return redirect()->route('settings.billing.index')
                ->with('error', 'Payment failed or was declined. Please try again.');
        }
        if ($payriff === 'cancelled') {
            return redirect()->route('settings.billing.index')
                ->with('error', 'Payment was cancelled.');
        }

        $user = $request->user();
        $tenant = $user->tenant;

        $subscription = $tenant?->activeSubscription();
        $subscription?->load('plan');

        $plans = Plan::query()
            ->where('is_active', true)
            ->where('is_public', true)
            ->orderBy('sort_order')
            ->get()
            ->map(fn (Plan $p) => $this->serializePlan($p));

        $payments = Payment::query()
            ->orderByDesc('id')
            ->limit(20)
            ->get(['id', 'amount_cents', 'currency', 'status', 'description', 'paid_at', 'created_at'])
            ->map(fn (Payment $p) => [
                'id' => $p->id,
                'amount_cents' => $p->amount_cents,
                'currency' => $p->currency,
                'status' => $p->status,
                'description' => $p->description,
                'paid_at' => $p->paid_at?->toIso8601String(),
                'created_at' => $p->created_at?->toIso8601String(),
            ]);

        $enabledGateways = $this->gateways->enabledRecords()
            ->map(fn ($g) => [
                'slug' => $g->slug,
                'name' => $g->name,
                'mode' => $g->mode,
            ])
            ->values();

        return Inertia::render('Settings/Billing', [
            'plans' => $plans,
            'subscription' => $subscription ? $this->serializeSubscription($subscription) : null,
            'current_plan' => $subscription?->plan ? $this->serializePlan($subscription->plan) : null,
            'payments' => $payments,
            'usage' => $tenant ? $this->usage->summary($tenant, $subscription?->plan ?? $this->usage->planFor($tenant)) : [],
            'can_manage' => $user->canManageTeam(),
            'gateways' => $enabledGateways,
        ]);
    }

    public function subscribe(Request $request): \Symfony\Component\HttpFoundation\Response
    {
        abort_unless($request->user()->canManageTeam(), 403);

        $data = $request->validate([
            'plan_id' => ['required', 'integer', 'exists:plans,id'],
            'cycle' => ['required', Rule::in([Subscription::CYCLE_MONTHLY, Subscription::CYCLE_YEARLY])],
            'gateway' => ['nullable', 'string', 'exists:payment_gateways,slug'],
        ]);

        $plan = Plan::where('is_active', true)->findOrFail($data['plan_id']);
        $tenant = $request->user()->tenant;
        $gateway = $request->input('gateway');

        $current = $tenant->activeSubscription();
        if ($current) {
            $result = $this->billing->changePlan($current, $plan, $data['cycle'], $gateway);
            if ($result->requiresRedirect()) {
                return Inertia::location($result->redirectUrl);
            }
            return back()->with('success', "Switched to {$plan->name}.");
        }

        $result = $this->billing->subscribe($tenant, $plan, $data['cycle'], $gateway);
        if ($result->requiresRedirect()) {
            return Inertia::location($result->redirectUrl);
        }
        return back()->with('success', "Subscribed to {$plan->name}.");
    }

    public function cancel(Request $request): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);

        $subscription = $request->user()->tenant->activeSubscription();
        abort_unless($subscription, 404, 'No active subscription.');

        $this->billing->cancel($subscription);

        return back()->with('success', 'Subscription will end at period end.');
    }

    public function resume(Request $request): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);

        $subscription = $request->user()->tenant->activeSubscription();
        abort_unless($subscription, 404, 'No active subscription.');

        $this->billing->resume($subscription);

        return back()->with('success', 'Subscription resumed.');
    }

    protected function serializePlan(Plan $plan): array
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
        ];
    }

    protected function serializeSubscription(Subscription $subscription): array
    {
        return [
            'id' => $subscription->id,
            'plan_id' => $subscription->plan_id,
            'status' => $subscription->status,
            'billing_cycle' => $subscription->billing_cycle,
            'trial_ends_at' => $subscription->trial_ends_at?->toIso8601String(),
            'current_period_start' => $subscription->current_period_start?->toIso8601String(),
            'current_period_end' => $subscription->current_period_end?->toIso8601String(),
            'cancel_at_period_end' => $subscription->cancel_at_period_end,
            'cancelled_at' => $subscription->cancelled_at?->toIso8601String(),
            'payment_provider' => $subscription->payment_provider,
        ];
    }
}
