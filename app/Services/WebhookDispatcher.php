<?php

namespace App\Services;

use App\Jobs\DispatchWebhookDelivery;
use App\Models\Webhook;
use App\Models\WebhookDelivery;
use Illuminate\Support\Carbon;

class WebhookDispatcher
{
    public function dispatch(int $tenantId, string $event, array $payload): void
    {
        $webhooks = Webhook::query()
            ->withoutGlobalScopes()
            ->where('tenant_id', $tenantId)
            ->where('is_active', true)
            ->get()
            ->filter(fn (Webhook $w) => $w->subscribesTo($event));

        if ($webhooks->isEmpty()) {
            return;
        }

        $body = [
            'event' => $event,
            'tenant_id' => $tenantId,
            'occurred_at' => Carbon::now()->toIso8601String(),
            'data' => $payload,
        ];

        foreach ($webhooks as $webhook) {
            $delivery = WebhookDelivery::create([
                'tenant_id' => $tenantId,
                'webhook_id' => $webhook->id,
                'event' => $event,
                'payload' => $body,
                'status' => WebhookDelivery::STATUS_PENDING,
                'attempts' => 0,
            ]);

            DispatchWebhookDelivery::dispatch($delivery->id);
        }
    }
}
