<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('donation_tracking_updates', 'photo_permission_confirmed')) {
            Schema::table('donation_tracking_updates', function (Blueprint $table) {
                $table->boolean('photo_permission_confirmed')->default(false);
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('donation_tracking_updates', 'photo_permission_confirmed')) {
            Schema::table('donation_tracking_updates', function (Blueprint $table) {
                $table->dropColumn('photo_permission_confirmed');
            });
        }
    }
};
