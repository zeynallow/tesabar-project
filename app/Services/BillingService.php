<?php

namespace App\Services;

use App\Billing\ChargeResult;
use App\Billing\PaymentGateway;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class BillingService
{
    public function __construct(protected PaymentGateway $gateway) {}

    public function subscribe(Tenant $tenant, Plan $plan, string $cycle = Subscription::CYCLE_MONTHLY): Subscription
    {
        $cycle = $this->normalizeCycle($cycle);

        return DB::transaction(function () use ($tenant, $plan, $cycle) {
            $this->cancelExistingSubscriptions($tenant);

            $result = $this->gateway->charge($tenant, $plan, $cycle);

            $now = Carbon::now();
            $subscription = Subscription::create([
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_ACTIVE,
                'billing_cycle' => $cycle,
                'current_period_start' => $now,
                'current_period_end' => $this->periodEnd($now, $cycle),
                'payment_provider' => $this->gateway->name(),
                'provider_subscription_id' => $result->providerSubscriptionId,
            ]);

            $this->recordPayment($tenant, $subscription, $plan, $result, "Subscribed to {$plan->name}");
            $this->syncTenantPlan($tenant, $plan);

            return $subscription;
        });
    }

    public function changePlan(Subscription $subscription, Plan $newPlan, ?string $cycle = null): Subscription
    {
        $cycle = $this->normalizeCycle($cycle ?? $subscription->billing_cycle);

        return DB::transaction(function () use ($subscription, $newPlan, $cycle) {
            $result = $this->gateway->swap($subscription, $newPlan, $cycle);

            $now = Carbon::now();
            $subscription->update([
                'plan_id' => $newPlan->id,
                'status' => Subscription::STATUS_ACTIVE,
                'billing_cycle' => $cycle,
                'current_period_start' => $now,
                'current_period_end' => $this->periodEnd($now, $cycle),
                'cancel_at_period_end' => false,
                'cancelled_at' => null,
                'provider_subscription_id' => $result->providerSubscriptionId,
            ]);

            $tenant = $subscription->tenant ?? Tenant::find($subscription->tenant_id);
            $this->recordPayment($tenant, $subscription, $newPlan, $result, "Switched to {$newPlan->name}");
            $this->syncTenantPlan($tenant, $newPlan);

            return $subscription->refresh();
        });
    }

    public function cancel(Subscription $subscription, bool $immediately = false): Subscription
    {
        return DB::transaction(function () use ($subscription, $immediately) {
            $this->gateway->cancel($subscription);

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

    protected function cancelExistingSubscriptions(Tenant $tenant): void
    {
        $tenant->subscriptions()
            ->whereIn('status', [Subscription::STATUS_ACTIVE, Subscription::STATUS_TRIALING, Subscription::STATUS_PAST_DUE])
            ->each(function (Subscription $sub) {
                $this->gateway->cancel($sub);
                $sub->update([
                    'status' => Subscription::STATUS_CANCELLED,
                    'cancelled_at' => Carbon::now(),
                    'current_period_end' => Carbon::now(),
                ]);
            });
    }

    protected function recordPayment(Tenant $tenant, Subscription $subscription, Plan $plan, ChargeResult $result, string $description): void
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
            'payment_provider' => $this->gateway->name(),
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
