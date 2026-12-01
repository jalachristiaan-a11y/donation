<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DistributionFeedback extends Model
{
    protected $table = 'distribution_feedback';

    protected $fillable = [
        'distribution_id',
        'recorded_by',
        'rating',
        'comments',
    ];

    public function distribution()
    {
        return $this->belongsTo(Distribution::class, 'distribution_id', 'distribution_id');
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
