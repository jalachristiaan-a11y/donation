<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('donation_inquiries', 'first_name')) {
            Schema::table('donation_inquiries', function (Blueprint $table) {
                $table->string('first_name', 50)->nullable();
            });
        }

        if (! Schema::hasColumn('donation_inquiries', 'last_name')) {
            Schema::table('donation_inquiries', function (Blueprint $table) {
                $table->string('last_name', 50)->nullable();
            });
        }

        DB::table('donation_inquiries')
            ->whereNull('first_name')
            ->where('is_anonymous', false)
            ->orderBy('id')
            ->chunkById(100, function ($inquiries) {
                foreach ($inquiries as $inquiry) {
                    $nameParts = preg_split('/\s+/', trim($inquiry->donor_name), 2) ?: [];

                    DB::table('donation_inquiries')
                        ->where('id', $inquiry->id)
                        ->update([
                            'first_name' => $nameParts[0] ?? null,
                            'last_name' => $nameParts[1] ?? null,
                        ]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('donation_inquiries', function (Blueprint $table) {
            $table->dropColumn(['first_name', 'last_name']);
        });
    }
};
