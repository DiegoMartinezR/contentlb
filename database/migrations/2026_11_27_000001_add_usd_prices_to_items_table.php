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
            if (!Schema::hasColumn('items', 'price_usd')) {
                $table->decimal('price_usd', 12, 2)->nullable()->after('price');
            }
            if (!Schema::hasColumn('items', 'final_price_usd')) {
                $table->decimal('final_price_usd', 12, 2)->nullable()->after('final_price');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('items', function (Blueprint $table) {
            if (Schema::hasColumn('items', 'price_usd')) {
                $table->dropColumn('price_usd');
            }
            if (Schema::hasColumn('items', 'final_price_usd')) {
                $table->dropColumn('final_price_usd');
            }
        });
    }
};
