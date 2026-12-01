<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * @property int $donation_id
 * @property int|null $donor_id
 * @property string|null $donation_date
 * @property string|null $status
 * @property bool $is_anonymous
 * @property string|null $tracking_code
 * @property string $tracking_status
 * @property int $clothing_items_count
 */
class Donation extends Model
{
    protected $table = 'donation';
    protected $primaryKey = 'donation_id';
    public $timestamps = false;

    protected $fillable = [
        'donor_id',
        'donation_date',
        'status',
        'is_anonymous',
        'tracking_code',
        'tracking_status',
        'emergency_appeal_id',
        'donation_inquiry_id',
    ];

    protected $casts = [
        'is_anonymous' => 'boolean',
    ];

    public function donor()
    {
        return $this->belongsTo(Donor::class, 'donor_id', 'donor_id');
    }

    public function emergencyAppeal()
    {
        return $this->belongsTo(EmergencyAppeal::class);
    }

    public function donationInquiry()
    {
        return $this->belongsTo(DonationInquiry::class);
    }

    public function clothingItems()
    {
        return $this->hasMany(ClothingItem::class, 'donation_id', 'donation_id');
    }

    public function trackingUpdates()
    {
        return $this->hasMany(DonationTrackingUpdate::class, 'donation_id', 'donation_id')
            ->orderBy('created_at')
            ->orderBy('id');
    }

    public static function generateTrackingCode(): string
    {
        do {
            $code = 'TS-' . Str::upper(Str::random(4)) . '-' . Str::upper(Str::random(4));
        } while (static::query()->where('tracking_code', $code)->exists());

        return $code;
    }
}
