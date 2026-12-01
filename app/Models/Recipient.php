<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Recipient extends Model
{
    protected $table = 'recipient';
    protected $primaryKey = 'recipient_id';
    public $timestamps = false;

    protected $fillable = [
        'organization_name',
        'recipient_type',
        'contact_person',
        'phone',
        'address',
        'donor_visibility_consented',
    ];

    protected $casts = [
        'donor_visibility_consented' => 'boolean',
    ];

    public function distributions()
    {
        return $this->hasMany(Distribution::class, 'recipient_id', 'recipient_id');
    }
}
