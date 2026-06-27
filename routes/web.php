<?php

use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\ImpersonationController;
use App\Http\Controllers\Admin\PaymentGatewayController as AdminPaymentGatewayController;
use App\Http\Controllers\Admin\PaymentController as AdminPaymentController;
use App\Http\Controllers\Admin\PlanController as AdminPlanController;
use App\Http\Controllers\Admin\TenantController as AdminTenantController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\CampaignController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GameController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\MarketingController;
use App\Http\Controllers\OnboardingController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RewardCodeController;
use App\Http\Controllers\RewardController;
use App\Http\Controllers\RewardGrantController;
use App\Http\Controllers\StoreController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\WebhookController;
use Illuminate\Support\Facades\Route;

Route::get('/', [MarketingController::class, 'home'])->name('home');
Route::get('/pricing', [MarketingController::class, 'pricing'])->name('pricing');
Route::post('/locale', [MarketingController::class, 'setLocale'])->name('locale.set');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('/onboarding', [OnboardingController::class, 'show'])->name('onboarding.show');
    Route::post('/onboarding', [OnboardingController::class, 'apply'])->name('onboarding.apply');
    Route::post('/onboarding/skip', [OnboardingController::class, 'skip'])->name('onboarding.skip');

    Route::resource('campaigns', CampaignController::class)->except(['show']);
    Route::resource('games', GameController::class)->except(['show']);
    Route::get('/rewards/grants', [RewardGrantController::class, 'index'])->name('rewards.grants.index');
    Route::post('/rewards/grants/{grant}/use', [RewardGrantController::class, 'markUsed'])->name('rewards.grants.use');
    Route::post('/rewards/grants/{grant}/revoke', [RewardGrantController::class, 'revoke'])->name('rewards.grants.revoke');
    Route::resource('rewards', RewardController::class)->except(['show']);
    Route::post('/rewards/{reward}/codes', [RewardCodeController::class, 'store'])->name('rewards.codes.store');
    Route::delete('/rewards/{reward}/codes/{code}', [RewardCodeController::class, 'destroy'])->name('rewards.codes.destroy');
    Route::get('/analytics', [AnalyticsController::class, 'index'])->name('analytics.index');
    Route::get('/settings', [StoreController::class, 'edit'])->name('settings.index');
    Route::patch('/settings/store/{store}', [StoreController::class, 'update'])->name('settings.store.update');
    Route::post('/settings/store/{store}/rotate-snippet', [StoreController::class, 'rotateSnippet'])->name('settings.store.rotate-snippet');

    Route::get('/settings/team', [TeamController::class, 'index'])->name('settings.team.index');
    Route::post('/settings/team/invitations', [TeamController::class, 'invite'])->name('settings.team.invite');
    Route::post('/settings/team/invitations/{invitation}/resend', [TeamController::class, 'resendInvite'])->name('settings.team.resend-invite');
    Route::delete('/settings/team/invitations/{invitation}', [TeamController::class, 'cancelInvite'])->name('settings.team.cancel-invite');
    Route::patch('/settings/team/members/{user}/role', [TeamController::class, 'updateRole'])->name('settings.team.update-role');
    Route::delete('/settings/team/members/{user}', [TeamController::class, 'removeMember'])->name('settings.team.remove-member');

    Route::get('/settings/webhooks', [WebhookController::class, 'index'])->name('settings.webhooks.index');
    Route::post('/settings/webhooks', [WebhookController::class, 'store'])->name('settings.webhooks.store');
    Route::patch('/settings/webhooks/{webhook}', [WebhookController::class, 'update'])->name('settings.webhooks.update');
    Route::delete('/settings/webhooks/{webhook}', [WebhookController::class, 'destroy'])->name('settings.webhooks.destroy');
    Route::post('/settings/webhooks/{webhook}/rotate-secret', [WebhookController::class, 'rotateSecret'])->name('settings.webhooks.rotate-secret');
    Route::post('/settings/webhooks/{webhook}/test', [WebhookController::class, 'sendTest'])->name('settings.webhooks.test');

    Route::get('/settings/billing', [BillingController::class, 'index'])->name('settings.billing.index');
    Route::post('/settings/billing/subscribe', [BillingController::class, 'subscribe'])->name('settings.billing.subscribe');
    Route::post('/settings/billing/cancel', [BillingController::class, 'cancel'])->name('settings.billing.cancel');
    Route::post('/settings/billing/resume', [BillingController::class, 'resume'])->name('settings.billing.resume');
});

Route::middleware(['auth', 'verified', 'super-admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');

    Route::get('/tenants', [AdminTenantController::class, 'index'])->name('tenants.index');
    Route::get('/tenants/{tenant}', [AdminTenantController::class, 'show'])->name('tenants.show');
    Route::post('/tenants/{tenant}/suspend', [AdminTenantController::class, 'suspend'])->name('tenants.suspend');
    Route::post('/tenants/{tenant}/activate', [AdminTenantController::class, 'activate'])->name('tenants.activate');

    Route::post('/impersonate/{user}', [ImpersonationController::class, 'start'])->name('impersonate.start');

    Route::get('/plans', [AdminPlanController::class, 'index'])->name('plans.index');
    Route::get('/plans/create', [AdminPlanController::class, 'create'])->name('plans.create');
    Route::post('/plans', [AdminPlanController::class, 'store'])->name('plans.store');
    Route::get('/plans/{plan}/edit', [AdminPlanController::class, 'edit'])->name('plans.edit');
    Route::patch('/plans/{plan}', [AdminPlanController::class, 'update'])->name('plans.update');
    Route::delete('/plans/{plan}', [AdminPlanController::class, 'destroy'])->name('plans.destroy');

    Route::post('/payments/{payment}/refund', [AdminPaymentController::class, 'refund'])->name('payments.refund');

    Route::get('/payment-gateways', [AdminPaymentGatewayController::class, 'index'])->name('payment-gateways.index');
    Route::get('/payment-gateways/{slug}/edit', [AdminPaymentGatewayController::class, 'edit'])->name('payment-gateways.edit');
    Route::patch('/payment-gateways/{slug}', [AdminPaymentGatewayController::class, 'update'])->name('payment-gateways.update');
    Route::post('/payment-gateways/{slug}/toggle', [AdminPaymentGatewayController::class, 'toggle'])->name('payment-gateways.toggle');
});

Route::post('/stop-impersonating', [ImpersonationController::class, 'stop'])
    ->middleware('auth')
    ->name('impersonate.stop');

Route::get('/invitations/{token}', [InvitationController::class, 'show'])->name('invitations.show');
Route::post('/invitations/{token}', [InvitationController::class, 'accept'])->name('invitations.accept');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::patch('/profile/locale', [ProfileController::class, 'updateLocale'])->name('profile.locale');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
