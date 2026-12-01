<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('donation', 'tracking_code')) {
            Schema::table('donation', function (Blueprint $table) {
                $table->string('tracking_code', 20)->nullable()->unique();
            });
        }

        if (! Schema::hasColumn('donation', 'tracking_status')) {
            Schema::table('donation', function (Blueprint $table) {
                $table->string('tracking_status', 30)->default('received');
            });
        }

        if (! Schema::hasTable('donation_tracking_updates')) {
            Schema::create('donation_tracking_updates', function (Blueprint $table) {
                $table->id();
                $table->integer('donation_id');
                $table->string('status', 30);
                $table->string('message', 500)->nullable();
                $table->string('photo_path')->nullable();
                $table->timestamps();
            });
        } elseif (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE `donation_tracking_updates` MODIFY `donation_id` INT NOT NULL');
        }

        $indexes = collect(Schema::getIndexes('donation_tracking_updates'));
        if (! $indexes->contains(fn (array $index) => $index['columns'] === ['donation_id', 'created_at'])) {
            Schema::table('donation_tracking_updates', function (Blueprint $table) {
                $table->index(['donation_id', 'created_at']);
            });
        }

        $foreignKeys = collect(Schema::getForeignKeys('donation_tracking_updates'));
        if (! $foreignKeys->contains(fn (array $foreignKey) => $foreignKey['columns'] === ['donation_id'])) {
            Schema::table('donation_tracking_updates', function (Blueprint $table) {
                $table->foreign('donation_id')
                    ->references('donation_id')
                    ->on('donation')
                    ->cascadeOnDelete();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('donation_tracking_updates');
        Schema::table('donation', function (Blueprint $table) {
            $table->dropUnique(['tracking_code']);
            $table->dropColumn(['tracking_code', 'tracking_status']);
        });
    }
};
