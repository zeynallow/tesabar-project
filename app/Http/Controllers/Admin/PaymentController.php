<?php

namespace App\Http\Controllers\Admin;

use App\Billing\Drivers\PayriffDriver;
use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\PaymentGateway as PaymentGatewayModel;
use Illuminate\Http\RedirectResponse;

class PaymentController extends Controller
{
    public function refund(Payment $payment): RedirectResponse
    {
        if ($payment->status !== Payment::STATUS_SUCCEEDED) {
            return back()->with('error', 'Only successful payments can be refunded.');
        }

        if ($payment->payment_provider !== 'payriff') {
            return back()->with('error', 'Refund is only supported for Payriff payments at this time.');
        }

        if (! $payment->provider_payment_id) {
            return back()->with('error', 'No provider payment ID found for this payment.');
        }

        $gateway = PaymentGatewayModel::where('slug', 'payriff')->first();

        if (! $gateway || ! $gateway->is_enabled) {
            return back()->with('error', 'Payriff gateway is not enabled.');
        }

        try {
            $driver = new PayriffDriver($gateway->config ?? [], $gateway->mode);
            $driver->refund($payment->provider_payment_id, $payment->amount_cents);
            $payment->update(['status' => Payment::STATUS_REFUNDED]);

            return back()->with('success', "Payment #{$payment->id} refunded successfully.");
        } catch (\Throwable $e) {
            return back()->with('error', 'Refund failed: ' . $e->getMessage());
        }
    }
}
