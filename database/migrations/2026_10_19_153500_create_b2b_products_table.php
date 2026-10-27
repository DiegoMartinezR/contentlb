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
        Schema::create('b2b_products', function (Blueprint $table) {
            $table->uuid('id')->default(DB::raw('(UUID())'))->primary();

            // Título y descripción principal de la sección/bloque
            $table->string('title')->nullable();
            $table->text('description')->nullable();
            $table->boolean('has_header')->default(false);

            // Imagen y posición (izquierda o derecha)
            $table->string('image')->nullable();
            $table->string('image_position')->default('left'); // 'left' | 'right'

            // Datos del producto B2B (nombre obligatorio)
            $table->string('name');
            $table->text('product_description')->nullable();

            // Botón y redirección
            $table->string('button_text')->nullable();
            $table->string('button_url')->nullable();
            $table->boolean('is_whatsapp')->default(false);
            $table->string('whatsapp_phone')->nullable();
            $table->text('whatsapp_message')->nullable();

            // Orden y visibilidad
            $table->integer('order_index')->default(0);
            $table->boolean('visible')->default(true);
            $table->boolean('status')->default(true);

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('b2b_products');
    }
};
