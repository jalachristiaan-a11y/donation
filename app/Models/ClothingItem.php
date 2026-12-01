<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClothingItem extends Model
{
    protected $table = 'clothing_item';
    protected $primaryKey = 'item_id';
    public $timestamps = false;

    protected $fillable = [
        'donation_id',
        'category_id',
        'item_name',
        'size',
        'gender_target',
        'item_condition',
        'status',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class, 'category_id', 'category_id');
    }

    public function donation()
    {
        return $this->belongsTo(Donation::class, 'donation_id', 'donation_id');
    }

    public function distribution()
    {
        return $this->hasOne(Distribution::class, 'item_id', 'item_id');
    }
}
