<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('domain')->nullable();
            $table->json('allowed_origins')->nullable();
            $table->string('logo_url')->nullable();
            $table->string('brand_primary', 16)->default('#111111');
            $table->string('brand_secondary', 16)->default('#ffffff');
            $table->string('currency', 8)->default('USD');
            $table->string('timezone', 64)->default('UTC');
            $table->string('snippet_key', 64)->unique();
            $table->string('snippet_secret', 64);
            $table->boolean('is_active')->default(true);
            $table->json('settings')->nullable();
            $table->timestamps();

            $table->index('tenant_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stores');
    }
};
