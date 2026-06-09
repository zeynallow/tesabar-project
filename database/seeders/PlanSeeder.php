<?php

namespace Database\Seeders;

use App\Models\Plan;
use Illuminate\Database\Seeder;

class PlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'slug' => 'free',
                'name' => 'Free',
                'description' => 'For exploring the platform with a single campaign.',
                'monthly_price_cents' => 0,
                'yearly_price_cents' => 0,
                'currency' => 'USD',
                'features' => [
                    '1 active campaign',
                    'Fortune wheel & scratch card',
                    'Basic analytics',
                ],
                'limits' => [
                    'max_campaigns' => 1,
                    'max_games' => 2,
                    'max_rewards' => 5,
                    'max_team_members' => 1,
                    'max_monthly_spins' => 500,
                    'max_webhooks' => 0,
                    'max_stores' => 1,
                ],
                'sort_order' => 10,
            ],
            [
                'slug' => 'starter',
                'name' => 'Starter',
                'description' => 'For growing stores that want more reach.',
                'monthly_price_cents' => 2900,
                'yearly_price_cents' => 29000,
                'currency' => 'USD',
                'features' => [
                    '5 active campaigns',
                    'All game types',
                    'Webhooks & integrations',
                    'Email notifications',
                ],
                'limits' => [
                    'max_campaigns' => 5,
                    'max_games' => 10,
                    'max_rewards' => 25,
                    'max_team_members' => 3,
                    'max_monthly_spins' => 10000,
                    'max_webhooks' => 3,
                    'max_stores' => 3,
                ],
                'sort_order' => 20,
            ],
            [
                'slug' => 'pro',
                'name' => 'Pro',
                'description' => 'For high-volume merchants and agencies.',
                'monthly_price_cents' => 9900,
                'yearly_price_cents' => 99000,
                'currency' => 'USD',
                'features' => [
                    'Unlimited campaigns',
                    'Priority support',
                    'Advanced analytics',
                    'Custom branding',
                ],
                'limits' => [
                    'max_campaigns' => null,
                    'max_games' => null,
                    'max_rewards' => null,
                    'max_team_members' => 20,
                    'max_monthly_spins' => 100000,
                    'max_webhooks' => 20,
                    'max_stores' => 20,
                ],
                'sort_order' => 30,
            ],
        ];

        foreach ($plans as $data) {
            Plan::updateOrCreate(['slug' => $data['slug']], $data);
        }
    }
}
