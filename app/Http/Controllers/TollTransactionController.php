<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTollTransactionRequest;
use App\Http\Requests\UpdateTollTransactionRequest;
use App\Models\TollTransaction;
use App\Services\HighwayExpressService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class TollTransactionController extends Controller
{
    public function index(HighwayExpressService $service): Response
    {
        return Inertia::render('toll-transactions/index', ['transactions' => $service->transactions()]);
    }

    public function create(HighwayExpressService $service): Response
    {
        return Inertia::render('toll-transactions/form', [
            ...$service->transactionFormOptions(),
            'transaction' => null,
        ]);
    }

    public function store(StoreTollTransactionRequest $request, HighwayExpressService $service): RedirectResponse
    {
        $service->storeTransaction($request->validated());

        return to_route('toll-transactions.index')->with('success', 'Toll transaction recorded and RFID balance updated.');
    }

    public function edit(int $toll_transaction, HighwayExpressService $service): Response
    {
        return Inertia::render('toll-transactions/form', [
            ...$service->transactionFormOptions(),
            'transaction' => TollTransaction::query()
                ->select([
                    'id',
                    'external_transaction_id',
                    'vehicle_id',
                    'toll_lane_id',
                    'pass_timestamp',
                    'toll_rate_amount',
                ])
                ->findOrFail($toll_transaction),
        ]);
    }

    public function update(UpdateTollTransactionRequest $request, int $toll_transaction, HighwayExpressService $service): RedirectResponse
    {
        $service->updateTransaction($request->validated(), TollTransaction::findOrFail($toll_transaction));

        return to_route('toll-transactions.index')->with('success', 'Transaction updated and RFID balances reconciled.');
    }
}
