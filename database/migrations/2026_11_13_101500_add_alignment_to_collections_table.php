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
            if (!Schema::hasColumn('collections', 'content_align')) {
                $table->string('content_align')->default('left')->nullable()->after('hide_button');
            }
            if (!Schema::hasColumn('collections', 'vertical_align')) {
                $table->string('vertical_align')->default('bottom')->nullable()->after('content_align');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('collections', function (Blueprint $table) {
            $table->dropColumn(['content_align', 'vertical_align']);
        });
    }
};

