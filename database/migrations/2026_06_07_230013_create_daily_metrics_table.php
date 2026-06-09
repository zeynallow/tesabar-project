<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_metrics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->foreignId('store_id')->constrained()->cascadeOnDelete();
            $table->foreignId('campaign_id')->nullable()->constrained()->nullOnDelete();
            $table->date('date');
            $table->string('metric', 48);
            $table->unsignedInteger('count')->default(0);
            $table->decimal('value', 14, 2)->default(0);
            $table->timestamps();

            $table->unique(['tenant_id', 'store_id', 'campaign_id', 'metric', 'date'], 'daily_metrics_scope_unique');
            $table->index(['tenant_id', 'store_id', 'date']);
            $table->index(['campaign_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_metrics');
    }
};
