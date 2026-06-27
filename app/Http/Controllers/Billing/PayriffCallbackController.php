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
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class PayriffCallbackController extends Controller
{
    public function __invoke(Request $request): SymfonyResponse
    {
        $isGet = $request->isMethod('GET');

        $gateway = PaymentGatewayModel::where('slug', 'payriff')->first();

        if (! $gateway || ! $gateway->is_enabled) {
            return $isGet
                ? redirect('/settings/billing?payriff=error')
                : response('Payriff gateway disabled.', 200);
        }

        $body = $request->all();
        Log::info('Payriff callback received', ['method' => $request->method(), 'data' => $body]);

        $driver = new PayriffDriver($gateway->config ?? [], $gateway->mode);

        if ($isGet) {
            // Browser redirect after payment – orderId comes as query param
            $orderId = $request->query('orderId');
            if (! $orderId) {
                return redirect('/settings/billing?payriff=error');
            }
        } else {
            // Server-to-server POST callback – orderId comes in body payload
            $orderId = $body['payload']['orderId'] ?? null;
            if (! $orderId) {
                Log::warning('Payriff POST callback: missing orderId in body', ['data' => $body]);
                return response('ok', 200);
            }
        }

        // Always verify order status via API — never trust redirect/body data alone
        $order = $driver->getOrder($orderId);

        if (! $orderId || ! $order) {
            Log::warning('Payriff callback: missing orderId or order data', ['data' => $body]);
            return $isGet
                ? redirect('/settings/billing?payriff=error')
                : response('ok', 200);
        }

        $paymentStatus = $order['paymentStatus'] ?? null;
        $amountCents   = (int) round(($order['amount'] ?? 0) * 100);
        $currency      = strtoupper($order['currencyType'] ?? $gateway->config['currency'] ?? 'AZN');

        // Parse metadata early — needed for both success and failure paths
        $metadata = $this->parseMetadata($order['metadata'] ?? []);
        $tenantId = (int) ($metadata['tenant_id'] ?? 0);
        $planId   = (int) ($metadata['plan_id'] ?? 0);
        $cycle    = $metadata['billing_cycle'] ?? Subscription::CYCLE_MONTHLY;

        $tenant = Tenant::find($tenantId);
        $plan   = Plan::find($planId);

        // Idempotency guard — prevent double-processing for any status
        if (Payment::where('provider_payment_id', $orderId)->where('payment_provider', 'payriff')->exists()) {
            Log::info('Payriff callback: order already processed', ['orderId' => $orderId, 'status' => $paymentStatus]);
            $redirect = $paymentStatus === 'PAID' ? 'success' : 'error';
            return $isGet ? redirect("/settings/billing?payriff={$redirect}") : response('ok', 200);
        }

        // --- Non-successful statuses: record for admin visibility ---
        if ($paymentStatus !== 'PAID') {
            $mappedStatus = in_array($paymentStatus, ['REFUNDED', 'REVERSE', 'PARTIAL_REFUND'])
                ? Payment::STATUS_REFUNDED
                : Payment::STATUS_FAILED;

            if ($tenant && $plan) {
                Payment::create([
                    'tenant_id'          => $tenant->id,
                    'subscription_id'    => null,
                    'plan_id'            => $plan->id,
                    'amount_cents'       => $amountCents,
                    'currency'           => $currency,
                    'status'             => $mappedStatus,
                    'description'        => "Payriff – {$plan->name} ({$cycle}) — " . strtolower($paymentStatus ?? 'failed'),
                    'payment_provider'   => 'payriff',
                    'provider_payment_id' => $orderId,
                    'paid_at'            => null,
                ]);
            }

            Log::info('Payriff callback: non-paid status recorded', ['orderId' => $orderId, 'status' => $paymentStatus]);
            $redirect = $paymentStatus === 'CANCELLED' ? 'cancelled' : 'error';
            return $isGet ? redirect("/settings/billing?payriff={$redirect}") : response('ok', 200);
        }

        // --- PAID: activate subscription ---
        if (! $tenant || ! $plan) {
            Log::error('Payriff callback: tenant or plan not found', ['tenant_id' => $tenantId, 'plan_id' => $planId]);
            return $isGet ? redirect('/settings/billing?payriff=error') : response('ok', 200);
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
            'tenant_id'                => $tenant->id,
            'plan_id'                  => $plan->id,
            'status'                   => Subscription::STATUS_ACTIVE,
            'billing_cycle'            => $cycle,
            'current_period_start'     => $now,
            'current_period_end'       => $cycle === Subscription::CYCLE_YEARLY
                ? $now->copy()->addYear()
                : $now->copy()->addMonth(),
            'payment_provider'         => 'payriff',
            'provider_subscription_id' => $orderId,
        ]);

        Payment::create([
            'tenant_id'          => $tenant->id,
            'subscription_id'    => $subscription->id,
            'plan_id'            => $plan->id,
            'amount_cents'       => $amountCents,
            'currency'           => $currency,
            'status'             => Payment::STATUS_SUCCEEDED,
            'description'        => "Payriff – {$plan->name} ({$cycle})",
            'payment_provider'   => 'payriff',
            'provider_payment_id' => $orderId,
            'paid_at'            => Carbon::now(),
        ]);

        $tenant->update(['plan' => $plan->slug]);

        Log::info('Payriff callback: subscription activated', [
            'tenant_id' => $tenant->id,
            'plan'      => $plan->slug,
            'orderId'   => $orderId,
        ]);

        return $isGet
            ? redirect('/settings/billing?payriff=success')
            : response('ok', 200);
    }

    /**
     * Parse Payriff metadata which may arrive as:
     *   - array  (already decoded)
     *   - JSON string  e.g. '{"tenant_id":"1"}'
     *   - Java Map.toString()  e.g. '{tenant_id=1, plan_id=3, billing_cycle=monthly}'
     *
     * @return array<string, string>
     */
    protected function parseMetadata(mixed $metadata): array
    {
        if (is_array($metadata)) {
            return $metadata;
        }

        if (! is_string($metadata) || $metadata === '') {
            return [];
        }

        // Try JSON first
        $decoded = json_decode($metadata, true);
        if (is_array($decoded)) {
            return $decoded;
        }

        // Java Map.toString(): {key=value, key2=value2}
        $result  = [];
        $cleaned = trim($metadata, '{} ');
        foreach (explode(', ', $cleaned) as $pair) {
            if (str_contains($pair, '=')) {
                [$key, $value] = explode('=', $pair, 2);
                $result[trim($key)] = trim($value);
            }
        }

        return $result;
    }
}
