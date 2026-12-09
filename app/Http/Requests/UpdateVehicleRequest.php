<?php

namespace App\Http\Requests;

use App\Http\Requests\Concerns\NormalizesHighwayInput;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVehicleRequest extends FormRequest
{
    use NormalizesHighwayInput;

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'owner_name' => $this->cleanInputString($this->input('owner_name')),
            'owner_email' => is_string($this->input('owner_email'))
                ? mb_strtolower($this->cleanInputString($this->input('owner_email')))
                : $this->input('owner_email'),
            'owner_phone' => $this->cleanInputString($this->input('owner_phone')),
            'vehicle_plate' => $this->cleanIdentifier($this->input('vehicle_plate')),
            'rfid_tag_number' => $this->cleanIdentifier($this->input('rfid_tag_number')),
            'vehicle_class' => $this->cleanInputString($this->input('vehicle_class')),
            'rfid_balance' => $this->trimInputString($this->input('rfid_balance')),
        ]);
    }

    public function rules(): array
    {
        $vehicleId = $this->route('vehicle');

        return [
            'owner_name' => ['required', 'string', 'max:255'],
            'owner_email' => ['nullable', 'email', 'max:255'],
            'owner_phone' => ['nullable', 'string', 'max:32'],
            'vehicle_plate' => ['required', 'string', 'max:32', Rule::unique('vehicles', 'vehicle_plate')->ignore($vehicleId)],
            'rfid_tag_number' => ['required', 'string', 'max:80', Rule::unique('vehicles', 'rfid_tag_number')->ignore($vehicleId)],
            'vehicle_class' => ['required', 'string', 'max:50'],
            'rfid_balance' => ['required', 'numeric', 'min:0', 'max:9999999999.99', 'decimal:0,2'],
        ];
    }

    public function messages(): array
    {
        return [
            'owner_name.required' => 'Enter the registered vehicle owner.',
            'vehicle_plate.unique' => 'This license plate is already registered.',
            'rfid_tag_number.unique' => 'This RFID tag is already assigned to a vehicle.',
            'rfid_balance.min' => 'The RFID balance cannot be negative.',
        ];
    }
}
