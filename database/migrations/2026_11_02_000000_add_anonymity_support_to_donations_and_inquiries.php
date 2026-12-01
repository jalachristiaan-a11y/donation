<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->setDonorIdNullable(true);

        Schema::table('donation', function (Blueprint $table) {
            $table->boolean('is_anonymous')->default(false);
        });

        Schema::table('donation_inquiries', function (Blueprint $table) {
            $table->boolean('is_anonymous')->default(false);
        });
    }

    public function down(): void
    {
        if (DB::table('donation')->whereNull('donor_id')->exists()) {
            throw new \RuntimeException('Cannot remove anonymous donation support while anonymous donations exist.');
        }

        Schema::table('donation_inquiries', function (Blueprint $table) {
            $table->dropColumn('is_anonymous');
        });

        Schema::table('donation', function (Blueprint $table) {
            $table->dropColumn('is_anonymous');
        });

        $this->setDonorIdNullable(false);
    }

    private function setDonorIdNullable(bool $nullable): void
    {
        $foreignKeyName = null;
        $hasForeignKey = false;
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

            $foreignKey = DB::selectOne(
                'SELECT CONSTRAINT_NAME AS constraint_name
                FROM information_schema.KEY_COLUMN_USAGE
                WHERE TABLE_SCHEMA = DATABASE()
                    AND TABLE_NAME = ?
                    AND COLUMN_NAME = ?
                    AND REFERENCED_TABLE_NAME = ?
                LIMIT 1',
                ['donation', 'donor_id', 'donor'],
            );
            $foreignKeyName = $foreignKey?->constraint_name;
            $hasForeignKey = (bool) $foreignKeyName;

            if (! $foreignKeyName) {
                $supportingIndex = DB::selectOne(
                    'SELECT INDEX_NAME AS index_name
                    FROM information_schema.STATISTICS
                    WHERE TABLE_SCHEMA = DATABASE()
                        AND TABLE_NAME = ?
                        AND COLUMN_NAME = ?
                        AND INDEX_NAME = ?',
                    ['donation', 'donor_id', 'fk_donation_donor'],
                );
                $foreignKeyName = $supportingIndex?->index_name;
            }
        }

        if ($hasForeignKey) {
            Schema::table('donation', function (Blueprint $table) use ($foreignKeyName) {
                $table->dropForeign($foreignKeyName);
            });
        }

        Schema::table('donation', function (Blueprint $table) use ($nullable, $unsigned) {
            $column = $unsigned
                ? $table->unsignedInteger('donor_id')
                : $table->integer('donor_id');
            $nullable ? $column->nullable()->change() : $column->nullable(false)->change();
        });

        if ($foreignKeyName) {
            Schema::table('donation', function (Blueprint $table) use ($foreignKeyName) {
                $table->foreign('donor_id', $foreignKeyName)
                    ->references('donor_id')
                    ->on('donor');
            });
        }
    }
};
