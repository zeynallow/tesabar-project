<?php

namespace App\Http\Controllers\Billing;

use App\Billing\Drivers\PayriffDriver;
use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\PaymentGateway as PaymentGatewayModel;
use App\Services\PayriffOrderProcessor;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class PayriffCallbackController extends Controller
{
    public function __invoke(Request $request): SymfonyResponse
    {
        $isGet = $request->isMethod('GET');

        $gateway = PaymentGatewayModel::where('slug', 'payriff')->first();

        if (! $gateway || ! $gateway->is_enabled) {
            return $isGet
                ? redirect('/settings/billing?payriff=error')
                : response('ok', 200);
        }

        Log::info('Payriff callback received', ['method' => $request->method(), 'body' => $request->all()]);

        // --- Extract orderId ---
        if ($isGet) {
            $orderId = $request->query('orderId');
            if (! $orderId) {
                // No orderId in redirect — cron will process the order; show neutral message
                return redirect('/settings/billing?payriff=processing');
            }
        } else {
            $orderId = $request->input('payload.orderId');
            if (! $orderId) {
                Log::warning('Payriff POST callback: missing orderId', ['body' => $request->all()]);
                return response('ok', 200);
            }
        }

        // --- Always verify via API (never trust redirect/body data alone) ---
        $driver = new PayriffDriver($gateway->config ?? [], $gateway->mode);
        $order  = $driver->getOrder($orderId);

        if (! $order) {
            // API unreachable — cron will retry; show neutral message
            Log::warning('Payriff callback: could not fetch order', ['orderId' => $orderId]);
            return $isGet ? redirect('/settings/billing?payriff=processing') : response('ok', 200);
        }

        // --- Find the pending payment row created when the order was placed ---
        $payment = Payment::where('provider_payment_id', $orderId)
            ->where('payment_provider', 'payriff')
            ->first();

        if (! $payment) {
            // No record yet — cron will pick it up; show neutral message
            Log::warning('Payriff callback: no pending payment found for order', ['orderId' => $orderId]);
            return $isGet ? redirect('/settings/billing?payriff=processing') : response('ok', 200);
        }

        // --- If already resolved, redirect appropriately ---
        if ($payment->status !== Payment::STATUS_PENDING) {
            Log::info('Payriff callback: payment already resolved', [
                'orderId' => $orderId,
                'status'  => $payment->status,
            ]);
            $redirect = $payment->status === Payment::STATUS_SUCCEEDED ? 'success' : 'error';
            return $isGet ? redirect("/settings/billing?payriff={$redirect}") : response('ok', 200);
        }

        // --- Process via shared service ---
        $processor    = new PayriffOrderProcessor();
        $resultStatus = $processor->process($payment, $order);

        if (! $isGet) {
            return response('ok', 200);
        }

        if ($resultStatus === null) {
            // Order still CREATED on Payriff's side — cron will confirm later
            return redirect('/settings/billing?payriff=processing');
        }

        $paymentStatus = $order['paymentStatus'] ?? null;
        $redirect = match (true) {
            $resultStatus === Payment::STATUS_SUCCEEDED => 'success',
            $paymentStatus === 'CANCELLED'              => 'cancelled',
            default                                     => 'error',
        };

        return redirect("/settings/billing?payriff={$redirect}");
    }
}
