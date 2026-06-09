<?php

namespace App\Billing;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;

interface PaymentGateway
{
    public function name(): string;

    public function charge(Tenant $tenant, Plan $plan, string $cycle): ChargeResult;

    public function cancel(Subscription $subscription): void;

    public function swap(Subscription $subscription, Plan $newPlan, string $cycle): ChargeResult;
}
