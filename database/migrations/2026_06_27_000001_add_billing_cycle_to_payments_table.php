<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // Store billing cycle so cron can create the subscription without metadata lookups
            $table->string('billing_cycle')->nullable()->after('plan_id');

            // Prevent duplicate processing of the same provider order
            $table->unique(['provider_payment_id', 'payment_provider'], 'payments_provider_unique');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropUnique('payments_provider_unique');
            $table->dropColumn('billing_cycle');
        });
    }
};
