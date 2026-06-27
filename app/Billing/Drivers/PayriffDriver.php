<?php

namespace App\Billing\Drivers;

use App\Billing\ChargeResult;
use App\Billing\Contracts\GatewayDriver;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class PayriffDriver implements GatewayDriver
{
    protected const BASE_URL = 'https://api.payriff.com/api/v3';

    /** @param array<string, mixed> $config */
    public function __construct(protected array $config = [], protected string $mode = 'test') {}

    public static function slug(): string
    {
        return 'payriff';
    }

    public static function displayName(): string
    {
        return 'Payriff';
    }

    public static function configSchema(): array
    {
        return [
            'secret_key' => [
                'label' => 'Secret Key',
                'type' => 'password',
                'required' => true,
                'help' => 'Your Payriff merchant secret key.',
            ],
            'currency' => [
                'label' => 'Currency',
                'type' => 'select',
                'required' => true,
                'options' => ['AZN' => 'AZN', 'USD' => 'USD', 'EUR' => 'EUR'],
                'help' => 'Currency used for payments (default: AZN).',
            ],
            'language' => [
                'label' => 'Payment Page Language',
                'type' => 'select',
                'required' => false,
                'options' => ['AZ' => 'AZ', 'EN' => 'EN', 'RU' => 'RU'],
                'help' => 'Language shown on the Payriff payment page.',
            ],
        ];
    }

    public function name(): string
    {
        return self::slug();
    }

    public function charge(Tenant $tenant, Plan $plan, string $cycle): ChargeResult
    {
        $amountCents = $plan->priceCentsFor($cycle);
        $amount      = round($amountCents / 100, 2);
        $currency    = $this->config['currency'] ?? $plan->currency;
        $appUrl      = rtrim(config('app.url'), '/');

        $response = Http::withHeaders([
            'Authorization' => $this->secretKey(),
            'Content-Type'  => 'application/json',
        ])->post(self::BASE_URL . '/orders', [
            'amount'      => $amount,
            'language'    => $this->config['language'] ?? 'EN',
            'currency'    => $currency,
            'description' => "Subscription: {$plan->name} ({$cycle})",
            'callbackUrl' => $appUrl . '/api/webhooks/payriff',
            'cardSave'    => false,
            'operation'   => 'PURCHASE',
            'metadata'    => [
                'tenant_id'    => (string) $tenant->id,
                'plan_id'      => (string) $plan->id,
                'billing_cycle' => $cycle,
            ],
        ]);

        if (! $response->successful()) {
            Log::error('Payriff create order failed', ['status' => $response->status(), 'body' => $response->body()]);
            throw new RuntimeException('Payriff payment initiation failed.');
        }

        $data = $response->json();

        if (($data['code'] ?? null) !== '00000') {
            Log::error('Payriff create order error', ['data' => $data]);
            throw new RuntimeException('Payriff error: ' . ($data['message'] ?? 'Unknown error'));
        }

        $payload    = $data['payload'] ?? [];
        $orderId    = $payload['orderId'] ?? null;
        $paymentUrl = $payload['paymentUrl'] ?? null;

        if (! $orderId || ! $paymentUrl) {
            throw new RuntimeException('Payriff returned incomplete order data.');
        }

        return new ChargeResult(
            status: 'pending',
            amountCents: $amountCents,
            currency: $currency,
            providerPaymentId: $orderId,
            providerSubscriptionId: $orderId,
            redirectUrl: $paymentUrl,
        );
    }

    public function cancel(Subscription $subscription): void
    {
        // Payriff is a one-time payment gateway; no subscription to cancel at the provider level.
    }

    public function swap(Subscription $subscription, Plan $newPlan, string $cycle): ChargeResult
    {
        $tenant = $subscription->tenant ?? Tenant::find($subscription->tenant_id);

        return $this->charge($tenant, $newPlan, $cycle);
    }

    /**
     * Refund a Payriff payment via the V3 /refund endpoint.
     *
     * @throws RuntimeException
     */
    public function refund(string $orderId, int $amountCents): void
    {
        $amount = round($amountCents / 100, 2);

        $response = Http::withHeaders([
            'Authorization' => $this->secretKey(),
            'Content-Type'  => 'application/json',
        ])->post(self::BASE_URL . '/refund', [
            'orderId' => $orderId,
            'amount'  => $amount,
        ]);

        if (! $response->successful()) {
            Log::error('Payriff refund failed', [
                'orderId' => $orderId,
                'status'  => $response->status(),
                'body'    => $response->body(),
            ]);
            throw new RuntimeException('Payriff refund request failed.');
        }

        $data = $response->json();

        if (($data['code'] ?? null) !== '00000') {
            Log::error('Payriff refund error', ['orderId' => $orderId, 'data' => $data]);
            throw new RuntimeException('Payriff refund error: ' . ($data['message'] ?? 'Unknown error'));
        }

        Log::info('Payriff refund successful', ['orderId' => $orderId, 'amount' => $amount]);
    }

    /**
     * Fetch order details from Payriff API (used by the callback controller to verify payment).
     *
     * @return array<string, mixed>|null
     */
    public function getOrder(string $orderId): ?array
    {
        $response = Http::withHeaders([
            'Authorization' => $this->secretKey(),
        ])->get(self::BASE_URL . "/orders/{$orderId}");

        if (! $response->successful()) {
            Log::warning('Payriff getOrder failed', ['orderId' => $orderId, 'status' => $response->status()]);
            return null;
        }

        $data = $response->json();

        return $data['payload'] ?? null;
    }

    protected function secretKey(): string
    {
        $key = $this->config['secret_key'] ?? null;
        if (! $key) {
            throw new RuntimeException('Payriff secret_key is not configured.');
        }
        return $key;
    }
}
