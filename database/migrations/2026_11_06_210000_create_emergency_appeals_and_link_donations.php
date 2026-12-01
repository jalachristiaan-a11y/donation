<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('emergency_appeals', function (Blueprint $table) {
            $table->id();
            $table->string('title', 150);
            $table->string('public_location', 150);
            $table->text('summary');
            $table->text('clothing_needs');
            $table->unsignedInteger('target_items')->nullable();
            $table->string('image_url', 2048)->nullable();
            $table->string('status', 20)->default('open');
            $table->timestamps();
        });

        Schema::table('donation_inquiries', function (Blueprint $table) {
            $table->foreignId('emergency_appeal_id')
                ->nullable()
                ->constrained('emergency_appeals')
                ->nullOnDelete();
        });

        Schema::table('donation', function (Blueprint $table) {
            $table->foreignId('emergency_appeal_id')
                ->nullable()
                ->constrained('emergency_appeals')
                ->nullOnDelete();
            $table->unsignedBigInteger('donation_inquiry_id')->nullable()->unique();
            $table->foreign('donation_inquiry_id')
                ->references('id')
                ->on('donation_inquiries')
                ->nullOnDelete();
        });

        Schema::table('distribution', function (Blueprint $table) {
            $table->foreignId('emergency_appeal_id')
                ->nullable()
                ->constrained('emergency_appeals')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('donation', function (Blueprint $table) {
            $table->dropForeign(['donation_inquiry_id']);
            $table->dropForeign(['emergency_appeal_id']);
            $table->dropUnique(['donation_inquiry_id']);
            $table->dropColumn(['donation_inquiry_id', 'emergency_appeal_id']);
        });

        Schema::table('distribution', function (Blueprint $table) {
            $table->dropForeign(['emergency_appeal_id']);
            $table->dropColumn('emergency_appeal_id');
        });

        Schema::table('donation_inquiries', function (Blueprint $table) {
            $table->dropForeign(['emergency_appeal_id']);
            $table->dropColumn('emergency_appeal_id');
        });

        Schema::dropIfExists('emergency_appeals');
    }
};
