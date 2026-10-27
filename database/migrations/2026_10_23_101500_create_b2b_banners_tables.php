<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Tabla principal de Banners B2B
        Schema::create('b2b_banners', function (Blueprint $table) {
            $table->uuid('id')->default(DB::raw('(UUID())'))->primary();

            $table->string('title')->nullable();
            $table->text('description')->nullable();
            $table->string('image')->nullable();
            $table->string('banner_url')->nullable();

            $table->integer('order_index')->default(0);
            $table->boolean('visible')->default(true);
            $table->boolean('status')->default(true);

            $table->timestamps();
        });

        // 2. Tabla pivote que anexa productos del modelo Item
        Schema::create('b2b_banner_items', function (Blueprint $table) {
            $table->uuid('id')->default(DB::raw('(UUID())'))->primary();
            $table->foreignUuid('b2b_banner_id')->constrained('b2b_banners')->onDelete('cascade');
            $table->foreignUuid('item_id')->constrained('items')->onDelete('cascade');
            $table->integer('order_index')->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('b2b_banner_items');
        Schema::dropIfExists('b2b_banners');
    }
};
