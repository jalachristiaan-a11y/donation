<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('category')) {
            Schema::create('category', function (Blueprint $table) {
                $table->increments('category_id');
                $table->string('category_name', 50)->unique();
            });
        }

        if (! Schema::hasTable('donation')) {
            Schema::create('donation', function (Blueprint $table) {
                $table->increments('donation_id');
                $table->unsignedInteger('donor_id');
                $table->date('donation_date');
                $table->string('status', 30)->default('Received');
                $table->foreign('donor_id')->references('donor_id')->on('donor');
            });
        }

        if (! Schema::hasTable('recipient')) {
            Schema::create('recipient', function (Blueprint $table) {
                $table->increments('recipient_id');
                $table->string('organization_name', 100);
                $table->string('contact_person', 100)->nullable();
                $table->string('phone', 20)->nullable();
                $table->string('address', 255)->nullable();
            });
        }

        if (! Schema::hasTable('clothing_item')) {
            Schema::create('clothing_item', function (Blueprint $table) {
                $table->increments('item_id');
                $table->unsignedInteger('donation_id');
                $table->unsignedInteger('category_id');
                $table->string('size', 10)->nullable();
                $table->string('gender_target', 20)->nullable();
                $table->string('item_condition', 30)->nullable();
                $table->string('status', 30)->default('In Stock');
                $table->foreign('donation_id')->references('donation_id')->on('donation');
                $table->foreign('category_id')->references('category_id')->on('category');
            });
        }

        if (! Schema::hasTable('distribution')) {
            Schema::create('distribution', function (Blueprint $table) {
                $table->increments('distribution_id');
                $table->unsignedInteger('recipient_id');
                $table->unsignedInteger('item_id')->unique();
                $table->date('distribution_date');
                $table->text('notes')->nullable();
                $table->foreign('recipient_id')->references('recipient_id')->on('recipient');
                $table->foreign('item_id')->references('item_id')->on('clothing_item');
            });
        }
    }

    public function down(): void
    {
        // These tables may already contain data created before Laravel migrations managed them.
    }
};
