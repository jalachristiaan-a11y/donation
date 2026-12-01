<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Category extends Model
{
    protected $table = 'category';
    protected $primaryKey = 'category_id';
    public $timestamps = false;

    protected $fillable = ['category_name', 'low_stock_threshold'];

    protected function casts(): array
    {
        return [
            'low_stock_threshold' => 'integer',
            'low_stock_notified_at' => 'datetime',
        ];
    }

    public function clothingItems()
    {
        return $this->hasMany(ClothingItem::class, 'category_id', 'category_id');
    }
}
