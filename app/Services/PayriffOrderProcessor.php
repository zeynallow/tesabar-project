<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Shared Payriff order resolution logic.
 * Used by both PayriffCallbackController (fast-path) and
 * ProcessPendingPayriffOrders command (cron safety-net).
 */
class PayriffOrderProcessor
{
    /**
     * Process a Payriff order result against an existing pending Payment record.
     *
     * @param  Payment              $payment  The pending payment row
     * @param  array<string, mixed> $order    Payload from Payriff getOrder()
     * @return string|null  New payment status, or null if order is still in-progress
     */
    public function process(Payment $payment, array $order): ?string
    {
        // Already resolved — nothing to do
        if ($payment->status !== Payment::STATUS_PENDING) {
            return $payment->status;
        }

        $paymentStatus = $order['paymentStatus'] ?? null;

        // Still waiting (user on payment page)
        if (in_array($paymentStatus, ['CREATED', null], true)) {
            return null;
        }

        // Payriff V3 uses "PAID"; some flows return "APPROVED" — both mean success
        if (in_array($paymentStatus, ['PAID', 'APPROVED'], true)) {
            return $this->confirmPaid($payment, $order);
        }

        return $this->markFailed($payment, $paymentStatus ?? 'UNKNOWN');
    }

    protected function confirmPaid(Payment $payment, array $order): string
    {
        $tenant = Tenant::find($payment->tenant_id);
        $plan   = Plan::find($payment->plan_id);
        $cycle  = $payment->billing_cycle ?? Subscription::CYCLE_MONTHLY;

        if (! $tenant || ! $plan) {
            Log::error('PayriffOrderProcessor: tenant or plan not found', [
                'payment_id' => $payment->id,
                'tenant_id'  => $payment->tenant_id,
                'plan_id'    => $payment->plan_id,
            ]);
            return $this->markFailed($payment, 'PROCESSING_ERROR');
        }

        return DB::transaction(function () use ($payment, $tenant, $plan, $cycle) {
            // Cancel any existing active subscriptions first
            $tenant->subscriptions()
                ->whereIn('status', [
                    Subscription::STATUS_ACTIVE,
                    Subscription::STATUS_TRIALING,
                    Subscription::STATUS_PAST_DUE,
                ])
                ->each(fn (Subscription $sub) => $sub->update([
                    'status'             => Subscription::STATUS_CANCELLED,
                    'cancelled_at'       => Carbon::now(),
                    'current_period_end' => Carbon::now(),
                ]));

            $now          = Carbon::now();
            $subscription = Subscription::create([
                'tenant_id'                => $tenant->id,
                'plan_id'                  => $plan->id,
                'status'                   => Subscription::STATUS_ACTIVE,
                'billing_cycle'            => $cycle,
                'current_period_start'     => $now,
                'current_period_end'       => $cycle === Subscription::CYCLE_YEARLY
                    ? $now->copy()->addYear()
                    : $now->copy()->addMonth(),
                'payment_provider'         => 'payriff',
                'provider_subscription_id' => $payment->provider_payment_id,
            ]);

            $payment->update([
                'subscription_id' => $subscription->id,
                'status'          => Payment::STATUS_SUCCEEDED,
                'paid_at'         => Carbon::now(),
            ]);

            $tenant->update(['plan' => $plan->slug]);

            Log::info('PayriffOrderProcessor: subscription activated', [
                'tenant_id' => $tenant->id,
                'plan'      => $plan->slug,
                'orderId'   => $payment->provider_payment_id,
            ]);

            return Payment::STATUS_SUCCEEDED;
        });
    }

    protected function markFailed(Payment $payment, string $reason): string
    {
        $status = in_array($reason, ['REFUNDED', 'REVERSE', 'PARTIAL_REFUND'], true)
            ? Payment::STATUS_REFUNDED
            : Payment::STATUS_FAILED;

        $payment->update([
            'status'      => $status,
            'description' => rtrim($payment->description, '.') . ' [' . strtolower($reason) . ']',
        ]);

        Log::info('PayriffOrderProcessor: payment marked ' . $status, [
            'payment_id' => $payment->id,
            'reason'     => $reason,
        ]);

        return $status;
    }
}
