<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->cascadeOnDelete();
            $table->string('rule_type');
            $table->string('operator')->default('equals');
            $table->json('value');
            $table->timestamps();

            $table->index(['campaign_id', 'rule_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_rules');
    }
};
