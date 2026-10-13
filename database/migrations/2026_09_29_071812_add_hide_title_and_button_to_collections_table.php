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
        Schema::table('collections', function (Blueprint $table) {
            if (!Schema::hasColumn('collections', 'hide_title')) {
                $table->boolean('hide_title')->default(false)->after('visible');
            }
            if (!Schema::hasColumn('collections', 'hide_button')) {
                $table->boolean('hide_button')->default(false)->after('hide_title');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('collections', function (Blueprint $table) {
            $table->dropColumn(['hide_title', 'hide_button']);
        });
    }
};
