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
        if (!Schema::hasTable('comments')) {
            Schema::create('comments', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('item_id');
                $table->unsignedBigInteger('user_id')->nullable();
                $table->string('name')->nullable();
                $table->string('email');
                $table->unsignedTinyInteger('rating')->default(5);
                $table->string('title')->nullable();
                $table->text('comment');
                $table->boolean('recommends')->default(true);
                $table->boolean('status')->default(false)->comment('false: denegado/pendiente, true: aprobado/publicado');
                $table->boolean('archived')->default(false)->comment('false: activo, true: archivado');
                $table->unsignedInteger('helpful_count')->default(0);
                $table->timestamps();
                $table->softDeletes();

                $table->foreign('item_id')->references('id')->on('items')->onDelete('cascade');
                $table->foreign('user_id')->references('id')->on('users')->onDelete('set null');

                $table->index(['item_id', 'status', 'archived']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('comments');
    }
};
