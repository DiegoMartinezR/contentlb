<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $fkName = 'user_milestones_rank_bonus_id_foreign';

        // MySQL 8 no soporta "DROP FOREIGN KEY IF EXISTS" (esa sintaxis es de
        // MariaDB): tiraba excepcion, el catch la tapaba y despues el ALTER de
        // mas abajo moria con "Duplicate foreign key constraint name".
        if ($this->hasForeignKey('user_milestones', $fkName)) {
            DB::statement("ALTER TABLE `user_milestones` DROP FOREIGN KEY `{$fkName}`");
        }

        if ($this->hasIndex('user_milestones', $fkName)) {
            DB::statement("ALTER TABLE `user_milestones` DROP INDEX `{$fkName}`");
        }

        Schema::table('user_milestones', function (Blueprint $table) {
            // Mismo tipo que rank_bonuses.id (uuid en char 36) y nullable.
            $table->char('rank_bonus_id', 36)->nullable()->change();
        });

        Schema::table('user_milestones', function (Blueprint $table) use ($fkName) {
            $table->foreign('rank_bonus_id', $fkName)
                ->references('id')->on('rank_bonuses')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('user_milestones', function (Blueprint $table) {
            $table->dropForeign(['rank_bonus_id']);
            $table->char('rank_bonus_id', 36)->nullable(false)->change();
            $table->foreign('rank_bonus_id')->references('id')->on('rank_bonuses')->onDelete('cascade');
        });
    }

    private function hasForeignKey(string $table, string $name): bool
    {
        return DB::selectOne(
            'SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
              WHERE CONSTRAINT_SCHEMA = DATABASE()
                AND TABLE_NAME = ?
                AND CONSTRAINT_NAME = ?
                AND CONSTRAINT_TYPE = "FOREIGN KEY"',
            [$table, $name]
        ) !== null;
    }

    private function hasIndex(string $table, string $name): bool
    {
        return DB::selectOne(
            'SELECT 1 FROM information_schema.STATISTICS
              WHERE TABLE_SCHEMA = DATABASE()
                AND TABLE_NAME = ?
                AND INDEX_NAME = ?',
            [$table, $name]
        ) !== null;
    }
};
