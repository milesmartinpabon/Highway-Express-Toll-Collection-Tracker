<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\NormalizesHighwayInput;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTollTransactionRequest extends FormRequest
{
    use NormalizesHighwayInput;

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'external_transaction_id' => $this->cleanInputString($this->input('external_transaction_id')),
            'pass_timestamp' => $this->trimInputString($this->input('pass_timestamp')),
            'toll_rate_amount' => $this->trimInputString($this->input('toll_rate_amount')),
        ]);
    }

    public function rules(): array
    {
        $transactionId = $this->route('toll_transaction');

        return [
            'external_transaction_id' => ['nullable', 'string', 'max:100', Rule::unique('toll_transactions', 'external_transaction_id')->ignore($transactionId)],
            'vehicle_id' => ['required', 'integer', 'exists:vehicles,id'],
            'toll_lane_id' => ['required', 'integer', 'exists:toll_lanes,id'],
            'pass_timestamp' => ['required', 'date'],
            'toll_rate_amount' => ['required', 'numeric', 'gt:0', 'max:9999999999.99', 'decimal:0,2'],
        ];
    }

    public function messages(): array
    {
        return [
            'vehicle_id.exists' => 'Select a registered vehicle.',
            'toll_lane_id.exists' => 'Select an active toll lane.',
            'toll_rate_amount.gt' => 'The toll must be greater than zero.',
            'external_transaction_id.unique' => 'That transaction reference has already been recorded.',
        ];
    }
}
