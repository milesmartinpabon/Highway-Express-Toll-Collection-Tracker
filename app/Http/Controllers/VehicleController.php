<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVehicleRequest;
use App\Http\Requests\UpdateVehicleRequest;
use App\Models\Vehicle;
use App\Services\HighwayExpressService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class VehicleController extends Controller
{
    public function index(HighwayExpressService $service): Response
    {
        return Inertia::render('vehicles/index', ['vehicles' => $service->vehicles()]);
    }

    public function create(): Response
    {
        return Inertia::render('vehicles/form', ['vehicle' => null]);
    }

    public function store(StoreVehicleRequest $request, HighwayExpressService $service): RedirectResponse
    {
        $service->storeVehicle($request->validated());

        return to_route('vehicles.index')->with('success', 'Vehicle registered.');
    }

    public function edit(int $vehicle): Response
    {
        return Inertia::render('vehicles/form', [
            'vehicle' => Vehicle::query()->with('owner')->findOrFail($vehicle),
        ]);
    }

    public function update(UpdateVehicleRequest $request, int $vehicle, HighwayExpressService $service): RedirectResponse
    {
        $service->updateVehicle($request->validated(), Vehicle::findOrFail($vehicle));

        return to_route('vehicles.index')->with('success', 'Vehicle details updated.');
    }
}
