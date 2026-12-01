<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Distribution extends Model
{
    protected $table = 'distribution';
    protected $primaryKey = 'distribution_id';
    public $timestamps = false;

    protected $fillable = [
        'recipient_id',
        'item_id',
        'distribution_date',
        'notes',
        'emergency_appeal_id',
    ];

    public function recipient()
    {
        return $this->belongsTo(Recipient::class, 'recipient_id', 'recipient_id');
    }

    public function clothingItem()
    {
        return $this->belongsTo(ClothingItem::class, 'item_id', 'item_id');
    }

    public function emergencyAppeal()
    {
        return $this->belongsTo(EmergencyAppeal::class);
    }
}
