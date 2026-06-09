<?php

namespace App\Services;

use App\Exceptions\RewardUnavailableException;
use App\Models\Campaign;
use App\Models\Event;
use App\Models\Game;
use App\Models\Participant;
use App\Models\Reward;
use App\Models\RewardCode;
use App\Models\RewardGrant;
use App\Models\Webhook;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RewardGrantService
{
    public function __construct(protected WebhookDispatcher $webhooks) {}

    public function grant(
        Reward $reward,
        Participant $participant,
        ?Campaign $campaign = null,
        ?Game $game = null,
        array $metadata = [],
    ): RewardGrant {
        return DB::transaction(function () use ($reward, $participant, $campaign, $game, $metadata) {
            $reward = Reward::query()->lockForUpdate()->findOrFail($reward->id);

            $this->assertAvailable($reward, $participant);

            $config = $reward->config ?? [];
            $now = Carbon::now();

            $poolCode = null;
            if ($reward->type === Reward::TYPE_COUPON && ($config['code_source'] ?? 'generated') === 'pool') {
                $poolCode = $this->reserveFromPool($reward);
            }

            $code = $poolCode?->code ?? $this->generateCode($reward);
            $expiresAt = $this->resolveExpiry($reward, $config, $now);

            $grant = RewardGrant::create([
                'tenant_id' => $reward->tenant_id,
                'campaign_id' => $campaign?->id,
                'game_id' => $game?->id,
                'reward_id' => $reward->id,
                'participant_id' => $participant->id,
                'code' => $code,
                'status' => RewardGrant::STATUS_ISSUED,
                'issued_at' => $now,
                'expires_at' => $expiresAt,
                'metadata' => $metadata ?: null,
            ]);

            if ($poolCode !== null) {
                $poolCode->update([
                    'status' => RewardCode::STATUS_ASSIGNED,
                    'grant_id' => $grant->id,
                    'assigned_at' => $now,
                ]);
            }

            return $grant;
        });
    }

    protected function reserveFromPool(Reward $reward): RewardCode
    {
        $code = RewardCode::query()
            ->where('reward_id', $reward->id)
            ->where('status', RewardCode::STATUS_AVAILABLE)
            ->lockForUpdate()
            ->orderBy('id')
            ->first();

        if ($code === null) {
            throw new RewardUnavailableException('pool_exhausted');
        }

        return $code;
    }

    public function markUsed(RewardGrant $grant, string $source = 'manual', array $metadata = []): RewardGrant
    {
        return DB::transaction(function () use ($grant, $source, $metadata) {
            $grant = RewardGrant::query()->lockForUpdate()->findOrFail($grant->id);

            if ($grant->status === RewardGrant::STATUS_USED) {
                return $grant;
            }
            if ($grant->status === RewardGrant::STATUS_REVOKED) {
                throw new RewardUnavailableException('revoked');
            }
            if ($grant->expires_at !== null && $grant->expires_at->lessThan(Carbon::now())) {
                $grant->update(['status' => RewardGrant::STATUS_EXPIRED]);
                throw new RewardUnavailableException('expired');
            }

            $now = Carbon::now();
            $grant->update([
                'status' => RewardGrant::STATUS_USED,
                'used_at' => $now,
                'metadata' => array_merge((array) ($grant->metadata ?? []), [
                    'used_source' => $source,
                ], $metadata),
            ]);

            $this->recordUsageEvent($grant, $source);

            $this->webhooks->dispatch($grant->tenant_id, Webhook::EVENT_COUPON_USED, [
                'grant' => [
                    'id' => $grant->id,
                    'code' => $grant->code,
                    'reward_id' => $grant->reward_id,
                    'campaign_id' => $grant->campaign_id,
                    'participant_id' => $grant->participant_id,
                    'used_at' => $grant->used_at?->toIso8601String(),
                    'source' => $source,
                ],
            ]);

            return $grant;
        });
    }

    public function revoke(RewardGrant $grant, ?string $reason = null): RewardGrant
    {
        if ($grant->status === RewardGrant::STATUS_USED) {
            throw new RewardUnavailableException('already_used');
        }

        $grant->update([
            'status' => RewardGrant::STATUS_REVOKED,
            'metadata' => array_merge((array) ($grant->metadata ?? []), [
                'revoked_at' => Carbon::now()->toIso8601String(),
                'revoke_reason' => $reason,
            ]),
        ]);

        return $grant;
    }

    protected function recordUsageEvent(RewardGrant $grant, string $source): void
    {
        $participant = Participant::query()
            ->withoutGlobalScopes()
            ->find($grant->participant_id);

        if ($participant === null) {
            return;
        }

        Event::create([
            'tenant_id' => $grant->tenant_id,
            'store_id' => $participant->store_id,
            'campaign_id' => $grant->campaign_id,
            'participant_id' => $grant->participant_id,
            'session_id' => null,
            'event_type' => Event::TYPE_COUPON_USED,
            'page_url' => null,
            'payload' => [
                'grant_id' => $grant->id,
                'code' => $grant->code,
                'source' => $source,
            ],
            'occurred_at' => Carbon::now(),
        ]);
    }

    protected function assertAvailable(Reward $reward, Participant $participant): void
    {
        if (! $reward->is_active) {
            throw new RewardUnavailableException('inactive');
        }

        $now = Carbon::now();
        if ($reward->starts_at && $reward->starts_at->greaterThan($now)) {
            throw new RewardUnavailableException('not_started');
        }
        if ($reward->ends_at && $reward->ends_at->lessThan($now)) {
            throw new RewardUnavailableException('expired');
        }

        if ($reward->usage_limit !== null) {
            $issued = RewardGrant::query()
                ->where('reward_id', $reward->id)
                ->whereIn('status', [RewardGrant::STATUS_ISSUED, RewardGrant::STATUS_USED])
                ->count();

            if ($issued >= $reward->usage_limit) {
                throw new RewardUnavailableException('quota_reached');
            }
        }

        if ($reward->per_user_limit !== null) {
            $perUser = RewardGrant::query()
                ->where('reward_id', $reward->id)
                ->where('participant_id', $participant->id)
                ->whereIn('status', [RewardGrant::STATUS_ISSUED, RewardGrant::STATUS_USED])
                ->count();

            if ($perUser >= $reward->per_user_limit) {
                throw new RewardUnavailableException('per_user_limit_reached');
            }
        }
    }

    protected function generateCode(Reward $reward): ?string
    {
        if ($reward->type !== Reward::TYPE_COUPON) {
            return null;
        }

        $prefix = strtoupper((string) ($reward->config['code_prefix'] ?? 'WIN'));

        for ($i = 0; $i < 5; $i++) {
            $candidate = $prefix.'-'.strtoupper(Str::random(8));
            $exists = RewardGrant::query()->where('code', $candidate)->exists();
            if (! $exists) {
                return $candidate;
            }
        }

        return $prefix.'-'.strtoupper(Str::random(12));
    }

    protected function resolveExpiry(Reward $reward, array $config, Carbon $now): ?Carbon
    {
        $days = $config['expires_in_days'] ?? null;
        if (is_numeric($days) && (int) $days > 0) {
            return $now->copy()->addDays((int) $days);
        }

        return $reward->ends_at;
    }
}
