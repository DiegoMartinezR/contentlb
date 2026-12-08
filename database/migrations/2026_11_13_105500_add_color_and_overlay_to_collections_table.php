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
            if (!Schema::hasColumn('collections', 'show_overlay')) {
                $table->boolean('show_overlay')->default(true)->after('button_link');
            }
            if (!Schema::hasColumn('collections', 'overlay_color')) {
                $table->string('overlay_color')->default('#000000')->after('show_overlay');
            }
            if (!Schema::hasColumn('collections', 'text_color')) {
                $table->string('text_color')->default('#ffffff')->after('overlay_color');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('collections', function (Blueprint $table) {
            $table->dropColumn(['show_overlay', 'overlay_color', 'text_color']);
        });
    }
};

