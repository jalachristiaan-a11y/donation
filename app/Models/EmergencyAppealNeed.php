<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmergencyAppealNeed extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'emergency_appeal_id',
        'description',
        'position',
    ];

    public function emergencyAppeal()
    {
        return $this->belongsTo(EmergencyAppeal::class);
    }
}
