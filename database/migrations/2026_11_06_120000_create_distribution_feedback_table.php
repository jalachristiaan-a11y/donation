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
            $distributionColumn = DB::selectOne(
                'SELECT COLUMN_TYPE AS column_type
                FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE()
                    AND TABLE_NAME = ?
                    AND COLUMN_NAME = ?',
                ['distribution', 'distribution_id'],
            );
            $unsigned = str_contains(strtolower($distributionColumn?->column_type ?? ''), 'unsigned');
        }

        Schema::create('distribution_feedback', function (Blueprint $table) use ($unsigned) {
            $table->id();
            $distributionId = $unsigned
                ? $table->unsignedInteger('distribution_id')
                : $table->integer('distribution_id');
            $distributionId->index();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->text('comments');
            $table->timestamps();

            $table->foreign('distribution_id')
                ->references('distribution_id')
                ->on('distribution')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('distribution_feedback');
    }
};
