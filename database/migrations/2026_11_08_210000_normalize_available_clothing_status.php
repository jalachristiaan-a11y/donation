<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('clothing_item', 'status')) {
            return;
        }

        DB::table('clothing_item')
            ->whereIn('status', ['In Stock', 'in stock', 'available'])
            ->update(['status' => 'Available']);
    }

    public function down(): void
    {
        if (! Schema::hasColumn('clothing_item', 'status')) {
            return;
        }

        DB::table('clothing_item')
            ->where('status', 'Available')
            ->update(['status' => 'In Stock']);
    }
};
