<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('category', function (Blueprint $table) {
            $table->unsignedSmallInteger('low_stock_threshold')->default(5);
            $table->timestamp('low_stock_notified_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('category', function (Blueprint $table) {
            $table->dropColumn(['low_stock_threshold', 'low_stock_notified_at']);
        });
    }
};
