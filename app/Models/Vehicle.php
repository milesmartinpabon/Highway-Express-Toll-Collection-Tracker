<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Vehicle extends Model
{
    use HasFactory;

    protected $fillable = [
        'vehicle_owner_id',
        'rfid_tag_number',
        'vehicle_plate',
        'vehicle_class',
        'rfid_balance',
    ];

    protected function casts(): array
    {
        return ['rfid_balance' => 'decimal:2'];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(VehicleOwner::class, 'vehicle_owner_id');
    }

    public function tollTransactions(): HasMany
    {
        return $this->hasMany(TollTransaction::class);
    }
}
