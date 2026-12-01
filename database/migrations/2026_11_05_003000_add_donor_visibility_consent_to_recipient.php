<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('recipient') && ! Schema::hasColumn('recipient', 'donor_visibility_consented')) {
            Schema::table('recipient', function (Blueprint $table) {
                $table->boolean('donor_visibility_consented')->default(false);
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('recipient') && Schema::hasColumn('recipient', 'donor_visibility_consented')) {
            Schema::table('recipient', function (Blueprint $table) {
                $table->dropColumn('donor_visibility_consented');
            });
        }
    }
};
