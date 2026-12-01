<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int|null $donor_id
 * @property string $donor_name
 * @property string|null $first_name
 * @property string|null $last_name
 * @property bool $is_anonymous
 * @property string|null $email
 * @property string|null $phone
 * @property string $items_description
 * @property int|null $estimated_quantity
 * @property string $delivery_preference
 * @property string $donation_intent
 * @property int|null $emergency_appeal_id
 * @property string|null $recipient_name
 * @property string|null $recipient_details
 * @property string $status
 * @property Carbon $created_at
 * @property Carbon $updated_at
 */
class DonationInquiry extends Model
{
    public const STATUS_PENDING = 'Pending';

    public const STATUS_CONTACTED = 'Contacted';

    public const STATUS_ACCEPTED = 'Accepted';

    public const STATUS_DECLINED = 'Declined';

    public const STATUS_RECEIVED = 'Received';

    public const PROGRESS_STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_CONTACTED,
        self::STATUS_ACCEPTED,
        self::STATUS_RECEIVED,
    ];

    protected $fillable = [
        'donor_name',
        'first_name',
        'last_name',
        'donor_id',
        'is_anonymous',
        'email',
        'phone',
        'items_description',
        'estimated_quantity',
        'delivery_preference',
        'donation_intent',
        'recipient_name',
        'recipient_details',
        'emergency_appeal_id',
        'status',
    ];

    protected $casts = [
        'is_anonymous' => 'boolean',
    ];

    public function setDonorNameAttribute(mixed $value): void
    {
        $nameParts = preg_split('/\s+/', trim((string) $value), 2) ?: [];
        $this->attributes['first_name'] = $nameParts[0] ?? null;
        $this->attributes['last_name'] = $nameParts[1] ?? null;
    }

    public function setIsAnonymousAttribute(mixed $value): void
    {
        $this->attributes['is_anonymous'] = (bool) $value;
        if ($this->attributes['is_anonymous']) {
            $this->attributes['first_name'] = null;
            $this->attributes['last_name'] = null;
        }
    }

    public function getDonorNameAttribute(): string
    {
        if ($this->is_anonymous) {
            return 'Anonymous donor';
        }

        return trim(implode(' ', array_filter([$this->first_name, $this->last_name])));
    }

    public function donor()
    {
        return $this->belongsTo(Donor::class, 'donor_id', 'donor_id');
    }

    public function emergencyAppeal()
    {
        return $this->belongsTo(EmergencyAppeal::class);
    }

    public function donation()
    {
        return $this->hasOne(Donation::class);
    }

    public function canTransitionTo(string $status): bool
    {
        if ($status === self::STATUS_DECLINED) {
            return ! in_array($this->status, [self::STATUS_DECLINED, self::STATUS_RECEIVED], true);
        }

        $currentIndex = array_search($this->status, self::PROGRESS_STATUSES, true);

        return $currentIndex !== false
            && isset(self::PROGRESS_STATUSES[$currentIndex + 1])
            && self::PROGRESS_STATUSES[$currentIndex + 1] === $status;
    }
}
