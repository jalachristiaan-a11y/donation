<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hub_settings', function (Blueprint $table) {
            $table->unsignedTinyInteger('id')->primary();
            $table->string('hub_name', 150)->default('ThreadShare');
            $table->string('contact_email')->nullable();
            $table->string('contact_phone', 30)->nullable();
            $table->text('address')->nullable();
            $table->text('operating_hours')->nullable();
            $table->json('accepted_clothing_types')->nullable();
            $table->boolean('pickup_available')->default(false);
            $table->text('service_area')->nullable();
            $table->boolean('notify_email')->default(true);
            $table->boolean('notify_in_app')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hub_settings');
    }
};
