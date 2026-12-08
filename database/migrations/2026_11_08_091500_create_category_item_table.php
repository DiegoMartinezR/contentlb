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
        if (!Schema::hasTable('category_item')) {
            Schema::create('category_item', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('item_id')->constrained('items')->onDelete('cascade');
                $table->foreignUuid('category_id')->constrained('categories')->onDelete('cascade');
                $table->timestamps();

                $table->unique(['item_id', 'category_id']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('category_item');
    }
};

