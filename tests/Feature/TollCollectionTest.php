<?php

namespace Tests\Feature;

use App\Models\TollLane;
use App\Models\TollPlaza;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleOwner;
use App\Services\HighwayExpressService;
use Database\Seeders\TollInfrastructureSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TollCollectionTest extends TestCase
{
    use RefreshDatabase;

    public function test_vehicle_is_sanitized_and_identifiers_are_uppercase(): void
    {
        $this->actingAs(User::factory()->create());

        $this->post('/vehicles', [
            'owner_name' => ' <b>Jordan Lee</b> ',
            'owner_email' => 'jordan@example.com',
            'owner_phone' => ' 0917-000-1234 ',
            'vehicle_plate' => ' abC-123 ',
            'rfid_tag_number' => ' tag-x9 ',
            'vehicle_class' => ' Car ',
            'rfid_balance' => '250.50',
        ])->assertRedirect('/vehicles');

        $this->assertDatabaseHas('vehicle_owners', ['full_name' => 'Jordan Lee', 'phone' => '09170001234']);
        $this->assertDatabaseHas('vehicles', [
            'vehicle_plate' => 'ABC-123',
            'rfid_tag_number' => 'TAG-X9',
            'vehicle_class' => 'Car',
            'rfid_balance' => '250.50',
        ]);
    }

    public function test_vehicle_identifiers_are_normalized_before_uniqueness_validation(): void
    {
        $this->actingAs(User::factory()->create());
        $this->makeVehicle('10.00');

        $this->post('/vehicles', [
            'owner_name' => 'Another Driver',
            'vehicle_plate' => ' abc-123 ',
            'rfid_tag_number' => ' tag-123 ',
            'vehicle_class' => 'Car',
            'rfid_balance' => '10.00',
        ])->assertSessionHasErrors(['vehicle_plate', 'rfid_tag_number']);

        $this->assertDatabaseCount('vehicles', 1);
    }

    public function test_vehicle_balance_cannot_exceed_database_precision(): void
    {
        $this->actingAs(User::factory()->create());

        $this->post('/vehicles', [
            'owner_name' => 'Jordan Lee',
            'vehicle_plate' => 'ABC-123',
            'rfid_tag_number' => 'TAG-X9',
            'vehicle_class' => 'Car',
            'rfid_balance' => '10000000000.00',
        ])->assertSessionHasErrors('rfid_balance');

        $this->assertDatabaseCount('vehicles', 0);
    }

    public function test_recording_a_toll_debits_balance_and_saves_a_snapshot(): void
    {
        $this->actingAs(User::factory()->create());
        $vehicle = $this->makeVehicle('100.00');
        $lane = $this->makeLane();

        $this->post('/toll-transactions', [
            'vehicle_id' => $vehicle->id,
            'toll_lane_id' => $lane->id,
            'pass_timestamp' => '2026-11-09 08:30:00',
            'toll_rate_amount' => '12.35',
        ])->assertRedirect('/toll-transactions');

        $this->assertSame('87.65', $vehicle->fresh()->rfid_balance);
        $this->assertDatabaseHas('toll_transactions', [
            'vehicle_id' => $vehicle->id,
            'toll_rate_amount' => '12.35',
            'rfid_balance_before' => '100.00',
            'rfid_balance_after' => '87.65',
        ]);
    }

    public function test_seeding_makes_toll_lanes_available_and_is_idempotent(): void
    {
        $this->seed(TollInfrastructureSeeder::class);
        $this->seed(TollInfrastructureSeeder::class);

        $options = app(HighwayExpressService::class)->transactionFormOptions();

        $this->assertCount(8, $options['lanes']);
        $this->assertDatabaseCount('toll_plazas', 3);
        $this->assertSame('North Harbor', $options['lanes']->first()->plaza->name);
    }

    public function test_toll_amount_cannot_exceed_database_precision(): void
    {
        $this->actingAs(User::factory()->create());
        $vehicle = $this->makeVehicle('100.00');
        $lane = $this->makeLane();

        $this->post('/toll-transactions', [
            'vehicle_id' => $vehicle->id,
            'toll_lane_id' => $lane->id,
            'pass_timestamp' => '2026-11-09 08:30:00',
            'toll_rate_amount' => '10000000000.00',
        ])->assertSessionHasErrors('toll_rate_amount');

        $this->assertSame('100.00', $vehicle->fresh()->rfid_balance);
        $this->assertDatabaseCount('toll_transactions', 0);
    }

    public function test_toll_amount_with_markup_is_rejected_without_being_rewritten(): void
    {
        $this->actingAs(User::factory()->create());
        $vehicle = $this->makeVehicle('100.00');
        $lane = $this->makeLane();

        $this->post('/toll-transactions', [
            'vehicle_id' => $vehicle->id,
            'toll_lane_id' => $lane->id,
            'pass_timestamp' => '2026-11-09 08:30:00',
            'toll_rate_amount' => '12.35<script>',
        ])->assertSessionHasErrors('toll_rate_amount');

        $this->assertSame('100.00', $vehicle->fresh()->rfid_balance);
        $this->assertDatabaseCount('toll_transactions', 0);
    }

    public function test_insufficient_balance_rejects_the_toll_without_mutating_data(): void
    {
        $this->actingAs(User::factory()->create());
        $vehicle = $this->makeVehicle('5.00');
        $lane = $this->makeLane();

        $this->post('/toll-transactions', [
            'vehicle_id' => $vehicle->id,
            'toll_lane_id' => $lane->id,
            'pass_timestamp' => '2026-11-09 08:30:00',
            'toll_rate_amount' => '5.01',
        ])->assertSessionHasErrors('vehicle_id');

        $this->assertSame('5.00', $vehicle->fresh()->rfid_balance);
        $this->assertDatabaseCount('toll_transactions', 0);
    }

    public function test_editing_a_toll_moves_the_charge_between_accounts_atomically(): void
    {
        $this->actingAs(User::factory()->create());
        $oldVehicle = $this->makeVehicle('100.00', 'OLD-111', 'OLD-TAG');
        $newVehicle = $this->makeVehicle('40.00', 'NEW-222', 'NEW-TAG');
        $lane = $this->makeLane();
        $transaction = app(HighwayExpressService::class)->storeTransaction([
            'vehicle_id' => $oldVehicle->id,
            'toll_lane_id' => $lane->id,
            'pass_timestamp' => '2026-11-09 08:30:00',
            'toll_rate_amount' => '20.00',
        ]);

        $this->put("/toll-transactions/{$transaction->id}", [
            'vehicle_id' => $newVehicle->id,
            'toll_lane_id' => $lane->id,
            'pass_timestamp' => '2026-11-09 08:30:00',
            'toll_rate_amount' => '15.50',
            'external_transaction_id' => null,
        ])->assertRedirect('/toll-transactions');

        $this->assertSame('100.00', $oldVehicle->fresh()->rfid_balance);
        $this->assertSame('24.50', $newVehicle->fresh()->rfid_balance);
        $this->assertSame($newVehicle->id, $transaction->fresh()->vehicle_id);
        $this->assertSame('40.00', $transaction->fresh()->rfid_balance_before);
        $this->assertSame('24.50', $transaction->fresh()->rfid_balance_after);
    }

    private function makeVehicle(string $balance, string $plate = 'ABC-123', string $tag = 'TAG-123'): Vehicle
    {
        $owner = VehicleOwner::create(['full_name' => 'Test Driver']);

        return $owner->vehicles()->create([
            'vehicle_plate' => $plate,
            'rfid_tag_number' => $tag,
            'vehicle_class' => 'Car',
            'rfid_balance' => $balance,
        ]);
    }

    private function makeLane(): TollLane
    {
        $plaza = TollPlaza::create(['name' => 'Test Plaza']);

        return $plaza->lanes()->create(['lane_number' => '1']);
    }
}
