<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $unsigned = true;
        if (DB::connection()->getDriverName() === 'mysql') {
            $donorColumn = DB::selectOne(
                'SELECT COLUMN_TYPE AS column_type
                FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                    AND TABLE_NAME = ?
                    AND COLUMN_NAME = ?',
                ['donor', 'donor_id'],
            );
            $unsigned = str_contains(strtolower($donorColumn?->column_type ?? ''), 'unsigned');
        }

        Schema::table('users', function (Blueprint $table) use ($unsigned) {
            $table->string('role', 20)->default('admin');
            $column = $unsigned
                ? $table->unsignedInteger('donor_id')
                : $table->integer('donor_id');
            $column->nullable()->unique()->after('email');
            $table->foreign('donor_id')
                ->references('donor_id')
                ->on('donor')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['donor_id']);
            $table->dropUnique(['donor_id']);
            $table->dropColumn(['donor_id', 'role']);
        });
    }
};
