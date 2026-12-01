<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('categories')) {
            Schema::create('categories', function (Blueprint $table) {
                $table->increments('id');
                $table->string('name', 100);
                $table->timestamps();
            });
        }

        if (! Schema::hasTable('clothing_items')) {
            Schema::create('clothing_items', function (Blueprint $table) {
                $table->increments('id');
                $table->string('name', 150);
                $table->unsignedInteger('category_id')->nullable();
                $table->string('size', 20)->nullable();
                $table->string('condition', 30)->nullable();
                $table->string('target', 50)->nullable();
                $table->unsignedInteger('donor_id')->nullable();
                $table->string('status', 30)->default('available');
                $table->text('notes')->nullable();
                $table->timestamps();

                $table->foreign('category_id')->references('id')->on('categories')->onDelete('set null');
                $table->foreign('donor_id')->references('donor_id')->on('donor')->onDelete('set null');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('clothing_items');
        Schema::dropIfExists('categories');
    }
};
