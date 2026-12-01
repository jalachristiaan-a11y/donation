<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PartnerHub extends Model
{
    protected $fillable = [
        'name',
        'contact_person',
        'email',
        'phone',
        'address',
        'service_area',
        'operating_hours',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function clothingTypes()
    {
        return $this->belongsToMany(
            ClothingType::class,
            'partner_hub_clothing_types',
            'partner_hub_id',
            'clothing_type_id',
        )->withPivot('position')->orderByPivot('position');
    }
}
