<?php

namespace App\Http\Controllers;

use App\Jobs\DispatchWebhookDelivery;
use App\Models\Webhook;
use App\Models\WebhookDelivery;
use App\Services\UsageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WebhookController extends Controller
{
    public function __construct(protected UsageService $usage) {}

    public function index(Request $request): Response
    {
        $webhooks = Webhook::query()
            ->orderByDesc('id')
            ->get(['id', 'name', 'url', 'events', 'is_active', 'last_delivered_at', 'failure_count', 'created_at'])
            ->map(fn (Webhook $w) => [
                'id' => $w->id,
                'name' => $w->name,
                'url' => $w->url,
                'events' => $w->events,
                'is_active' => $w->is_active,
                'last_delivered_at' => $w->last_delivered_at?->toIso8601String(),
                'failure_count' => $w->failure_count,
                'created_at' => $w->created_at?->toIso8601String(),
            ]);

        $deliveries = WebhookDelivery::query()
            ->orderByDesc('id')
            ->limit(50)
            ->get(['id', 'webhook_id', 'event', 'status', 'response_code', 'attempts', 'delivered_at', 'created_at'])
            ->map(fn (WebhookDelivery $d) => [
                'id' => $d->id,
                'webhook_id' => $d->webhook_id,
                'event' => $d->event,
                'status' => $d->status,
                'response_code' => $d->response_code,
                'attempts' => $d->attempts,
                'delivered_at' => $d->delivered_at?->toIso8601String(),
                'created_at' => $d->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Settings/Webhooks', [
            'webhooks' => $webhooks,
            'deliveries' => $deliveries,
            'events' => Webhook::EVENTS,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);

        $tenant = $request->user()->tenant;
        if ($tenant && ! $this->usage->canCreate($tenant, 'max_webhooks')) {
            return back()->with('error', $this->usage->limitMessage($tenant, 'max_webhooks'));
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'url' => ['required', 'url', 'max:2048', 'starts_with:https://,http://'],
            'events' => ['required', 'array', 'min:1'],
            'events.*' => ['string', Rule::in(Webhook::EVENTS)],
            'is_active' => ['required', 'boolean'],
        ]);

        $webhook = Webhook::create([
            'name' => $data['name'],
            'url' => $data['url'],
            'events' => array_values(array_unique($data['events'])),
            'is_active' => $data['is_active'],
            'secret' => 'whsec_'.Str::random(48),
        ]);

        return back()->with('success', "Webhook \"{$webhook->name}\" created.")
            ->with('webhook_secret', $webhook->secret);
    }

    public function update(Request $request, Webhook $webhook): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);
        abort_unless($webhook->tenant_id === $request->user()->tenant_id, 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'url' => ['required', 'url', 'max:2048', 'starts_with:https://,http://'],
            'events' => ['required', 'array', 'min:1'],
            'events.*' => ['string', Rule::in(Webhook::EVENTS)],
            'is_active' => ['required', 'boolean'],
        ]);

        $webhook->update([
            'name' => $data['name'],
            'url' => $data['url'],
            'events' => array_values(array_unique($data['events'])),
            'is_active' => $data['is_active'],
        ]);

        return back()->with('success', 'Webhook updated.');
    }

    public function destroy(Request $request, Webhook $webhook): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);
        abort_unless($webhook->tenant_id === $request->user()->tenant_id, 403);

        $webhook->delete();

        return back()->with('success', 'Webhook deleted.');
    }

    public function rotateSecret(Request $request, Webhook $webhook): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);
        abort_unless($webhook->tenant_id === $request->user()->tenant_id, 403);

        $webhook->update(['secret' => 'whsec_'.Str::random(48)]);

        return back()->with('success', 'Signing secret rotated.')
            ->with('webhook_secret', $webhook->secret);
    }

    public function sendTest(Request $request, Webhook $webhook): RedirectResponse
    {
        abort_unless($request->user()->canManageTeam(), 403);
        abort_unless($webhook->tenant_id === $request->user()->tenant_id, 403);

        $delivery = WebhookDelivery::create([
            'tenant_id' => $webhook->tenant_id,
            'webhook_id' => $webhook->id,
            'event' => 'ping',
            'payload' => [
                'event' => 'ping',
                'tenant_id' => $webhook->tenant_id,
                'occurred_at' => Carbon::now()->toIso8601String(),
                'data' => ['message' => 'Test delivery from Tesabar'],
            ],
            'status' => WebhookDelivery::STATUS_PENDING,
            'attempts' => 0,
        ]);

        DispatchWebhookDelivery::dispatch($delivery->id);

        return back()->with('success', 'Test delivery dispatched.');
    }
}
