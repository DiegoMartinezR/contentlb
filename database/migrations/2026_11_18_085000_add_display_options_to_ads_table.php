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
        Schema::table('ads', function (Blueprint $table) {
            if (!Schema::hasColumn('ads', 'is_subscription')) {
                $table->boolean('is_subscription')->default(false)->after('invasivo');
            }
            if (!Schema::hasColumn('ads', 'only_image')) {
                $table->boolean('only_image')->default(false)->after('is_subscription');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('ads', function (Blueprint $table) {
            if (Schema::hasColumn('ads', 'only_image')) {
                $table->dropColumn('only_image');
            }
            if (Schema::hasColumn('ads', 'is_subscription')) {
                $table->dropColumn('is_subscription');
            }
        });
    }
};
