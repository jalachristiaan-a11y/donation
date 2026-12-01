<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int $donation_id
 * @property string $status
 * @property string|null $message
 * @property string|null $photo_path
 * @property bool $photo_permission_confirmed
 * @property \Illuminate\Support\Carbon $created_at
 * @property \Illuminate\Support\Carbon $updated_at
 */
class DonationTrackingUpdate extends Model
{
    protected $fillable = [
        'donation_id',
        'status',
        'message',
        'photo_path',
        'photo_permission_confirmed',
    ];

    protected $casts = [
        'photo_permission_confirmed' => 'boolean',
    ];

    public function donation()
    {
        return $this->belongsTo(Donation::class, 'donation_id', 'donation_id');
    }
}
