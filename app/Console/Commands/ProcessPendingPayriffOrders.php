<?php

namespace App\Console\Commands;

use App\Billing\Drivers\PayriffDriver;
use App\Models\Payment;
use App\Models\PaymentGateway;
use App\Services\PayriffOrderProcessor;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

#[Signature('tesabar:process-pending-payriff')]
#[Description('Check pending Payriff orders and activate confirmed subscriptions.')]
class ProcessPendingPayriffOrders extends Command
{
    public function handle(): int
    {
        $gateway = PaymentGateway::where('slug', 'payriff')
            ->where('is_enabled', true)
            ->first();

        if (! $gateway) {
            $this->info('Payriff gateway not enabled — skipping.');
            return self::SUCCESS;
        }

        // Only check payments created in the last 24 hours.
        // Orders older than that will either be EXPIRED on Payriff's side or truly abandoned.
        $pendings = Payment::where('status', Payment::STATUS_PENDING)
            ->where('payment_provider', 'payriff')
            ->whereNotNull('provider_payment_id')
            ->where('created_at', '>=', Carbon::now()->subHours(24))
            ->get();

        if ($pendings->isEmpty()) {
            $this->info('No pending Payriff payments found.');
            return self::SUCCESS;
        }

        $this->info("Processing {$pendings->count()} pending Payriff payment(s)...");

        $driver    = new PayriffDriver($gateway->config ?? [], $gateway->mode);
        $processor = new PayriffOrderProcessor();

        foreach ($pendings as $payment) {
            $orderId = $payment->provider_payment_id;

            $order = $driver->getOrder($orderId);

            if (! $order) {
                $this->warn("  [#{$payment->id}] Could not fetch order {$orderId} — skipping.");
                continue;
            }

            $payriffStatus = $order['paymentStatus'] ?? 'UNKNOWN';
            $resultStatus  = $processor->process($payment, $order);

            if ($resultStatus === null) {
                $this->line("  [#{$payment->id}] Still in-progress ({$payriffStatus}) — leaving pending.");
            } else {
                $this->line("  [#{$payment->id}] {$payriffStatus} → {$resultStatus}");
            }
        }

        $this->info('Done.');
        return self::SUCCESS;
    }
}
