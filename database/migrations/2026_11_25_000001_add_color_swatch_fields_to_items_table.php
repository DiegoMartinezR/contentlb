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
        Schema::table('items', function (Blueprint $table) {
            if (!Schema::hasColumn('items', 'color_type')) {
                $table->string('color_type', 20)->default('single')->nullable()->after('color');
            }
            if (!Schema::hasColumn('items', 'color_hex')) {
                $table->string('color_hex', 30)->nullable()->after('color_type');
            }
            if (!Schema::hasColumn('items', 'color_hex_secondary')) {
                $table->string('color_hex_secondary', 30)->nullable()->after('color_hex');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('items', function (Blueprint $table) {
            if (Schema::hasColumn('items', 'color_hex_secondary')) {
                $table->dropColumn('color_hex_secondary');
            }
            if (Schema::hasColumn('items', 'color_hex')) {
                $table->dropColumn('color_hex');
            }
            if (Schema::hasColumn('items', 'color_type')) {
                $table->dropColumn('color_type');
            }
        });
    }
};
