<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TollLane extends Model
{
    use HasFactory;

    protected $fillable = ['toll_plaza_id', 'lane_number'];

    public function plaza(): BelongsTo
    {
        return $this->belongsTo(TollPlaza::class, 'toll_plaza_id');
    }

    public function tollTransactions(): HasMany
    {
        return $this->hasMany(TollTransaction::class);
    }
}
