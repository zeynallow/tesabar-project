<?php

use App\Http\Controllers\Billing\PayriffCallbackController;
use App\Http\Controllers\Billing\StripeWebhookController;
use App\Http\Controllers\Widget\WidgetController;
use Illuminate\Support\Facades\Route;

Route::post('/webhooks/stripe', StripeWebhookController::class)->name('webhooks.stripe');
Route::match(['GET', 'POST'], '/webhooks/payriff', PayriffCallbackController::class)->name('webhooks.payriff');

Route::middleware('widget')->prefix('widget')->group(function () {
    Route::match(['OPTIONS', 'POST'], '/bootstrap', [WidgetController::class, 'bootstrap'])
        ->middleware('throttle:widget-bootstrap')->name('widget.bootstrap');
    Route::match(['OPTIONS', 'POST'], '/spin', [WidgetController::class, 'spin'])
        ->middleware('throttle:widget-spin')->name('widget.spin');
    Route::match(['OPTIONS', 'POST'], '/track', [WidgetController::class, 'track'])
        ->middleware('throttle:widget-track')->name('widget.track');
    Route::match(['OPTIONS', 'POST'], '/redeem', [WidgetController::class, 'redeem'])
        ->middleware('throttle:widget-redeem')->name('widget.redeem');
    Route::match(['OPTIONS', 'POST'], '/claim', [WidgetController::class, 'claim'])
        ->middleware('throttle:widget-claim')->name('widget.claim');
});
