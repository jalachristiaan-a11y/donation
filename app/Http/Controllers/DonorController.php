<?php

namespace App\Http\Controllers;

use App\Models\Donor;
use App\Models\Donation;
use App\Models\ClothingItem;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DonorController extends Controller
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
        // Query real donors from MySQL with real batch & garment counts
        $donors = DB::table('donor as d')
            ->leftJoin('donation as dn', 'd.donor_id', '=', 'dn.donor_id')
            ->leftJoin('clothing_item as ci', 'dn.donation_id', '=', 'ci.donation_id')
            ->select(
                'd.donor_id',
                'd.first_name',
                'd.last_name',
                'd.phone',
                'd.email',
                'd.address',
                'd.is_active',
                DB::raw('COUNT(DISTINCT dn.donation_id) as batches_count'),
                DB::raw('COUNT(ci.item_id) as garments_count'),
                DB::raw('MAX(dn.donation_date) as last_donation_date'),
                DB::raw('MAX(dn.donation_id) as latest_donation_id')
            )
            ->groupBy('d.donor_id', 'd.first_name', 'd.last_name', 'd.phone', 'd.email', 'd.address', 'd.is_active')
            ->orderBy('d.donor_id', 'desc')
            ->get()
            ->map(function ($donor) {
                $batchId = $donor->latest_donation_id ? "Batch #B-{$donor->latest_donation_id}" : 'No Batches Yet';
                $lastDonation = $donor->last_donation_date 
                    ? date('M d, Y', strtotime($donor->last_donation_date))
                    : 'No donations yet';

                $donorType = 'Individual';
                if ($donor->batches_count >= 10) {
                    $donorType = 'Corporate Lead';
                } elseif ($donor->batches_count >= 5) {
                    $donorType = 'Recurring';
                }

                return [
                    'donor_id' => $donor->donor_id,
                    'first_name' => $donor->first_name,
                    'last_name' => $donor->last_name,
                    'phone' => $donor->phone,
                    'email' => $donor->email,
                    'address' => $donor->address,
                    'is_active' => (bool) $donor->is_active,
                    'donor_type' => $donorType,
                    'batches_count' => (int) $donor->batches_count,
                    'garments_count' => (int) $donor->garments_count,
                    'last_donation' => $lastDonation,
                    'batch_ref' => $batchId,
                    'preferences' => 'Community Donations',
                ];
            });

        $activeDonorsCount = Donor::query()->where('is_active', true)->count();
        $monthlyBatchesCount = Donation::query()
            ->whereMonth('donation_date', now()->month)
            ->whereYear('donation_date', now()->year)
            ->count();

        return Inertia::render('Donors/Index', [
            'donors' => $donors->values()->all(),
            'activeDonorsCount' => (int) $activeDonorsCount,
            'monthlyBatchesCount' => (int) $monthlyBatchesCount,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:50',
            'last_name' => 'required|string|max:50',
            'phone' => 'nullable|string|max:20',
            'email' => 'nullable|email|max:100|unique:donor,email',
            'address' => 'nullable|string|max:255',
        ]);

        Donor::create([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'address' => $validated['address'] ?? null,
        ]);

        return redirect()->back()->with('success', 'Donor successfully registered!');
    }

    public function history(Donor $donor)
    {
        $donations = $donor->donations()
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
                'next_status' => $this->nextStatus($donation->tracking_status),
                'can_advance' => $donation->tracking_status !== 'delivered',
                'can_dispatch' => $donation->clothing_items_count > 0
                    && $donation->distributed_items_count === $donation->clothing_items_count,
                'item_count' => $donation->clothing_items_count,
                'distributed_item_count' => $donation->distributed_items_count,
                'distribution_percent' => $donation->clothing_items_count > 0
                    ? (int) round($donation->distributed_items_count / $donation->clothing_items_count * 100)
                    : 0,
                'donation_date' => $donation->donation_date,
                'items' => $donation->clothingItems->map(fn (ClothingItem $item) => [
                    'id' => $item->item_id,
                    'name' => $item->item_name ?: $item->category?->category_name ?: 'Clothing item',
                    'size' => $item->size,
                    'status' => $item->distribution ? 'Distributed' : ($item->status ?: 'Available'),
                    'recipient_name' => $item->distribution?->recipient?->organization_name,
                    'distribution_date' => $item->distribution?->distribution_date,
                ])->values(),
                'updates' => $donation->trackingUpdates->map(fn ($update) => [
                    'label' => self::STATUSES[$update->status] ?? 'Donation update',
                    'message' => $update->message,
                    'created_at' => $update->created_at->format('M j, Y g:i A'),
                    'photo_url' => $update->photo_path
                        ? Storage::disk('public')->url($update->photo_path)
                        : null,
                    'photo_permission_confirmed' => $update->photo_permission_confirmed,
                ])->values(),
            ])
            ->values();

        return response()->json([
            'donations' => $donations,
        ]);
    }

    private function nextStatus(string $status): ?string
    {
        $statusKeys = array_keys(self::STATUSES);
        $currentIndex = array_search($status, $statusKeys, true);

        return $currentIndex === false ? null : ($statusKeys[$currentIndex + 1] ?? null);
    }

    public function updateStatus(Request $request, Donor $donor)
    {
        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $donor->update([
            'is_active' => $validated['is_active'],
        ]);

        return redirect()->back()->with(
            'success',
            $donor->is_active ? 'Donor reactivated.' : 'Donor deactivated. Donation history was preserved.',
        );
    }
}
