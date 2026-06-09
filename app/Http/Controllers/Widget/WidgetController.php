<?php

namespace App\Http\Controllers\Widget;

use App\Exceptions\ParticipationLimitException;
use App\Exceptions\RewardUnavailableException;
use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Event;
use App\Models\Participant;
use App\Models\RewardGrant;
use App\Models\Store;
use App\Notifications\RewardWonNotification;
use App\Services\CampaignResolver;
use App\Services\ParticipantService;
use App\Services\RewardGrantService;
use App\Services\SpinService;
use App\Support\ParticipantToken;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;

class WidgetController extends Controller
{
    public function __construct(
        protected CampaignResolver $resolver,
        protected ParticipantService $participants,
        protected SpinService $spins,
        protected RewardGrantService $grants,
    ) {}

    public function bootstrap(Request $request): JsonResponse
    {
        $store = $this->store($request);
        $data = $request->validate([
            'fingerprint' => ['required', 'string', 'min:6', 'max:128'],
            'url' => ['nullable', 'string', 'max:2048'],
            'device' => ['nullable', 'string', 'in:desktop,mobile,tablet'],
            'country' => ['nullable', 'string', 'size:2'],
            'cart_value' => ['nullable', 'numeric'],
            'trigger' => ['nullable', 'string'],
        ]);

        $participant = $this->participants->resolve($store, $request, $data['fingerprint']);

        $context = [
            'url' => $data['url'] ?? '',
            'device' => $data['device'] ?? 'desktop',
            'country' => strtoupper($data['country'] ?? ''),
            'cart_value' => (float) ($data['cart_value'] ?? 0),
            'is_returning' => $this->participants->isReturning($participant),
            'trigger' => $data['trigger'] ?? null,
        ];

        $campaign = $this->resolver->resolve($store, $context);

        return response()->json([
            'participant_token' => ParticipantToken::issue($store, $participant->id),
            'store' => [
                'id' => $store->id,
                'name' => $store->name,
                'brand_primary' => $store->brand_primary,
                'brand_secondary' => $store->brand_secondary,
                'currency' => $store->currency,
            ],
            'campaign' => $campaign ? $this->serializeCampaign($campaign) : null,
        ]);
    }

    public function spin(Request $request): JsonResponse
    {
        $store = $this->store($request);
        $data = $request->validate([
            'campaign_id' => ['required', 'integer'],
            'participant_token' => ['required', 'string'],
        ]);

        $participantId = ParticipantToken::verify($store, $data['participant_token']);
        if ($participantId === null) {
            return response()->json(['error' => 'invalid_token'], 401);
        }

        $participant = Participant::query()
            ->where('store_id', $store->id)
            ->find($participantId);

        $campaign = Campaign::query()
            ->where('store_id', $store->id)
            ->with('game')
            ->find($data['campaign_id']);

        if ($participant === null || $campaign === null || $campaign->game === null) {
            return response()->json(['error' => 'not_found'], 404);
        }

        try {
            $outcome = $this->spins->play($campaign->game, $participant, $campaign);
        } catch (ParticipationLimitException $e) {
            $status = $e->scope === ParticipationLimitException::SCOPE_BLOCKED ? 403 : 429;

            return response()->json([
                'error' => 'limit_exceeded',
                'scope' => $e->scope,
                'limit' => $e->limit,
                'used' => $e->used,
            ], $status);
        } catch (RewardUnavailableException $e) {
            return response()->json(['error' => 'reward_unavailable', 'reason' => $e->getMessage()], 422);
        }

        return response()->json([
            'index' => $outcome['index'],
            'slice' => [
                'label' => $outcome['slice']['label'] ?? '',
                'color' => $outcome['slice']['color'] ?? '#6366f1',
            ],
            'is_winning' => $outcome['is_winning'],
            'reward' => $outcome['reward'] ? [
                'id' => $outcome['reward']->id,
                'name' => $outcome['reward']->name,
                'type' => $outcome['reward']->type,
                'config' => $outcome['reward']->config,
            ] : null,
            'grant' => $outcome['grant'] ? [
                'id' => $outcome['grant']->id,
                'code' => $outcome['grant']->code,
                'expires_at' => $outcome['grant']->expires_at?->toIso8601String(),
            ] : null,
        ]);
    }

    public function redeem(Request $request): JsonResponse
    {
        $store = $this->store($request);
        $data = $request->validate([
            'code' => ['required', 'string', 'min:3', 'max:64'],
            'order_id' => ['nullable', 'string', 'max:128'],
            'order_value' => ['nullable', 'numeric'],
        ]);

        $grant = RewardGrant::query()
            ->with('reward:id,config')
            ->where('tenant_id', $store->tenant_id)
            ->whereHas('participant', fn ($q) => $q->where('store_id', $store->id))
            ->where('code', $data['code'])
            ->first();

        if ($grant === null) {
            return response()->json(['error' => 'not_found'], 404);
        }

        $orderValue = isset($data['order_value']) ? (float) $data['order_value'] : null;
        $minOrder = (float) ($grant->reward->config['min_order_amount'] ?? 0);
        if ($minOrder > 0 && ($orderValue === null || $orderValue < $minOrder)) {
            return response()->json([
                'error' => 'min_order_not_met',
                'min_order_amount' => $minOrder,
            ], 422);
        }

        try {
            $this->grants->markUsed($grant, source: 'widget_redeem', metadata: array_filter([
                'order_id' => $data['order_id'] ?? null,
                'order_value' => $orderValue,
            ], fn ($v) => $v !== null));
        } catch (RewardUnavailableException $e) {
            return response()->json(['error' => 'unavailable', 'reason' => $e->getMessage()], 422);
        }

        return response()->json([
            'ok' => true,
            'status' => $grant->fresh()->status,
            'used_at' => $grant->fresh()->used_at?->toIso8601String(),
        ]);
    }

    public function claim(Request $request): JsonResponse
    {
        $store = $this->store($request);
        $data = $request->validate([
            'grant_id' => ['required', 'integer'],
            'participant_token' => ['required', 'string'],
            'email' => ['required', 'email', 'max:191'],
        ]);

        $participantId = ParticipantToken::verify($store, $data['participant_token']);
        if ($participantId === null) {
            return response()->json(['error' => 'invalid_token'], 401);
        }

        $grant = RewardGrant::query()
            ->with('reward:id,name,type')
            ->where('id', $data['grant_id'])
            ->where('tenant_id', $store->tenant_id)
            ->where('participant_id', $participantId)
            ->first();

        if ($grant === null) {
            return response()->json(['error' => 'not_found'], 404);
        }

        $participant = Participant::query()->find($participantId);
        if ($participant !== null && $participant->email !== $data['email']) {
            $participant->forceFill(['email' => $data['email']])->save();
        }

        Notification::route('mail', $data['email'])
            ->notify(new RewardWonNotification($grant, $store));

        return response()->json(['ok' => true]);
    }

    public function track(Request $request): JsonResponse
    {
        $store = $this->store($request);

        $batch = $request->input('events');
        if (! is_array($batch) || $batch === []) {
            $batch = [[
                'event' => $request->input('event'),
                'campaign_id' => $request->input('campaign_id'),
                'participant_token' => $request->input('participant_token'),
                'payload' => $request->input('payload'),
                'occurred_at' => $request->input('occurred_at'),
                'session_id' => $request->input('session_id'),
            ]];
        }

        $accepted = 0;
        $tokenCache = [];
        $now = now();

        foreach ($batch as $entry) {
            if (! is_array($entry) || ! isset($entry['event']) || ! is_string($entry['event'])) {
                continue;
            }
            $type = mb_substr($entry['event'], 0, 64);
            $token = is_string($entry['participant_token'] ?? null) ? $entry['participant_token'] : null;

            if ($token !== null && ! array_key_exists($token, $tokenCache)) {
                $tokenCache[$token] = ParticipantToken::verify($store, $token);
            }

            $payload = is_array($entry['payload'] ?? null) ? $entry['payload'] : null;
            $occurredAt = $this->parseOccurredAt($entry['occurred_at'] ?? null) ?? $now;
            $sessionId = is_string($entry['session_id'] ?? null) ? mb_substr($entry['session_id'], 0, 64) : null;
            $campaignId = isset($entry['campaign_id']) && is_numeric($entry['campaign_id'])
                ? (int) $entry['campaign_id']
                : null;

            Event::create([
                'tenant_id' => $store->tenant_id,
                'store_id' => $store->id,
                'campaign_id' => $campaignId,
                'participant_id' => $token !== null ? $tokenCache[$token] : null,
                'session_id' => $sessionId,
                'event_type' => $type,
                'page_url' => is_string($payload['url'] ?? null) ? mb_substr($payload['url'], 0, 2048) : null,
                'payload' => $payload,
                'occurred_at' => $occurredAt,
            ]);
            $accepted++;
        }

        return response()->json(['ok' => true, 'accepted' => $accepted]);
    }

    protected function parseOccurredAt(mixed $value): ?\Illuminate\Support\Carbon
    {
        if (! is_string($value) && ! is_int($value)) {
            return null;
        }

        try {
            return \Illuminate\Support\Carbon::parse((string) $value);
        } catch (\Throwable) {
            return null;
        }
    }

    protected function store(Request $request): Store
    {
        /** @var Store $store */
        $store = $request->attributes->get('widget_store');

        return $store;
    }

    protected function serializeCampaign(Campaign $campaign): array
    {
        $campaign->loadMissing('game', 'triggers');

        return [
            'id' => $campaign->id,
            'slug' => $campaign->slug,
            'name' => $campaign->name,
            'triggers' => $campaign->triggers->map(fn ($t) => [
                'type' => $t->trigger_type,
                'config' => $t->config ?? [],
            ])->all(),
            'game' => $campaign->game ? [
                'id' => $campaign->game->id,
                'type' => $campaign->game->type,
                'config' => $this->sanitizeGameConfig($campaign->game->config ?? []),
            ] : null,
        ];
    }

    protected function sanitizeGameConfig(array $config): array
    {
        $slices = array_map(function ($s) {
            return [
                'label' => $s['label'] ?? '',
                'color' => $s['color'] ?? '#6366f1',
            ];
        }, $config['slices'] ?? []);

        return [
            'slices' => $slices,
            'spin_button_label' => $config['spin_button_label'] ?? 'Spin',
            'intro_title' => $config['intro_title'] ?? '',
            'intro_description' => $config['intro_description'] ?? '',
        ];
    }
}
