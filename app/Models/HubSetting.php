<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HubSetting extends Model
{
    public $incrementing = false;

    protected $keyType = 'int';

    protected $fillable = [
        'id',
        'hub_name',
        'contact_email',
        'contact_phone',
        'address',
        'operating_hours',
        'pickup_available',
        'service_area',
        'notify_email',
        'notify_in_app',
    ];

    protected $casts = [
        'pickup_available' => 'boolean',
        'notify_email' => 'boolean',
        'notify_in_app' => 'boolean',
    ];

    public function acceptedClothingTypes()
    {
        return $this->belongsToMany(
            ClothingType::class,
            'hub_setting_clothing_types',
            'hub_setting_id',
            'clothing_type_id',
        )->withPivot('position')->orderByPivot('position');
    }
}
