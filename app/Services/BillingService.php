<?php

namespace App\Services;

use App\Billing\ChargeResult;
use App\Billing\Contracts\GatewayDriver;
use App\Billing\GatewayManager;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class BillingService
{
    public function __construct(protected GatewayManager $gateways) {}

    public function subscribe(Tenant $tenant, Plan $plan, string $cycle = Subscription::CYCLE_MONTHLY, ?string $gatewaySlug = null): SubscribeResult
    {
        $cycle = $this->normalizeCycle($cycle);

        // Free plan: skip payment gateway entirely
        if ($plan->priceCentsFor($cycle) <= 0) {
            return $this->activateFree($tenant, $plan, $cycle);
        }

        $gateway = $this->gateways->driver($gatewaySlug);

        return DB::transaction(function () use ($tenant, $plan, $cycle, $gateway) {
            $result = $gateway->charge($tenant, $plan, $cycle);

            if ($result->requiresRedirect()) {
                // Save a pending payment now; the cron/callback will confirm and activate
                // Do NOT cancel the existing subscription yet — the user might abandon the payment
                $this->savePendingPayment($tenant, $plan, $cycle, $result, $gateway);
                return new SubscribeResult(null, $result->redirectUrl);
            }

            // Non-redirect gateway (mock, etc.): activate immediately
            $this->cancelExistingSubscriptions($tenant, $gateway);

            $now = Carbon::now();
            $subscription = Subscription::create([
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_ACTIVE,
                'billing_cycle' => $cycle,
                'current_period_start' => $now,
                'current_period_end' => $this->periodEnd($now, $cycle),
                'payment_provider' => $gateway->name(),
                'provider_subscription_id' => $result->providerSubscriptionId,
            ]);

            $this->recordPayment($tenant, $subscription, $plan, $result, "Subscribed to {$plan->name}", $gateway);
            $this->syncTenantPlan($tenant, $plan);

            return new SubscribeResult($subscription, null);
        });
    }

    public function changePlan(Subscription $subscription, Plan $newPlan, ?string $cycle = null, ?string $gatewaySlug = null): SubscribeResult
    {
        $cycle = $this->normalizeCycle($cycle ?? $subscription->billing_cycle);
        $tenant = $subscription->tenant ?? Tenant::find($subscription->tenant_id);

        // Free plan: cancel existing subscription and activate without payment
        if ($newPlan->priceCentsFor($cycle) <= 0) {
            return DB::transaction(function () use ($subscription, $newPlan, $cycle, $tenant) {
                $gateway = $this->resolveGatewayFor($subscription);
                $gateway?->cancel($subscription);
                $subscription->update([
                    'status'             => Subscription::STATUS_CANCELLED,
                    'cancelled_at'       => Carbon::now(),
                    'cancel_at_period_end' => false,
                    'current_period_end' => Carbon::now(),
                ]);
                return $this->activateFree($tenant, $newPlan, $cycle);
            });
        }

        $gateway = $this->gateways->driver($gatewaySlug ?? $subscription->payment_provider);

        return DB::transaction(function () use ($subscription, $newPlan, $cycle, $gateway, $tenant) {
            $result = $gateway->swap($subscription, $newPlan, $cycle);

            if ($result->requiresRedirect()) {
                // Save pending payment; existing subscription stays active until payment confirmed
                $this->savePendingPayment($tenant, $newPlan, $cycle, $result, $gateway);
                return new SubscribeResult($subscription, $result->redirectUrl);
            }

            $now = Carbon::now();
            $subscription->update([
                'plan_id' => $newPlan->id,
                'status' => Subscription::STATUS_ACTIVE,
                'billing_cycle' => $cycle,
                'current_period_start' => $now,
                'current_period_end' => $this->periodEnd($now, $cycle),
                'cancel_at_period_end' => false,
                'cancelled_at' => null,
                'payment_provider' => $gateway->name(),
                'provider_subscription_id' => $result->providerSubscriptionId,
            ]);

            $this->recordPayment($tenant, $subscription, $newPlan, $result, "Switched to {$newPlan->name}", $gateway);
            $this->syncTenantPlan($tenant, $newPlan);

            return new SubscribeResult($subscription->refresh(), null);
        });
    }

    /**
     * Activate a free (zero-price) plan without touching any payment gateway.
     */
    protected function activateFree(Tenant $tenant, Plan $plan, string $cycle): SubscribeResult
    {
        return DB::transaction(function () use ($tenant, $plan, $cycle) {
            // Cancel any existing paid subscriptions locally (no gateway call needed)
            $tenant->subscriptions()
                ->whereIn('status', [Subscription::STATUS_ACTIVE, Subscription::STATUS_TRIALING, Subscription::STATUS_PAST_DUE])
                ->each(fn (Subscription $sub) => $sub->update([
                    'status'             => Subscription::STATUS_CANCELLED,
                    'cancelled_at'       => Carbon::now(),
                    'current_period_end' => Carbon::now(),
                ]));

            $now = Carbon::now();
            $subscription = Subscription::create([
                'tenant_id'                => $tenant->id,
                'plan_id'                  => $plan->id,
                'status'                   => Subscription::STATUS_ACTIVE,
                'billing_cycle'            => $cycle,
                'current_period_start'     => $now,
                'current_period_end'       => $this->periodEnd($now, $cycle),
                'payment_provider'         => 'free',
                'provider_subscription_id' => null,
            ]);

            $this->syncTenantPlan($tenant, $plan);

            return new SubscribeResult($subscription, null);
        });
    }

    public function cancel(Subscription $subscription, bool $immediately = false): Subscription
    {
        return DB::transaction(function () use ($subscription, $immediately) {
            $gateway = $this->resolveGatewayFor($subscription);
            $gateway?->cancel($subscription);

            if ($immediately) {
                $subscription->update([
                    'status' => Subscription::STATUS_CANCELLED,
                    'cancelled_at' => Carbon::now(),
                    'cancel_at_period_end' => false,
                    'current_period_end' => Carbon::now(),
                ]);
            } else {
                $subscription->update([
                    'cancel_at_period_end' => true,
                    'cancelled_at' => Carbon::now(),
                ]);
            }

            return $subscription->refresh();
        });
    }

    public function resume(Subscription $subscription): Subscription
    {
        $subscription->update([
            'cancel_at_period_end' => false,
            'cancelled_at' => null,
            'status' => Subscription::STATUS_ACTIVE,
        ]);

        return $subscription->refresh();
    }

    protected function cancelExistingSubscriptions(Tenant $tenant, GatewayDriver $fallback): void
    {
        $tenant->subscriptions()
            ->whereIn('status', [Subscription::STATUS_ACTIVE, Subscription::STATUS_TRIALING, Subscription::STATUS_PAST_DUE])
            ->each(function (Subscription $sub) use ($fallback) {
                $gateway = $this->resolveGatewayFor($sub) ?? $fallback;
                $gateway->cancel($sub);
                $sub->update([
                    'status' => Subscription::STATUS_CANCELLED,
                    'cancelled_at' => Carbon::now(),
                    'current_period_end' => Carbon::now(),
                ]);
            });
    }

    protected function resolveGatewayFor(Subscription $subscription): ?GatewayDriver
    {
        if (! $subscription->payment_provider) {
            return null;
        }
        try {
            return $this->gateways->driver($subscription->payment_provider);
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * Persist a "pending" payment record the moment a redirect-based order is created.
     * The cron / callback will update this record once the order is confirmed.
     */
    protected function savePendingPayment(Tenant $tenant, Plan $plan, string $cycle, ChargeResult $result, GatewayDriver $gateway): Payment
    {
        return Payment::create([
            'tenant_id'          => $tenant->id,
            'plan_id'            => $plan->id,
            'billing_cycle'      => $cycle,
            'amount_cents'       => $result->amountCents,
            'currency'           => $result->currency,
            'status'             => Payment::STATUS_PENDING,
            'description'        => "Subscription: {$plan->name} ({$cycle})",
            'payment_provider'   => $gateway->name(),
            'provider_payment_id' => $result->providerPaymentId,
        ]);
    }

    protected function recordPayment(Tenant $tenant, Subscription $subscription, Plan $plan, ChargeResult $result, string $description, GatewayDriver $gateway): void
    {
        if ($result->amountCents <= 0) {
            return;
        }

        Payment::create([
            'tenant_id' => $tenant->id,
            'subscription_id' => $subscription->id,
            'plan_id' => $plan->id,
            'amount_cents' => $result->amountCents,
            'currency' => $result->currency,
            'status' => $result->status,
            'description' => $description,
            'payment_provider' => $gateway->name(),
            'provider_payment_id' => $result->providerPaymentId,
            'paid_at' => Carbon::now(),
        ]);
    }

    protected function syncTenantPlan(Tenant $tenant, Plan $plan): void
    {
        $tenant->update(['plan' => $plan->slug]);
    }

    protected function periodEnd(Carbon $start, string $cycle): Carbon
    {
        return $cycle === Subscription::CYCLE_YEARLY ? $start->copy()->addYear() : $start->copy()->addMonth();
    }

    protected function normalizeCycle(?string $cycle): string
    {
        return $cycle === Subscription::CYCLE_YEARLY ? Subscription::CYCLE_YEARLY : Subscription::CYCLE_MONTHLY;
    }
}
