<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('recipient') && ! Schema::hasColumn('recipient', 'recipient_type')) {
            Schema::table('recipient', function (Blueprint $table) {
                $table->string('recipient_type', 30)->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('recipient') && Schema::hasColumn('recipient', 'recipient_type')) {
            Schema::table('recipient', function (Blueprint $table) {
                $table->dropColumn('recipient_type');
            });
        }
    }
};
