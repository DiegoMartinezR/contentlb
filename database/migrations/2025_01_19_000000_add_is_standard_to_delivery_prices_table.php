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
        if (Schema::hasColumn('delivery_prices', 'is_standard')) {
            return;
        }

        Schema::table('delivery_prices', function (Blueprint $table) {
            $column = $table->boolean('is_standard')->default(true);

            // is_free lo agrega una migracion posterior (2025_05_07). En una base
            // desde cero todavia no existe y el "after" cortaba el migrate.
            if (Schema::hasColumn('delivery_prices', 'is_free')) {
                $column->after('is_free');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('delivery_prices', function (Blueprint $table) {
            $table->dropColumn('is_standard');
        });
    }
};
