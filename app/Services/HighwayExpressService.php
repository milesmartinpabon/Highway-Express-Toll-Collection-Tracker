<?php

namespace App\Services;

use App\Models\TollLane;
use App\Models\TollPlaza;
use App\Models\TollTransaction;
use App\Models\Vehicle;
use App\Models\VehicleOwner;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class HighwayExpressService
{
    public function vehicles(): LengthAwarePaginator
    {
        return Vehicle::query()->with('owner')->latest()->paginate(12)->withQueryString();
    }

    public function transactions(): LengthAwarePaginator
    {
        return TollTransaction::query()->with(['vehicle.owner', 'lane.plaza'])->latest('pass_timestamp')->paginate(12)->withQueryString();
    }

    public function transactionFormOptions(): array
    {
        return [
            'vehicles' => Vehicle::query()
                ->select(['id', 'vehicle_owner_id', 'vehicle_plate', 'rfid_tag_number', 'rfid_balance'])
                ->with('owner:id,full_name')
                ->orderBy('vehicle_plate')
                ->get(),
            'lanes' => TollLane::query()
                ->select(['id', 'toll_plaza_id', 'lane_number'])
                ->with('plaza:id,name')
                ->orderBy('toll_plaza_id')
                ->orderBy('lane_number')
                ->get(),
        ];
    }

    public function dashboard(): array
    {
        return [
            'vehicleCount' => Vehicle::count(),
            'transactionCount' => TollTransaction::count(),
            'plazaCount' => TollPlaza::count(),
            'totalCollected' => TollTransaction::sum('toll_rate_amount'),
            'recentTransactions' => TollTransaction::query()
                ->select(['id', 'vehicle_id', 'toll_lane_id', 'pass_timestamp', 'toll_rate_amount'])
                ->with([
                    'vehicle:id,vehicle_owner_id,vehicle_plate',
                    'vehicle.owner:id,full_name',
                    'lane:id,toll_plaza_id,lane_number',
                    'lane.plaza:id,name',
                ])
                ->latest('pass_timestamp')
                ->limit(8)
                ->get(),
        ];
    }

    public function storeVehicle(array $data): Vehicle
    {
        return DB::transaction(function () use ($data) {
            $owner = $this->saveOwner($data);
            $vehicle = $owner->vehicles()->create([
                'vehicle_plate' => $this->uppercase($data['vehicle_plate']),
                'rfid_tag_number' => $this->uppercase($data['rfid_tag_number']),
                'vehicle_class' => $this->clean($data['vehicle_class']),
                'rfid_balance' => $this->money($data['rfid_balance']),
            ]);

            return $vehicle->load('owner');
        });
    }

    public function updateVehicle(array $data, Vehicle $vehicle): Vehicle
    {
        return DB::transaction(function () use ($data, $vehicle) {
            $vehicle = Vehicle::query()->lockForUpdate()->findOrFail($vehicle->id);
            $owner = $this->saveOwner($data, $vehicle->owner);
            $vehicle->update([
                'vehicle_owner_id' => $owner->id,
                'vehicle_plate' => $this->uppercase($data['vehicle_plate']),
                'rfid_tag_number' => $this->uppercase($data['rfid_tag_number']),
                'vehicle_class' => $this->clean($data['vehicle_class']),
                'rfid_balance' => $this->money($data['rfid_balance']),
            ]);

            return $vehicle->load('owner');
        });
    }

    public function storeTransaction(array $data): TollTransaction
    {
        return DB::transaction(function () use ($data) {
            $vehicle = Vehicle::query()->lockForUpdate()->findOrFail($data['vehicle_id']);
            $rateCents = $this->cents($data['toll_rate_amount']);
            $beforeCents = $this->cents($vehicle->rfid_balance);
            $this->ensureSufficientBalance($beforeCents, $rateCents);
            $afterCents = $beforeCents - $rateCents;
            $vehicle->update(['rfid_balance' => $this->fromCents($afterCents)]);

            $transaction = TollTransaction::create([
                'external_transaction_id' => $this->nullableClean($data['external_transaction_id'] ?? null),
                'vehicle_id' => $vehicle->id,
                'toll_lane_id' => $data['toll_lane_id'],
                'pass_timestamp' => $data['pass_timestamp'],
                'toll_rate_amount' => $this->fromCents($rateCents),
                'rfid_balance_before' => $this->fromCents($beforeCents),
                'rfid_balance_after' => $this->fromCents($afterCents),
            ]);

            return $transaction;
        });
    }

    public function updateTransaction(array $data, TollTransaction $transaction): TollTransaction
    {
        return DB::transaction(function () use ($data, $transaction) {
            $transaction = TollTransaction::query()->lockForUpdate()->findOrFail($transaction->id);
            $vehicleIds = array_values(array_unique([$transaction->vehicle_id, (int) $data['vehicle_id']]));
            sort($vehicleIds, SORT_NUMERIC);
            $vehicles = Vehicle::query()
                ->select(['id', 'rfid_balance'])
                ->whereIn('id', $vehicleIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');
            $oldVehicle = $vehicles->get($transaction->vehicle_id);
            $newVehicle = $vehicles->get((int) $data['vehicle_id']);
            $oldBalanceCents = $this->cents($oldVehicle->rfid_balance);
            $restoredCents = $oldBalanceCents + $this->cents($transaction->toll_rate_amount);
            $newVehicleBalanceCents = $newVehicle->id === $oldVehicle->id
                ? $restoredCents
                : $this->cents($newVehicle->rfid_balance);
            $rateCents = $this->cents($data['toll_rate_amount']);
            $this->ensureSufficientBalance($newVehicleBalanceCents, $rateCents);
            $afterCents = $newVehicleBalanceCents - $rateCents;

            if ($newVehicle->id !== $oldVehicle->id) {
                $oldVehicle->update(['rfid_balance' => $this->fromCents($restoredCents)]);
            }
            $newVehicle->update(['rfid_balance' => $this->fromCents($afterCents)]);
            $transaction->update([
                'external_transaction_id' => $this->nullableClean($data['external_transaction_id'] ?? null),
                'vehicle_id' => $newVehicle->id,
                'toll_lane_id' => $data['toll_lane_id'],
                'pass_timestamp' => $data['pass_timestamp'],
                'toll_rate_amount' => $this->fromCents($rateCents),
                'rfid_balance_before' => $this->fromCents($newVehicleBalanceCents),
                'rfid_balance_after' => $this->fromCents($afterCents),
            ]);

            return $transaction;
        });
    }

    private function saveOwner(array $data, ?VehicleOwner $currentOwner = null): VehicleOwner
    {
        $email = $this->nullableClean($data['owner_email'] ?? null);
        $owner = $email
            ? VehicleOwner::query()->firstOrNew(['email' => mb_strtolower($email)])
            : ($currentOwner ?? new VehicleOwner);

        $owner->fill([
            'full_name' => $this->clean($data['owner_name']),
            'email' => $email ? mb_strtolower($email) : null,
            'phone' => $this->formatPhone($data['owner_phone'] ?? null),
        ])->save();

        return $owner;
    }

    private function ensureSufficientBalance(int $balanceCents, int $rateCents): void
    {
        if ($balanceCents < $rateCents) {
            throw ValidationException::withMessages([
                'vehicle_id' => 'The selected RFID account does not have enough balance for this toll.',
            ]);
        }
    }

    private function clean(string $value): string
    {
        return trim(strip_tags($value));
    }

    private function nullableClean(?string $value): ?string
    {
        $cleaned = $value === null ? null : $this->clean($value);

        return $cleaned === '' ? null : $cleaned;
    }

    private function formatPhone(?string $value): ?string
    {
        $cleaned = $this->nullableClean($value);
        if ($cleaned === null) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $cleaned);
        if ($digits === '') {
            return null;
        }

        return str_starts_with($cleaned, '+') ? '+'.$digits : $digits;
    }

    private function uppercase(string $value): string
    {
        return mb_strtoupper($this->clean($value));
    }

    private function money(string|int|float $value): string
    {
        return $this->fromCents($this->cents($value));
    }

    private function cents(string|int|float $value): int
    {
        return (int) round((float) $value * 100);
    }

    private function fromCents(int $cents): string
    {
        return number_format($cents / 100, 2, '.', '');
    }
}
