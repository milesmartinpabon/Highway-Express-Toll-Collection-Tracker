<?php

namespace App\Http\Controllers;

use App\Services\HighwayExpressService;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(HighwayExpressService $service): Response
    {
        return Inertia::render('dashboard', $service->dashboard());
    }
}
