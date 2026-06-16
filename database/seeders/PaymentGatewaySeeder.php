<?php

namespace Database\Seeders;

use App\Models\PaymentGateway;
use Illuminate\Database\Seeder;

class PaymentGatewaySeeder extends Seeder
{
    public function run(): void
    {
        $gateways = [
            [
                'slug' => 'mock',
                'name' => 'Mock (Sandbox)',
                'is_enabled' => true,
                'mode' => 'test',
                'config' => [],
                'sort_order' => 100,
            ],
            [
                'slug' => 'stripe',
                'name' => 'Stripe',
                'is_enabled' => false,
                'mode' => 'test',
                'config' => [],
                'sort_order' => 10,
            ],
        ];

        foreach ($gateways as $data) {
            PaymentGateway::updateOrCreate(
                ['slug' => $data['slug']],
                array_filter($data, fn ($v, $k) => $k !== 'slug', ARRAY_FILTER_USE_BOTH),
            );
        }
    }
}
