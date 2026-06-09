<?php

namespace App\Billing;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Support\Str;

class MockPaymentGateway implements PaymentGateway
{
    public function name(): string
    {
        return 'mock';
    }

    public function charge(Tenant $tenant, Plan $plan, string $cycle): ChargeResult
    {
        return new ChargeResult(
            status: 'succeeded',
            amountCents: $plan->priceCentsFor($cycle),
            currency: $plan->currency,
            providerPaymentId: 'mock_pi_'.Str::random(20),
            providerSubscriptionId: 'mock_sub_'.Str::random(20),
        );
    }

    public function cancel(Subscription $subscription): void
    {
        // no-op for mock; provider records would be released here
    }

    public function swap(Subscription $subscription, Plan $newPlan, string $cycle): ChargeResult
    {
        return new ChargeResult(
            status: 'succeeded',
            amountCents: $newPlan->priceCentsFor($cycle),
            currency: $newPlan->currency,
            providerPaymentId: 'mock_pi_'.Str::random(20),
            providerSubscriptionId: $subscription->provider_subscription_id ?? 'mock_sub_'.Str::random(20),
        );
    }
}
