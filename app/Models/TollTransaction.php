<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TollTransaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'external_transaction_id',
        'vehicle_id',
        'toll_lane_id',
        'pass_timestamp',
        'toll_rate_amount',
        'rfid_balance_before',
        'rfid_balance_after',
    ];

    protected function casts(): array
    {
        return [
            'pass_timestamp' => 'datetime',
            'toll_rate_amount' => 'decimal:2',
            'rfid_balance_before' => 'decimal:2',
            'rfid_balance_after' => 'decimal:2',
        ];
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function lane(): BelongsTo
    {
        return $this->belongsTo(TollLane::class, 'toll_lane_id');
    }
}
