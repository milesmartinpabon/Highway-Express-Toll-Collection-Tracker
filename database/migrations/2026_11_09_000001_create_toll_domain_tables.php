<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicle_owners', function (Blueprint $table) {
            $table->id();
            $table->string('full_name');
            $table->string('email')->nullable()->index();
            $table->string('phone', 32)->nullable();
            $table->timestamps();
        });

        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_owner_id')->constrained('vehicle_owners')->restrictOnDelete();
            $table->string('rfid_tag_number', 80)->unique();
            $table->string('vehicle_plate', 32)->unique();
            $table->string('vehicle_class', 50);
            $table->decimal('rfid_balance', 12, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('toll_plazas', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('location')->nullable();
            $table->timestamps();
        });

        Schema::create('toll_lanes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('toll_plaza_id')->constrained()->restrictOnDelete();
            $table->string('lane_number', 30);
            $table->timestamps();
            $table->unique(['toll_plaza_id', 'lane_number']);
        });

        Schema::create('toll_transactions', function (Blueprint $table) {
            $table->id();
            $table->string('external_transaction_id', 100)->nullable()->unique();
            $table->foreignId('vehicle_id')->constrained()->restrictOnDelete();
            $table->foreignId('toll_lane_id')->constrained()->restrictOnDelete();
            $table->timestamp('pass_timestamp')->index();
            $table->decimal('toll_rate_amount', 12, 2);
            $table->decimal('rfid_balance_before', 12, 2);
            $table->decimal('rfid_balance_after', 12, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('toll_transactions');
        Schema::dropIfExists('toll_lanes');
        Schema::dropIfExists('toll_plazas');
        Schema::dropIfExists('vehicles');
        Schema::dropIfExists('vehicle_owners');
    }
};
