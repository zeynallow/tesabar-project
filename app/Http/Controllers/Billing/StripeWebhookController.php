<?php

namespace App\Http\Controllers\Billing;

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
use Stripe\Webhook;

class StripeWebhookController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $gateway = PaymentGatewayModel::where('slug', 'stripe')->first();
        if (! $gateway || ! $gateway->is_enabled) {
            return response('Stripe gateway disabled.', 200);
        }

        $secret = $gateway->config['webhook_secret'] ?? null;
        $payload = $request->getContent();
        $signature = $request->header('Stripe-Signature');

        try {
            $event = $secret
                ? Webhook::constructEvent($payload, $signature, $secret)
                : json_decode($payload, false, 512, JSON_THROW_ON_ERROR);
        } catch (\Throwable $e) {
            Log::warning('Stripe webhook signature failed', ['error' => $e->getMessage()]);
            return response('Invalid signature.', 400);
        }

        $type = is_object($event) ? $event->type : ($event['type'] ?? null);
        $object = is_object($event) ? $event->data->object : ($event['data']['object'] ?? []);

        match ($type) {
            'checkout.session.completed' => $this->handleCheckoutCompleted((array) $object),
            'invoice.payment_succeeded' => $this->handleInvoicePaid((array) $object),
            'invoice.payment_failed' => $this->handleInvoiceFailed((array) $object),
            'customer.subscription.deleted' => $this->handleSubscriptionDeleted((array) $object),
            'customer.subscription.updated' => $this->handleSubscriptionUpdated((array) $object),
            default => null,
        };

        return response('ok', 200);
    }

    protected function handleCheckoutCompleted(array $session): void
    {
        $metadata = $session['metadata'] ?? [];
        $tenantId = (int) ($metadata['tenant_id'] ?? 0);
        $planId = (int) ($metadata['plan_id'] ?? 0);
        $cycle = $metadata['billing_cycle'] ?? Subscription::CYCLE_MONTHLY;
        $replacingId = (int) ($metadata['replacing_subscription_id'] ?? 0);

        $tenant = Tenant::find($tenantId);
        $plan = Plan::find($planId);
        if (! $tenant || ! $plan) {
            return;
        }

        if ($replacingId && $previous = Subscription::find($replacingId)) {
            $previous->update([
                'status' => Subscription::STATUS_CANCELLED,
                'cancelled_at' => Carbon::now(),
                'current_period_end' => Carbon::now(),
            ]);
        }

        $now = Carbon::now();
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_id' => $plan->id,
            'status' => Subscription::STATUS_ACTIVE,
            'billing_cycle' => $cycle,
            'current_period_start' => $now,
            'current_period_end' => $cycle === Subscription::CYCLE_YEARLY ? $now->copy()->addYear() : $now->copy()->addMonth(),
            'payment_provider' => 'stripe',
            'provider_subscription_id' => $session['subscription'] ?? null,
        ]);

        $tenant->update(['plan' => $plan->slug]);
    }

    protected function handleInvoicePaid(array $invoice): void
    {
        $subId = $invoice['subscription'] ?? null;
        $subscription = $subId ? Subscription::where('provider_subscription_id', $subId)->first() : null;
        if (! $subscription) {
            return;
        }

        Payment::create([
            'tenant_id' => $subscription->tenant_id,
            'subscription_id' => $subscription->id,
            'plan_id' => $subscription->plan_id,
            'amount_cents' => (int) ($invoice['amount_paid'] ?? 0),
            'currency' => strtoupper($invoice['currency'] ?? 'USD'),
            'status' => Payment::STATUS_SUCCEEDED,
            'description' => $invoice['description'] ?? 'Stripe invoice payment',
            'payment_provider' => 'stripe',
            'provider_payment_id' => $invoice['id'] ?? null,
            'paid_at' => Carbon::now(),
        ]);

        if (! empty($invoice['period_end'])) {
            $subscription->update([
                'status' => Subscription::STATUS_ACTIVE,
                'current_period_end' => Carbon::createFromTimestamp($invoice['period_end']),
            ]);
        }
    }

    protected function handleInvoiceFailed(array $invoice): void
    {
        $subId = $invoice['subscription'] ?? null;
        if (! $subId) {
            return;
        }
        Subscription::where('provider_subscription_id', $subId)
            ->update(['status' => Subscription::STATUS_PAST_DUE]);
    }

    protected function handleSubscriptionDeleted(array $sub): void
    {
        Subscription::where('provider_subscription_id', $sub['id'] ?? '')
            ->update([
                'status' => Subscription::STATUS_CANCELLED,
                'cancelled_at' => Carbon::now(),
                'current_period_end' => Carbon::now(),
            ]);
    }

    protected function handleSubscriptionUpdated(array $sub): void
    {
        $local = Subscription::where('provider_subscription_id', $sub['id'] ?? '')->first();
        if (! $local) {
            return;
        }
        $local->update([
            'cancel_at_period_end' => (bool) ($sub['cancel_at_period_end'] ?? false),
            'current_period_end' => isset($sub['current_period_end'])
                ? Carbon::createFromTimestamp($sub['current_period_end']) : $local->current_period_end,
        ]);
    }
}
