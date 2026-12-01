<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Donor extends Model
{
    protected $table = 'donor';
    protected $primaryKey = 'donor_id';
    public $timestamps = false;

    protected $fillable = [
        'first_name',
        'last_name',
        'phone',
        'email',
        'address',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function donations()
    {
        return $this->hasMany(Donation::class, 'donor_id', 'donor_id');
    }

    public function user()
    {
        return $this->hasOne(User::class, 'donor_id', 'donor_id');
    }
}
