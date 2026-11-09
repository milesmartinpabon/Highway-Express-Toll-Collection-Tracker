<?php

namespace Database\Seeders;

use App\Models\TollLane;
use App\Models\TollPlaza;
use Illuminate\Database\Seeder;

class TollInfrastructureSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            'North Harbor' => ['1', '2', '3'],
            'Riverbend' => ['1', '2'],
            'South Ridge' => ['1', '2', '3'],
        ] as $plazaName => $laneNumbers) {
            $plaza = TollPlaza::query()->firstOrCreate(['name' => $plazaName]);

            foreach ($laneNumbers as $laneNumber) {
                TollLane::query()->firstOrCreate([
                    'toll_plaza_id' => $plaza->id,
                    'lane_number' => $laneNumber,
                ]);
            }
        }
    }
}
