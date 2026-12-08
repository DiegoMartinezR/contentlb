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
        if (!Schema::hasTable('statistics')) {
            Schema::create('statistics', function (Blueprint $table) {
                $table->uuid('id')->default(DB::raw('(UUID())'))->primary();
                $table->string('name')->nullable();
                $table->string('value')->nullable();
                $table->string('prefix')->nullable();
                $table->string('suffix')->nullable();
                $table->string('symbol')->nullable();
                $table->longText('description')->nullable();
                $table->string('type')->default('counter')->nullable();
                $table->integer('order_index')->default(0);
                $table->boolean('visible')->default(true);
                $table->boolean('status')->default(true)->nullable();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('statistics');
    }
};

