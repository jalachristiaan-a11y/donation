<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class EmergencyAppeal extends Model
{
    public const STATUS_OPEN = 'open';

    public const STATUS_CLOSED = 'closed';

    protected $fillable = [
        'title',
        'public_location',
        'summary',
        'target_items',
        'image_url',
        'image_path',
        'status',
    ];

    public function getPhotoUrlAttribute(): ?string
    {
        return $this->image_path
            ? Storage::disk('public')->url($this->image_path)
            : $this->image_url;
    }

    public function inquiries()
    {
        return $this->hasMany(DonationInquiry::class);
    }

    public function donations()
    {
        return $this->hasMany(Donation::class);
    }

    public function needs()
    {
        return $this->hasMany(EmergencyAppealNeed::class)->orderBy('position');
    }

    public function getClothingNeedsAttribute(): string
    {
        $needs = $this->relationLoaded('needs')
            ? $this->getRelation('needs')
            : $this->needs()->get();

        return $needs->pluck('description')->implode("\n");
    }

    public function replaceNeeds(string $text): void
    {
        $descriptions = array_values(array_filter(
            array_map('trim', preg_split('/\r\n|\r|\n/', trim($text)) ?: []),
            static fn (string $description) => $description !== '',
        ));

        $this->needs()->delete();
        $this->needs()->createMany(array_map(
            static fn (string $description, int $position) => [
                'description' => $description,
                'position' => $position,
            ],
            $descriptions,
            array_keys($descriptions),
        ));
        $this->unsetRelation('needs');
    }
}
