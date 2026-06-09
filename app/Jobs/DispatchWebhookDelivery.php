<?php

namespace App\Jobs;

use App\Models\Webhook;
use App\Models\WebhookDelivery;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Throwable;

class DispatchWebhookDelivery implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;
    public int $timeout = 15;

    public function __construct(public int $deliveryId) {}

    public function backoff(): array
    {
        return [30, 120, 600, 1800];
    }

    public function handle(): void
    {
        $delivery = WebhookDelivery::query()->withoutGlobalScopes()->find($this->deliveryId);
        if ($delivery === null) {
            return;
        }
        if ($delivery->status === WebhookDelivery::STATUS_DELIVERED) {
            return;
        }

        $webhook = Webhook::query()->withoutGlobalScopes()->find($delivery->webhook_id);
        if ($webhook === null || ! $webhook->is_active) {
            $delivery->update([
                'status' => WebhookDelivery::STATUS_FAILED,
                'response_body' => 'webhook missing or inactive',
            ]);
            return;
        }

        $body = json_encode($delivery->payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $timestamp = (string) Carbon::now()->timestamp;
        $signature = hash_hmac('sha256', $timestamp.'.'.$body, $webhook->secret);

        $delivery->increment('attempts');

        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
                'User-Agent' => 'Tesabar-Webhook/1.0',
                'X-Tesabar-Event' => $delivery->event,
                'X-Tesabar-Delivery' => (string) $delivery->id,
                'X-Tesabar-Timestamp' => $timestamp,
                'X-Tesabar-Signature' => 'sha256='.$signature,
            ])->timeout($this->timeout)->withBody($body, 'application/json')->post($webhook->url);

            $delivery->forceFill([
                'response_code' => $response->status(),
                'response_body' => mb_substr((string) $response->body(), 0, 4000),
            ])->save();

            if ($response->successful()) {
                $delivery->update([
                    'status' => WebhookDelivery::STATUS_DELIVERED,
                    'delivered_at' => Carbon::now(),
                    'next_attempt_at' => null,
                ]);
                $webhook->update([
                    'last_delivered_at' => Carbon::now(),
                    'failure_count' => 0,
                ]);
                return;
            }

            throw new \RuntimeException('HTTP '.$response->status());
        } catch (Throwable $e) {
            $delivery->forceFill([
                'response_body' => mb_substr($e->getMessage(), 0, 4000),
            ])->save();

            if ($delivery->attempts >= $this->tries) {
                $delivery->update([
                    'status' => WebhookDelivery::STATUS_FAILED,
                    'next_attempt_at' => null,
                ]);
                $webhook->increment('failure_count');
                return;
            }

            $offsets = $this->backoff();
            $delaySeconds = $offsets[min($delivery->attempts - 1, count($offsets) - 1)] ?? 60;
            $delivery->update([
                'next_attempt_at' => Carbon::now()->addSeconds($delaySeconds),
            ]);

            $this->release($delaySeconds);
        }
    }
}
