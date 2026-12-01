<?php

namespace App\Http\Controllers;

use App\Models\Donation;
use App\Models\DonationInquiry;
use App\Models\DonationTrackingUpdate;
use App\Models\EmergencyAppeal;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class DonorPortalController extends Controller
{
    private const STATUSES = [
        'received' => 'Received',
        'processing_cleaned' => 'Processing & cleaning',
        'packaged' => 'Packed for distribution',
        'in_inventory' => 'In inventory',
        'dispatched' => 'Dispatched to a community partner',
        'delivered' => 'Delivery confirmed',
    ];

    public function index()
    {
        return $this->show('donate');
    }

    public function journey()
    {
        return $this->show('journey');
    }

    public function items()
    {
        return $this->show('items');
    }

    public function needs()
    {
        return $this->show('needs');
    }

    private function show(string $activeSection)
    {
        $selectedAppeal = null;
        $appealUnavailable = false;
        if ($activeSection === 'items' && request()->filled('appeal')) {
            $selectedAppeal = EmergencyAppeal::query()
                ->where('status', EmergencyAppeal::STATUS_OPEN)
                ->with('needs')
                ->find(request()->integer('appeal'));
            $appealUnavailable = $selectedAppeal === null;
        }

        $donations = Donation::query()
            ->where('donor_id', request()->user()->donor_id)
            ->where('is_anonymous', false)
            ->withCount([
                'clothingItems',
                'clothingItems as distributed_items_count' => fn ($query) => $query->whereHas('distribution'),
            ])
            ->with([
                'clothingItems.category',
                'clothingItems.distribution.recipient',
                'trackingUpdates',
            ])
            ->orderByDesc('donation_id')
            ->get()
            ->map(fn (Donation $donation) => [
                'id' => $donation->donation_id,
                'tracking_code' => $donation->tracking_code,
                'tracking_status' => $donation->tracking_status,
                'status_label' => self::STATUSES[$donation->tracking_status] ?? self::STATUSES['received'],
                'item_count' => $donation->clothing_items_count,
                'distributed_item_count' => $donation->distributed_items_count,
                'distribution_percent' => $donation->clothing_items_count > 0
                    ? (int) round($donation->distributed_items_count / $donation->clothing_items_count * 100)
                    : 0,
                'donation_date' => $donation->donation_date,
                'items' => $donation->clothingItems->map(fn ($item) => [
                    'id' => $item->item_id,
                    'name' => $item->item_name ?: $item->category?->category_name ?: 'Clothing item',
                    'size' => $item->size,
                    'status' => $item->distribution ? 'distributed' : 'available',
                    'status_label' => $item->distribution ? 'Distributed' : 'Available',
                    'recipient_name' => $item->distribution?->recipient?->donor_visibility_consented
                        ? $item->distribution->recipient->organization_name
                        : null,
                    'distribution_date' => $item->distribution?->distribution_date,
                ])->values(),
                'updates' => $donation->trackingUpdates->map(fn (DonationTrackingUpdate $update) => [
                    'status' => $update->status,
                    'label' => self::STATUSES[$update->status] ?? 'Donation update',
                    'message' => $update->message,
                    'created_at' => $update->created_at->format('M j, Y g:i A'),
                    'photo_url' => $update->photo_path && $update->photo_permission_confirmed
                        ? Storage::disk('public')->url($update->photo_path)
                        : null,
                ])->values(),
            ])
            ->values();

        return Inertia::render('Donor/Portal', [
            'activeSection' => $activeSection,
            'donations' => $donations,
            'communityNeeds' => $activeSection === 'needs'
                ? EmergencyAppeal::query()
                    ->where('status', EmergencyAppeal::STATUS_OPEN)
                    ->with('needs')
                    ->addSelect([
                        'donated_items' => DB::table('donation')
                            ->join('clothing_item', 'donation.donation_id', '=', 'clothing_item.donation_id')
                            ->selectRaw('COUNT(clothing_item.item_id)')
                            ->whereColumn('donation.emergency_appeal_id', 'emergency_appeals.id'),
                    ])
                    ->latest()
                    ->get()
                    ->map(fn (EmergencyAppeal $appeal) => [
                        'id' => $appeal->id,
                        'title' => $appeal->title,
                        'public_location' => $appeal->public_location,
                        'summary' => $appeal->summary,
                        'clothing_needs' => $appeal->clothing_needs,
                        'target_items' => $appeal->target_items === null ? null : (int) $appeal->target_items,
                        'image_url' => $appeal->image_url,
                        'donated_items' => (int) $appeal->donated_items,
                    ])
                    ->values()
                : [],
            'selectedAppeal' => $selectedAppeal ? [
                'id' => $selectedAppeal->id,
                'title' => $selectedAppeal->title,
                'clothing_needs' => $selectedAppeal->clothing_needs,
            ] : null,
            'appealUnavailable' => $appealUnavailable,
            'inquiries' => DonationInquiry::query()
                ->where('donor_id', request()->user()->donor_id)
                ->with('emergencyAppeal')
                ->latest()
                ->get([
                    'id',
                    'items_description',
                    'estimated_quantity',
                    'delivery_preference',
                    'donation_intent',
                    'recipient_name',
                    'recipient_details',
                    'emergency_appeal_id',
                    'status',
                    'created_at',
                ])
                ->map(fn (DonationInquiry $inquiry) => [
                    'id' => $inquiry->id,
                    'items_description' => $inquiry->items_description,
                    'estimated_quantity' => $inquiry->estimated_quantity,
                    'delivery_preference' => $inquiry->delivery_preference,
                    'donation_intent' => $inquiry->donation_intent,
                    'recipient_name' => $inquiry->recipient_name,
                    'recipient_details' => $inquiry->recipient_details,
                    'emergency_appeal_title' => $inquiry->emergencyAppeal?->title,
                    'status' => $inquiry->status,
                    'created_at' => $inquiry->created_at->format('M j, Y'),
                ])
                ->values(),
        ]);
    }
}
