<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (!Schema::hasTable('item_badges')) {
            Schema::create('item_badges', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('item_id')->constrained('items')->onDelete('cascade');
                $table->foreignUuid('badge_id')->constrained('badges')->onDelete('cascade');
                $table->integer('order_index')->default(0);
                $table->timestamps();

                $table->unique(['item_id', 'badge_id']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('item_badges');
    }
};
