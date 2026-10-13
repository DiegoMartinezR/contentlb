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
        Schema::table('categories', function (Blueprint $table) {
            $table->uuid('featured_item_id')->nullable()->after('image');
            $table->double('focus_point_x', 8, 2)->nullable()->default(50.0)->after('featured_item_id');
            $table->double('focus_point_y', 8, 2)->nullable()->default(50.0)->after('focus_point_x');

            $table->foreign('featured_item_id')
                ->references('id')
                ->on('items')
                ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropForeign(['featured_item_id']);
            $table->dropColumn(['featured_item_id', 'focus_point_x', 'focus_point_y']);
        });
    }
};
