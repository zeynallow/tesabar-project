<?php

namespace App\Services;

use App\Exceptions\ParticipationLimitException;
use App\GameTypes\GameTypeRegistry;
use App\Models\Campaign;
use App\Models\Event;
use App\Models\Game;
use App\Models\Participant;
use App\Models\Reward;
use App\Models\RewardGrant;
use App\Models\Tenant;
use App\Models\Webhook;

class SpinService
{
    public function __construct(
        protected GameTypeRegistry $registry,
        protected RewardGrantService $grants,
        protected WebhookDispatcher $webhooks,
        protected UsageService $usage,
    ) {}

    /**
     * Run one play of the given game for a participant.
     *
     * @return array{
     *     index:int,
     *     slice:array,
     *     is_winning:bool,
     *     reward:?Reward,
     *     grant:?RewardGrant
     * }
     *
     * @throws ParticipationLimitException
     */
    public function play(Game $game, Participant $participant, ?Campaign $campaign = null): array
    {
        $this->guardParticipation($participant, $campaign);

        $type = $this->registry->get($game->type);
        $outcome = $type->pick($game->config ?? []);

        $reward = null;
        $grant = null;

        if ($outcome['is_winning'] && $outcome['reward_id'] !== null) {
            $reward = Reward::query()->find($outcome['reward_id']);

            if ($reward !== null) {
                $grant = $this->grants->grant(
                    reward: $reward,
                    participant: $participant,
                    campaign: $campaign,
                    game: $game,
                    metadata: [
                        'slice_index' => $outcome['index'],
                        'slice_label' => $outcome['slice']['label'] ?? null,
                    ],
                );
            }
        }

        Event::create([
            'tenant_id' => $participant->tenant_id,
            'store_id' => $participant->store_id,
            'campaign_id' => $campaign?->id,
            'participant_id' => $participant->id,
            'event_type' => Event::TYPE_GAME_PLAYED,
            'payload' => [
                'winning' => $outcome['is_winning'],
                'slice_index' => $outcome['index'],
            ],
            'occurred_at' => now(),
        ]);

        if ($grant !== null && $reward !== null) {
            $this->webhooks->dispatch($participant->tenant_id, Webhook::EVENT_REWARD_WON, [
                'grant' => [
                    'id' => $grant->id,
                    'code' => $grant->code,
                    'status' => $grant->status,
                    'issued_at' => $grant->issued_at?->toIso8601String(),
                    'expires_at' => $grant->expires_at?->toIso8601String(),
                ],
                'reward' => [
                    'id' => $reward->id,
                    'name' => $reward->name,
                    'type' => $reward->type,
                ],
                'campaign_id' => $campaign?->id,
                'participant' => [
                    'id' => $participant->id,
                    'email' => $participant->email,
                ],
            ]);
        }

        return [
            'index' => $outcome['index'],
            'slice' => $outcome['slice'],
            'is_winning' => $outcome['is_winning'],
            'reward' => $reward,
            'grant' => $grant,
        ];
    }

    protected function guardParticipation(Participant $participant, ?Campaign $campaign): void
    {
        if ($participant->is_blocked) {
            throw new ParticipationLimitException(ParticipationLimitException::SCOPE_BLOCKED);
        }

        $this->guardPlanQuota($participant);

        if ($campaign === null) {
            return;
        }

        $perUser = (int) ($campaign->participation_limit_per_user ?? 0);
        if ($perUser > 0) {
            $used = Event::query()
                ->where('participant_id', $participant->id)
                ->where('campaign_id', $campaign->id)
                ->where('event_type', Event::TYPE_GAME_PLAYED)
                ->count();
            if ($used >= $perUser) {
                throw new ParticipationLimitException(
                    ParticipationLimitException::SCOPE_PER_USER,
                    limit: $perUser,
                    used: $used,
                );
            }
        }

        $global = $campaign->global_participation_limit;
        if ($global !== null && (int) $global > 0) {
            $used = Event::query()
                ->where('campaign_id', $campaign->id)
                ->where('event_type', Event::TYPE_GAME_PLAYED)
                ->count();
            if ($used >= (int) $global) {
                throw new ParticipationLimitException(
                    ParticipationLimitException::SCOPE_GLOBAL,
                    limit: (int) $global,
                    used: $used,
                );
            }
        }
    }

    protected function guardPlanQuota(Participant $participant): void
    {
        $tenant = Tenant::query()->find($participant->tenant_id);
        if ($tenant === null) {
            return;
        }

        $plan = $this->usage->planFor($tenant);
        if ($plan === null) {
            return;
        }

        $limit = $plan->limit('max_monthly_spins');
        if ($limit === null) {
            return;
        }

        $used = $this->usage->snapshot($tenant)['max_monthly_spins'] ?? 0;
        if ($used >= $limit) {
            throw new ParticipationLimitException(
                ParticipationLimitException::SCOPE_PLAN_QUOTA,
                limit: $limit,
                used: $used,
            );
        }
    }
}
