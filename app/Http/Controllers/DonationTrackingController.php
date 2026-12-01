<?php

namespace App\Http\Controllers;

use App\Models\Donation;
use App\Models\DonationTrackingUpdate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class DonationTrackingController extends Controller
{
    private const STATUSES = [
        'received' => 'Received',
        'processing_cleaned' => 'Processing & cleaning',
        'packaged' => 'Packed for distribution',
        'in_inventory' => 'In inventory',
        'dispatched' => 'Dispatched to a community partner',
        'delivered' => 'Delivery confirmed',
    ];

    public function publicPage()
    {
        return Inertia::render('Tracking/Public', [
            'donation' => null,
            'searched' => false,
        ]);
    }

    public function lookup(Request $request)
    {
        $validated = $request->validate([
            'tracking_code' => ['required', 'string', 'max:20'],
        ]);
        $code = strtoupper(trim($validated['tracking_code']));
        $donation = Donation::query()
            ->where('tracking_code', $code)
            ->withCount([
                'clothingItems',
                'clothingItems as distributed_items_count' => fn ($query) => $query->whereHas('distribution'),
            ])
            ->with(['trackingUpdates', 'emergencyAppeal'])
            ->first();

        return Inertia::render('Tracking/Public', [
            'searched' => true,
            'donation' => $donation ? [
                'tracking_code' => $donation->tracking_code,
                'tracking_status' => $donation->tracking_status,
                'received_at' => $donation->donation_date,
                'item_count' => $donation->clothing_items_count,
                'distributed_item_count' => $donation->distributed_items_count,
                'distribution_percent' => $donation->clothing_items_count > 0
                    ? (int) round($donation->distributed_items_count / $donation->clothing_items_count * 100)
                    : 0,
                'emergency_appeal_title' => $donation->emergencyAppeal?->title,
                'timeline' => $donation->trackingUpdates->map(fn (DonationTrackingUpdate $update) => [
                    'status' => $update->status,
                    'label' => self::STATUSES[$update->status],
                    'message' => $update->message,
                    'created_at' => $update->created_at->format('M j, Y g:i A'),
                    'photo_url' => $update->photo_path && $update->photo_permission_confirmed
                        ? Storage::disk('public')->url($update->photo_path)
                        : null,
                ])->values(),
            ] : null,
        ]);
    }

    public function index()
    {
        $donations = Donation::query()
            ->whereNotNull('tracking_code')
            ->withCount([
                'clothingItems',
                'clothingItems as distributed_items_count' => fn ($query) => $query->whereHas('distribution'),
            ])
            ->with(['trackingUpdates', 'emergencyAppeal'])
            ->orderByDesc('donation_id')
            ->get()
            ->map(fn (Donation $donation) => [
                'id' => $donation->donation_id,
                'tracking_code' => $donation->tracking_code,
                'tracking_status' => $donation->tracking_status,
                'status_label' => self::STATUSES[$donation->tracking_status] ?? self::STATUSES['received'],
                'next_status' => $this->nextStatus($donation->tracking_status),
                'item_count' => $donation->clothing_items_count,
                'distributed_item_count' => $donation->distributed_items_count,
                'distribution_percent' => $donation->clothing_items_count > 0
                    ? (int) round($donation->distributed_items_count / $donation->clothing_items_count * 100)
                    : 0,
                'emergency_appeal_title' => $donation->emergencyAppeal?->title,
                'donation_date' => $donation->donation_date,
                'can_dispatch' => $donation->clothing_items_count > 0
                    && $donation->distributed_items_count === $donation->clothing_items_count,
                'updates' => $donation->trackingUpdates->map(fn (DonationTrackingUpdate $update) => [
                    'status' => $update->status,
                    'label' => self::STATUSES[$update->status],
                    'message' => $update->message,
                    'created_at' => $update->created_at->format('M j, Y g:i A'),
                    'photo_url' => $update->photo_path
                        ? Storage::disk('public')->url($update->photo_path)
                        : null,
                ])->values(),
            ])
            ->values();

        return Inertia::render('Tracking/Manage', [
            'donations' => $donations,
            'statuses' => self::STATUSES,
        ]);
    }

    private function nextStatus(string $status): ?string
    {
        $statusKeys = array_keys(self::STATUSES);
        $currentIndex = array_search($status, $statusKeys, true);

        return $currentIndex === false ? null : ($statusKeys[$currentIndex + 1] ?? null);
    }

    public function storeUpdate(Request $request, Donation $donation)
    {
        $nextStatus = $this->nextStatus($donation->tracking_status);
        abort_if($nextStatus === null, 409, 'This donation journey cannot be advanced further.');

        $validated = $request->validate([
            'status' => ['required', Rule::in([$nextStatus])],
            'message' => ['nullable', 'string', 'max:500'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'photo_permission_confirmed' => $request->hasFile('photo')
                ? ['required', 'accepted']
                : ['nullable', 'boolean'],
        ]);

        if ($validated['status'] === 'dispatched' && (
            $donation->clothingItems()->doesntHave('distribution')->exists()
            || ! $donation->clothingItems()->exists()
        )) {
            return back()->withErrors([
                'status' => 'A donation can only be marked dispatched after all its items have been distributed.',
            ]);
        }

        DB::transaction(function () use ($donation, $validated, $request) {
            $lockedDonation = Donation::query()->lockForUpdate()->findOrFail($donation->donation_id);
            $lockedNextStatus = $this->nextStatus($lockedDonation->tracking_status);

            if ($lockedNextStatus !== $validated['status']) {
                throw ValidationException::withMessages([
                    'status' => 'This donation journey changed. Refresh and try again.',
                ]);
            }

            $photoPath = $request->file('photo')?->store('donation-tracking', 'public');
            if ($request->hasFile('photo') && ! $photoPath) {
                throw new \RuntimeException('The tracking photo could not be saved.');
            }

            $lockedDonation->update(['tracking_status' => $validated['status']]);
            $lockedDonation->trackingUpdates()->create([
                'status' => $validated['status'],
                'message' => $validated['message'] ?? null,
                'photo_path' => $photoPath,
                'photo_permission_confirmed' => (bool) ($validated['photo_permission_confirmed'] ?? false),
            ]);
        });

        return back()->with('success', 'Donation journey updated.');
    }
}
