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
        if (!Schema::hasTable('item_sub_category')) {
            Schema::create('item_sub_category', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('item_id')->constrained('items')->onDelete('cascade');
                $table->foreignUuid('subcategory_id')->constrained('sub_categories')->onDelete('cascade');
                $table->timestamps();

                $table->unique(['item_id', 'subcategory_id']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('item_sub_category');
    }
};

