<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\TollTransactionController;
use App\Http\Controllers\VehicleController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('vehicles', [VehicleController::class, 'index'])->name('vehicles.index');
    Route::get('vehicles/create', [VehicleController::class, 'create'])->name('vehicles.create');
    Route::post('vehicles', [VehicleController::class, 'store'])->name('vehicles.store');
    Route::get('vehicles/{vehicle}/edit', [VehicleController::class, 'edit'])->name('vehicles.edit');
    Route::put('vehicles/{vehicle}', [VehicleController::class, 'update'])->name('vehicles.update');
    Route::get('toll-transactions', [TollTransactionController::class, 'index'])->name('toll-transactions.index');
    Route::get('toll-transactions/create', [TollTransactionController::class, 'create'])->name('toll-transactions.create');
    Route::post('toll-transactions', [TollTransactionController::class, 'store'])->name('toll-transactions.store');
    Route::get('toll-transactions/{toll_transaction}/edit', [TollTransactionController::class, 'edit'])->name('toll-transactions.edit');
    Route::put('toll-transactions/{toll_transaction}', [TollTransactionController::class, 'update'])->name('toll-transactions.update');
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
