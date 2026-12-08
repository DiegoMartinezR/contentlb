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
        Schema::table('sliders', function (Blueprint $table) {
            if (!Schema::hasColumn('sliders', 'tag_id')) {
                $table->foreignUuid('tag_id')
                    ->nullable()
                    ->after('description')
                    ->constrained('tags')
                    ->nullOnDelete();
            }
            if (!Schema::hasColumn('sliders', 'start_date')) {
                $table->dateTime('start_date')->nullable()->after('tag_id');
            }
            if (!Schema::hasColumn('sliders', 'end_date')) {
                $table->dateTime('end_date')->nullable()->after('start_date');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('sliders', function (Blueprint $table) {
            if (Schema::hasColumn('sliders', 'tag_id')) {
                $table->dropForeign(['tag_id']);
                $table->dropColumn('tag_id');
            }
            if (Schema::hasColumn('sliders', 'start_date')) {
                $table->dropColumn('start_date');
            }
            if (Schema::hasColumn('sliders', 'end_date')) {
                $table->dropColumn('end_date');
            }
        });
    }
};
