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
        Schema::table('sales', function (Blueprint $table) {
            if (!Schema::hasColumn('sales', 'currency')) {
                $table->string('currency', 5)->default('PEN')->after('amount');
            }
            if (!Schema::hasColumn('sales', 'exchange_rate')) {
                $table->decimal('exchange_rate', 10, 4)->default(1.0000)->after('currency');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('sales', function (Blueprint $table) {
            if (Schema::hasColumn('sales', 'currency')) {
                $table->dropColumn('currency');
            }
            if (Schema::hasColumn('sales', 'exchange_rate')) {
                $table->dropColumn('exchange_rate');
            }
        });
    }
};
