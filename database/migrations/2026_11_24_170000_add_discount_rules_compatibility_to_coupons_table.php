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
        Schema::table('coupons', function (Blueprint $table) {
            if (!Schema::hasColumn('coupons', 'rules_compatibility_type')) {
                $table->string('rules_compatibility_type')->default('all')->after('first_purchase_only');
            }
            if (!Schema::hasColumn('coupons', 'applicable_discount_rules')) {
                $table->json('applicable_discount_rules')->nullable()->after('rules_compatibility_type');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('coupons', function (Blueprint $table) {
            $columnsToDrop = [];
            if (Schema::hasColumn('coupons', 'rules_compatibility_type')) {
                $columnsToDrop[] = 'rules_compatibility_type';
            }
            if (Schema::hasColumn('coupons', 'applicable_discount_rules')) {
                $columnsToDrop[] = 'applicable_discount_rules';
            }
            if (!empty($columnsToDrop)) {
                $table->dropColumn($columnsToDrop);
            }
        });
    }
};
