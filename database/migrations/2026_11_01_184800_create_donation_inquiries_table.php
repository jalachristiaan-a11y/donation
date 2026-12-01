<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('donation_inquiries', function (Blueprint $table) {
            $table->id();
            $table->string('donor_name', 100);
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();
            $table->text('items_description');
            $table->unsignedSmallInteger('estimated_quantity')->nullable();
            $table->string('delivery_preference', 20);
            $table->string('status', 20)->default('Pending');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('donation_inquiries');
    }
};
