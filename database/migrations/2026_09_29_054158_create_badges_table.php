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
        if (!Schema::hasTable('badges')) {
            Schema::create('badges', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->integer('order_index')->default(0);
                $table->string('name');
                $table->string('background_color')->default('#ffcdd2');
                $table->string('text_color')->default('#b71c1c');
                $table->boolean('visible')->default(true);
                $table->boolean('status')->default(true);
                $table->timestamps();
            });
        }

        if (Schema::hasTable('items') && !Schema::hasColumn('items', 'badge_id')) {
            Schema::table('items', function (Blueprint $table) {
                $table->uuid('badge_id')->nullable()->after('category_id');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('items') && Schema::hasColumn('items', 'badge_id')) {
            Schema::table('items', function (Blueprint $table) {
                $table->dropColumn('badge_id');
            });
        }
        Schema::dropIfExists('badges');
    }
};
