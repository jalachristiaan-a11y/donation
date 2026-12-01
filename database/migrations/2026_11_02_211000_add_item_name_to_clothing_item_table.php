<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clothing_item', function (Blueprint $table) {
            $table->string('item_name', 100)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('clothing_item', function (Blueprint $table) {
            $table->dropColumn('item_name');
        });
    }
};
