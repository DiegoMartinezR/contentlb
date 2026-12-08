<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::statement("ALTER TABLE discount_rules MODIFY COLUMN rule_type VARCHAR(50) NOT NULL DEFAULT 'product_discount'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("ALTER TABLE discount_rules MODIFY COLUMN rule_type ENUM(
            'quantity_discount',
            'tiered_discount',
            'category_discount',
            'cart_discount',
            'buy_x_get_y',
            'bundle_discount'
        ) NOT NULL DEFAULT 'quantity_discount'");
    }
};
