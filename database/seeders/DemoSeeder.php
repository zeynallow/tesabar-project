<?php

namespace Database\Seeders;

use App\Models\Campaign;
use App\Models\CampaignTrigger;
use App\Models\Game;
use App\Models\Participant;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Reward;
use App\Models\RewardGrant;
use App\Models\Store;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        // ── 1. Tenant ────────────────────────────────────────────────────────
        $tenant = Tenant::updateOrCreate(
            ['slug' => 'acme-fashion'],
            [
                'name'   => 'Acme Fashion',
                'plan'   => 'starter',
                'status' => 'active',
            ]
        );

        // ── 2. Users ─────────────────────────────────────────────────────────
        $owner = User::updateOrCreate(
            ['email' => 'demo@tesabar.com'],
            [
                'tenant_id'         => $tenant->id,
                'name'              => 'Alex Demo',
                'password'          => Hash::make('demo1234'),
                'role'              => User::ROLE_OWNER,
                'email_verified_at' => now(),
            ]
        );

        User::updateOrCreate(
            ['email' => 'member@tesabar.com'],
            [
                'tenant_id'         => $tenant->id,
                'name'              => 'Sam Member',
                'password'          => Hash::make('demo1234'),
                'role'              => User::ROLE_MEMBER,
                'email_verified_at' => now(),
            ]
        );

        // ── 3. Store ─────────────────────────────────────────────────────────
        $store = Store::firstOrCreate(
            ['tenant_id' => $tenant->id, 'name' => 'Acme Fashion Store'],
            [
                'domain'           => 'shop.acmefashion.example.com',
                'brand_primary'    => '#6366f1',
                'brand_secondary'  => '#ffffff',
                'currency'         => 'USD',
                'timezone'         => 'America/New_York',
                'snippet_key'      => 'demo_' . Str::lower(Str::random(16)),
                'snippet_secret'   => Str::random(32),
                'is_active'        => true,
                'allowed_origins'  => ['shop.acmefashion.example.com'],
            ]
        );

        // ── 4. Rewards ───────────────────────────────────────────────────────
        $r10 = Reward::firstOrCreate(
            ['tenant_id' => $tenant->id, 'name' => '10% Discount'],
            ['type' => 'percent_discount', 'config' => ['value' => 10, 'min_order_amount' => 0], 'is_active' => true]
        );
        $rShip = Reward::firstOrCreate(
            ['tenant_id' => $tenant->id, 'name' => 'Free Shipping'],
            ['type' => 'free_shipping', 'config' => ['min_order_amount' => 0], 'is_active' => true]
        );
        $r20 = Reward::firstOrCreate(
            ['tenant_id' => $tenant->id, 'name' => '20% Discount'],
            ['type' => 'percent_discount', 'config' => ['value' => 20, 'min_order_amount' => 50], 'is_active' => true]
        );
        $rMystery = Reward::firstOrCreate(
            ['tenant_id' => $tenant->id, 'name' => 'Mystery Gift'],
            ['type' => 'custom', 'config' => ['label' => 'A surprise gift on your next order!'], 'is_active' => true]
        );

        // ── 5. Games ─────────────────────────────────────────────────────────
        $wheel = Game::firstOrCreate(
            ['tenant_id' => $tenant->id, 'name' => 'Main Spin Wheel'],
            [
                'type'      => Game::TYPE_FORTUNE_WHEEL,
                'is_active' => true,
                'config'    => [
                    'slices' => [
                        ['label' => '10% off',       'reward_id' => $r10->id,      'weight' => 30, 'color' => '#6366f1', 'is_winning' => true],
                        ['label' => 'Try again',      'reward_id' => null,           'weight' => 40, 'color' => '#475569', 'is_winning' => false],
                        ['label' => 'Free shipping',  'reward_id' => $rShip->id,    'weight' => 20, 'color' => '#22c55e', 'is_winning' => true],
                        ['label' => 'Mystery gift',   'reward_id' => $rMystery->id, 'weight' => 10, 'color' => '#f59e0b', 'is_winning' => true],
                    ],
                    'spin_button_label' => 'Spin to win',
                    'intro_title'       => 'You unlocked a spin!',
                    'intro_description' => 'Try your luck and grab an exclusive reward.',
                ],
            ]
        );

        $scratch = Game::firstOrCreate(
            ['tenant_id' => $tenant->id, 'name' => 'Scratch & Win'],
            [
                'type'      => Game::TYPE_SCRATCH_CARD,
                'is_active' => true,
                'config'    => [
                    'prizes' => [
                        ['label' => '20% off',       'reward_id' => $r20->id,      'weight' => 15, 'color' => '#6366f1', 'is_winning' => true],
                        ['label' => 'No luck',        'reward_id' => null,           'weight' => 55, 'color' => '#475569', 'is_winning' => false],
                        ['label' => 'Free shipping',  'reward_id' => $rShip->id,    'weight' => 20, 'color' => '#22c55e', 'is_winning' => true],
                        ['label' => 'Mystery gift',   'reward_id' => $rMystery->id, 'weight' => 10, 'color' => '#f59e0b', 'is_winning' => true],
                    ],
                    'cover_color'         => '#94a3b8',
                    'cover_label'         => 'Scratch to reveal',
                    'reveal_threshold'    => 55,
                    'reveal_button_label' => 'Reveal',
                    'intro_title'         => 'You unlocked a scratch card!',
                    'intro_description'   => 'Scratch the foil to reveal your prize.',
                ],
            ]
        );

        // ── 6–9 in extended section ───────────────────────────────────────────
        $this->seedCampaignsAndParticipants($tenant, $store, $wheel, $scratch, $r10, $rShip, $r20, $rMystery);
    }

    private function seedCampaignsAndParticipants(
        Tenant $tenant, Store $store, Game $wheel, Game $scratch,
        Reward $r10, Reward $rShip, Reward $r20, Reward $rMystery
    ): void {
        // ── 6. Campaigns ──────────────────────────────────────────────────────
        $activeCampaign = Campaign::firstOrCreate(
            ['tenant_id' => $tenant->id, 'slug' => 'summer-spin-demo'],
            [
                'store_id'  => $store->id,
                'game_id'   => $wheel->id,
                'name'      => 'Summer Spin – Demo',
                'status'    => Campaign::STATUS_ACTIVE,
                'priority'  => 10,
                'starts_at' => now()->subDays(7),
                'ends_at'   => now()->addDays(30),
                'participation_limit_per_user' => 1,
            ]
        );
        CampaignTrigger::firstOrCreate(
            ['campaign_id' => $activeCampaign->id, 'trigger_type' => CampaignTrigger::TYPE_EXIT_INTENT],
            ['config' => []]
        );

        $pausedCampaign = Campaign::firstOrCreate(
            ['tenant_id' => $tenant->id, 'slug' => 'scratch-win-demo'],
            [
                'store_id'  => $store->id,
                'game_id'   => $scratch->id,
                'name'      => 'Scratch & Win – Demo',
                'status'    => Campaign::STATUS_PAUSED,
                'priority'  => 5,
                'starts_at' => now()->subDays(14),
                'ends_at'   => now()->addDays(14),
                'participation_limit_per_user' => 1,
            ]
        );
        CampaignTrigger::firstOrCreate(
            ['campaign_id' => $pausedCampaign->id, 'trigger_type' => CampaignTrigger::TYPE_DELAY],
            ['config' => ['seconds' => 8]]
        );

        // ── 7. Participants + reward grants ───────────────────────────────────
        $countries = ['US', 'GB', 'DE', 'CA', 'FR', 'AU', 'TR'];
        $devices   = ['desktop', 'mobile', 'tablet'];
        $rewards   = [$r10, $rShip, $r20, $rMystery];
        $statuses  = ['issued', 'issued', 'issued', 'used', 'used', 'expired'];

        for ($i = 1; $i <= 40; $i++) {
            $fingerprint = 'demo_fp_' . str_pad((string) $i, 4, '0', STR_PAD_LEFT);
            $participant = Participant::firstOrCreate(
                ['store_id' => $store->id, 'fingerprint' => $fingerprint],
                [
                    'tenant_id'    => $tenant->id,
                    'email'        => $i <= 20 ? "visitor{$i}@example.com" : null,
                    'country'      => $countries[array_rand($countries)],
                    'device_type'  => $devices[array_rand($devices)],
                    'is_blocked'   => false,
                    'first_seen_at'=> now()->subDays(random_int(1, 30)),
                    'last_seen_at' => now()->subDays(random_int(0, 3)),
                ]
            );

            // ~60 % get a reward grant
            if ($i % 5 !== 0) {
                $reward = $rewards[array_rand($rewards)];
                $status = $statuses[array_rand($statuses)];
                RewardGrant::firstOrCreate(
                    ['participant_id' => $participant->id, 'reward_id' => $reward->id],
                    [
                        'tenant_id'   => $tenant->id,
                        'campaign_id' => $activeCampaign->id,
                        'game_id'     => $wheel->id,
                        'code'        => strtoupper(Str::random(8)),
                        'status'      => $status,
                        'issued_at'   => now()->subDays(random_int(0, 15)),
                        'used_at'     => $status === 'used' ? now()->subDays(random_int(0, 5)) : null,
                        'expires_at'  => now()->addDays(30),
                    ]
                );
            }
        }

        // ── 8. Subscription + Payments ────────────────────────────────────────
        $plan = Plan::where('slug', 'starter')->first();
        if ($plan) {
            $sub = Subscription::firstOrCreate(
                ['tenant_id' => $tenant->id],
                [
                    'plan_id'              => $plan->id,
                    'status'               => Subscription::STATUS_ACTIVE,
                    'billing_cycle'        => Subscription::CYCLE_MONTHLY,
                    'current_period_start' => now()->subMonth(),
                    'current_period_end'   => now()->addMonth(),
                    'payment_provider'     => 'mock',
                ]
            );

            $paymentDates = [now()->subMonths(2), now()->subMonth(), now()];
            foreach ($paymentDates as $date) {
                Payment::firstOrCreate(
                    ['tenant_id' => $tenant->id, 'paid_at' => $date->toDateString()],
                    [
                        'subscription_id'   => $sub->id,
                        'plan_id'           => $plan->id,
                        'amount_cents'      => 2900,
                        'currency'          => 'USD',
                        'status'            => Payment::STATUS_SUCCEEDED,
                        'description'       => 'Starter plan – monthly',
                        'payment_provider'  => 'mock',
                        'provider_payment_id' => 'mock_' . Str::random(12),
                        'paid_at'           => $date,
                    ]
                );
            }
        }

        $this->command?->info('✔ DemoSeeder complete. Login: demo@tesabar.com / demo1234');
    }
}
