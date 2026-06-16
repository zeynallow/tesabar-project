<?php

namespace App\Billing\Contracts;

use App\Billing\ChargeResult;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;

interface GatewayDriver
{
    public static function slug(): string;

    public static function displayName(): string;

    /**
     * Field definitions for the admin configuration form.
     * Each entry: ['label' => string, 'type' => 'text'|'password'|'select'|'checkbox', 'required' => bool, 'help' => ?string, 'options' => ?array]
     */
    public static function configSchema(): array;

    public function name(): string;

    public function charge(Tenant $tenant, Plan $plan, string $cycle): ChargeResult;

    public function cancel(Subscription $subscription): void;

    public function swap(Subscription $subscription, Plan $newPlan, string $cycle): ChargeResult;
}
