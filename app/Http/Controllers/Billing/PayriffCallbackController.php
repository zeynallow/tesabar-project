<?php

namespace App\Http\Controllers\Billing;

use App\Billing\Drivers\PayriffDriver;
use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\PaymentGateway as PaymentGatewayModel;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

class PayriffCallbackController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $gateway = PaymentGatewayModel::where('slug', 'payriff')->first();

        if (! $gateway || ! $gateway->is_enabled) {
            return response('Payriff gateway disabled.', 200);
        }

        $body = $request->all();
        Log::info('Payriff callback received', ['body' => $body]);

        // Payriff may nest payload; try both levels
        $orderId = $body['orderId']
            ?? $body['payload']['orderId']
            ?? null;

        if (! $orderId) {
            Log::warning('Payriff callback: missing orderId', ['body' => $body]);
            return response('Missing orderId.', 400);
        }

        // Verify payment status via API (never trust the callback payload alone)
        $driver = new PayriffDriver($gateway->config ?? [], $gateway->mode);
        $order  = $driver->getOrder($orderId);

        if (! $order) {
            Log::warning('Payriff callback: could not retrieve order', ['orderId' => $orderId]);
            return response('ok', 200);
        }

        $paymentStatus = $order['paymentStatus'] ?? null;

        if ($paymentStatus !== 'PAID') {
            Log::info('Payriff callback: order not paid', [
                'orderId' => $orderId,
                'status'  => $paymentStatus,
            ]);
            return response('ok', 200);
        }

        // Idempotency guard – prevent double-processing
        if (Payment::where('provider_payment_id', $orderId)->where('payment_provider', 'payriff')->exists()) {
            Log::info('Payriff callback: order already processed', ['orderId' => $orderId]);
            return response('ok', 200);
        }

        $metadata = $order['metadata'] ?? [];
        $tenantId = (int) ($metadata['tenant_id'] ?? 0);
        $planId   = (int) ($metadata['plan_id'] ?? 0);
        $cycle    = $metadata['billing_cycle'] ?? Subscription::CYCLE_MONTHLY;

        $tenant = Tenant::find($tenantId);
        $plan   = Plan::find($planId);

        if (! $tenant || ! $plan) {
            Log::error('Payriff callback: tenant or plan not found', [
                'tenant_id' => $tenantId,
                'plan_id'   => $planId,
            ]);
            return response('ok', 200);
        }

        // Cancel existing active subscriptions for this tenant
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
            'tenant_id'               => $tenant->id,
            'plan_id'                 => $plan->id,
            'status'                  => Subscription::STATUS_ACTIVE,
            'billing_cycle'           => $cycle,
            'current_period_start'    => $now,
            'current_period_end'      => $cycle === Subscription::CYCLE_YEARLY
                ? $now->copy()->addYear()
                : $now->copy()->addMonth(),
            'payment_provider'        => 'payriff',
            'provider_subscription_id' => $orderId,
        ]);

        $amountCents = (int) round(($order['amount'] ?? 0) * 100);
        $currency    = strtoupper($order['currencyType'] ?? $gateway->config['currency'] ?? 'AZN');

        Payment::create([
            'tenant_id'         => $tenant->id,
            'subscription_id'   => $subscription->id,
            'plan_id'           => $plan->id,
            'amount_cents'      => $amountCents,
            'currency'          => $currency,
            'status'            => Payment::STATUS_SUCCEEDED,
            'description'       => "Payriff – {$plan->name} ({$cycle})",
            'payment_provider'  => 'payriff',
            'provider_payment_id' => $orderId,
            'paid_at'           => Carbon::now(),
        ]);

        $tenant->update(['plan' => $plan->slug]);

        Log::info('Payriff callback: subscription activated', [
            'tenant_id' => $tenant->id,
            'plan'      => $plan->slug,
            'orderId'   => $orderId,
        ]);

        return response('ok', 200);
    }
}
