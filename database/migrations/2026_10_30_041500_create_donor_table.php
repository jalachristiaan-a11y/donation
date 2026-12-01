<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('donor')) {
            Schema::create('donor', function (Blueprint $table) {
                $table->increments('donor_id');
                $table->string('first_name', 50);
                $table->string('last_name', 50);
                $table->string('phone', 20)->nullable();
                $table->string('email', 100)->nullable()->unique();
                $table->string('address', 255)->nullable();
            });
        }
    }

    public function down(): void
    {
        // The donor table may predate Laravel migrations and contain existing records.
    }
};
