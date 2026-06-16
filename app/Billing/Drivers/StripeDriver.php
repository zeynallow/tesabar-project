<?php

namespace App\Billing\Drivers;

use App\Billing\ChargeResult;
use App\Billing\Contracts\GatewayDriver;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use RuntimeException;
use Stripe\Checkout\Session as CheckoutSession;
use Stripe\StripeClient;

class StripeDriver implements GatewayDriver
{
    protected ?StripeClient $client = null;

    /** @param array<string, mixed> $config */
    public function __construct(protected array $config = [], protected string $mode = 'test') {}

    protected function client(): StripeClient
    {
        if ($this->client === null) {
            $secret = $this->config['secret_key'] ?? null;
            if (! $secret) {
                throw new RuntimeException('Stripe secret_key is not configured.');
            }
            $this->client = new StripeClient($secret);
        }
        return $this->client;
    }

    public static function slug(): string
    {
        return 'stripe';
    }

    public static function displayName(): string
    {
        return 'Stripe';
    }

    public static function configSchema(): array
    {
        return [
            'publishable_key' => [
                'label' => 'Publishable Key',
                'type' => 'text',
                'required' => true,
                'help' => 'Starts with pk_test_ or pk_live_',
            ],
            'secret_key' => [
                'label' => 'Secret Key',
                'type' => 'password',
                'required' => true,
                'help' => 'Starts with sk_test_ or sk_live_',
            ],
            'webhook_secret' => [
                'label' => 'Webhook Signing Secret',
                'type' => 'password',
                'required' => false,
                'help' => 'Starts with whsec_. Required to process Stripe webhook events.',
            ],
        ];
    }

    public function name(): string
    {
        return self::slug();
    }

    public function charge(Tenant $tenant, Plan $plan, string $cycle): ChargeResult
    {
        $session = $this->createCheckoutSession($tenant, $plan, $cycle);

        return new ChargeResult(
            status: 'pending',
            amountCents: 0,
            currency: $plan->currency,
            providerPaymentId: $session->id,
            providerSubscriptionId: $session->id,
            redirectUrl: $session->url,
        );
    }

    public function cancel(Subscription $subscription): void
    {
        $providerId = $subscription->provider_subscription_id;
        if (! $providerId || ! str_starts_with($providerId, 'sub_')) {
            return;
        }
        try {
            $this->client()->subscriptions->update($providerId, ['cancel_at_period_end' => true]);
        } catch (\Throwable) {
            // Stripe sub may already be cancelled or removed; ignore so local state stays consistent.
        }
    }

    public function swap(Subscription $subscription, Plan $newPlan, string $cycle): ChargeResult
    {
        $tenant = $subscription->tenant ?? Tenant::find($subscription->tenant_id);
        $session = $this->createCheckoutSession($tenant, $newPlan, $cycle, $subscription);

        return new ChargeResult(
            status: 'pending',
            amountCents: 0,
            currency: $newPlan->currency,
            providerPaymentId: $session->id,
            providerSubscriptionId: $subscription->provider_subscription_id ?? $session->id,
            redirectUrl: $session->url,
        );
    }

    protected function createCheckoutSession(Tenant $tenant, Plan $plan, string $cycle, ?Subscription $replacing = null): CheckoutSession
    {
        $owner = $tenant->users()->where('role', 'owner')->first() ?? $tenant->users()->first();
        $appUrl = rtrim(config('app.url'), '/');

        return $this->client()->checkout->sessions->create([
            'mode' => 'subscription',
            'customer_email' => $owner?->email,
            'client_reference_id' => (string) $tenant->id,
            'line_items' => [[
                'quantity' => 1,
                'price_data' => [
                    'currency' => strtolower($plan->currency),
                    'unit_amount' => $plan->priceCentsFor($cycle),
                    'recurring' => [
                        'interval' => $cycle === 'yearly' ? 'year' : 'month',
                    ],
                    'product_data' => [
                        'name' => $plan->name,
                        'description' => $plan->description ?: null,
                    ],
                ],
            ]],
            'success_url' => $appUrl.'/settings/billing?stripe=success&session_id={CHECKOUT_SESSION_ID}',
            'cancel_url' => $appUrl.'/settings/billing?stripe=cancel',
            'metadata' => [
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'billing_cycle' => $cycle,
                'replacing_subscription_id' => $replacing?->id,
            ],
        ]);
    }
}
