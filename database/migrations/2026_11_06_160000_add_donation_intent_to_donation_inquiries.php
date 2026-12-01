<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('donation_inquiries', function (Blueprint $table) {
            $table->string('donation_intent', 30)->default('system');
            $table->string('recipient_name', 150)->nullable();
            $table->text('recipient_details')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('donation_inquiries', function (Blueprint $table) {
            $table->dropColumn(['donation_intent', 'recipient_name', 'recipient_details']);
        });
    }
};
