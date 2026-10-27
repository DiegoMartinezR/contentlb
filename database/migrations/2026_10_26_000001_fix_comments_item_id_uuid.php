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
        if (Schema::hasTable('comments')) {
            // Modificar la columna item_id para que sea compatible con los UUIDs de items
            try {
                DB::statement('ALTER TABLE `comments` MODIFY `item_id` VARCHAR(50) NOT NULL');
            } catch (\Throwable $e) {
                // Fallback con Schema si DB::statement falla
                Schema::table('comments', function (Blueprint $table) {
                    $table->string('item_id', 50)->change();
                });
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('comments')) {
            try {
                DB::statement('ALTER TABLE `comments` MODIFY `item_id` BIGINT UNSIGNED NOT NULL');
            } catch (\Throwable $e) {
            }
        }
    }
};
