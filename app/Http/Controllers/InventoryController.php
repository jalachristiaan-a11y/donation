<?php

namespace App\Http\Controllers;

use App\Models\ClothingItem;
use App\Models\Category;
use App\Models\Donation;
use App\Models\DonationInquiry;
use App\Models\User;
use App\Notifications\AdminActivityNotification;
use App\Services\LowStockAlertService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;

class InventoryController extends Controller
{
    public function index(Request $request)
    {
        $query = ClothingItem::with(['category', 'donation.donor', 'distribution.recipient']);

        if ($request->filled('status')) {
            if ($request->input('status') === 'in_stock') {
                $query->where(function ($stockQuery) {
                    $stockQuery->whereIn('status', ['In Stock', 'in stock', 'available', 'Available'])
                        ->orWhereNull('status');
                });
            } elseif ($request->input('status') === 'distributed') {
                $query->where('status', 'Distributed');
            }
        }

        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        if ($request->filled('size')) {
            $query->where('size', $request->size);
        }

        if ($request->filled('target')) {
            $query->where('gender_target', $request->target);
        }

        if ($request->filled('condition')) {
            $query->where('item_condition', $request->condition);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('item_condition', 'like', "%{$search}%")
                  ->orWhere('size', 'like', "%{$search}%")
                  ->orWhere('gender_target', 'like', "%{$search}%")
                  ->orWhere('item_name', 'like', "%{$search}%")
                  ->orWhereHas('category', function ($catQ) use ($search) {
                      $catQ->where('category_name', 'like', "%{$search}%");
                  });
            });
        }

        $sortBy = $request->input('sort', 'newest');
        if ($sortBy === 'oldest') {
            $query->orderBy('item_id', 'asc');
        } else {
            $query->orderBy('item_id', 'desc');
        }

        $items = $query->get()->map(function ($item) {
            $catName = $item->category?->category_name ?? 'Garment';
            $gender = $item->gender_target;
            $condition = $item->item_condition;
            $donor = $item->donation?->donor;

            return [
                'id' => $item->item_id,
                'name' => $item->item_name ?: $catName,
                'item_name' => $item->item_name,
                'category_id' => $item->category_id,
                'size' => $item->size,
                'condition' => $condition,
                'target' => $item->gender_target,
                'donor_id' => $donor?->donor_id,
                'status' => in_array(strtolower($item->status ?: 'Available'), ['in stock', 'available'], true)
                    ? 'available'
                    : strtolower($item->status),
                'donation_tracking_status' => $item->donation?->tracking_status ?? 'received',
                'can_distribute' => $item->donation?->tracking_status === 'in_inventory',
                'notes' => null,
                'created_at' => $item->donation?->donation_date ?? null,
                'category' => $item->category ? [
                    'id' => $item->category->category_id,
                    'name' => $item->category->category_name,
                ] : null,
                'donor' => $donor || $item->donation?->is_anonymous ? [
                    'donor_id' => $donor?->donor_id,
                    'first_name' => $donor?->first_name ?? 'Anonymous',
                    'last_name' => $donor?->last_name ?? 'donor',
                    'is_anonymous' => (bool) $item->donation?->is_anonymous,
                ] : null,
                'distribution' => $item->distribution ? [
                    'recipient_name' => $item->distribution->recipient?->organization_name,
                    'distribution_date' => $item->distribution->distribution_date,
                ] : null,
            ];
        });

        $categories = Category::withCount('clothingItems')->get()->map(function ($c) {
            return [
                'id' => $c->category_id,
                'name' => $c->category_name,
                'clothing_items_count' => (int) $c->clothing_items_count,
            ];
        });

        $donors = \App\Models\Donor::query()
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->where('is_active', true)
            ->get(['donor_id', 'first_name', 'last_name'])
            ->map(fn ($donor) => [
                'id' => $donor->donor_id,
                'name' => trim($donor->first_name . ' ' . $donor->last_name),
            ]);

        $availableInquiries = DonationInquiry::query()
            ->where('status', DonationInquiry::STATUS_ACCEPTED)
            ->whereDoesntHave('donation')
            ->with('emergencyAppeal')
            ->latest()
            ->limit(500)
            ->get()
            ->map(fn (DonationInquiry $inquiry) => [
                'id' => $inquiry->id,
                'donor_name' => $inquiry->donor_name,
                'donor_id' => $inquiry->donor_id,
                'is_anonymous' => $inquiry->is_anonymous,
                'appeal_id' => $inquiry->emergency_appeal_id,
                'appeal_title' => $inquiry->emergencyAppeal?->title,
                'items_description' => $inquiry->items_description,
            ])
            ->values();
        $selectedInquiryId = (int) $request->input('appeal_inquiry_id', 0);
        if (! $availableInquiries->contains('id', $selectedInquiryId)) {
            $selectedInquiryId = null;
        }

        $totalItems = ClothingItem::count();
        $inStockItems = ClothingItem::query()
            ->where(function ($stockQuery) {
                $stockQuery->whereIn('status', ['In Stock', 'in stock', 'available', 'Available'])
                    ->orWhereNull('status');
            })
            ->count();
        $distributedItems = ClothingItem::query()->where('status', 'Distributed')->count();
        $donatedThisMonth = ClothingItem::query()
            ->whereHas('donation', function ($donationQuery) {
                $donationQuery->whereMonth('donation_date', now()->month)
                    ->whereYear('donation_date', now()->year);
            })
            ->count();

        return Inertia::render('Inventory/Index', [
            'items' => $items->values()->all(),
            'categories' => $categories->values()->all(),
            'donors' => $donors->values()->all(),
            'availableInquiries' => $availableInquiries->all(),
            'selectedInquiryId' => $selectedInquiryId,
            'totalItems' => (int) $totalItems,
            'summary' => [
                'total' => (int) $totalItems,
                'in_stock' => (int) $inStockItems,
                'distributed' => (int) $distributedItems,
                'donated_this_month' => (int) $donatedThisMonth,
            ],
            'filters' => (object) array_filter($request->only(['category_id', 'status', 'size', 'target', 'condition', 'search', 'sort'])),
        ]);
    }

    public function store(Request $request, LowStockAlertService $stockAlerts)
    {
        $isAnonymous = $request->boolean('is_anonymous');
        $inquiryId = $request->input('donation_inquiry_id');
        $validated = $request->validate([
            'is_anonymous' => ['sometimes', 'boolean'],
            'donation_inquiry_id' => [
                'nullable',
                'integer',
                Rule::exists('donation_inquiries', 'id')->where('status', DonationInquiry::STATUS_ACCEPTED),
            ],
            'donor_id' => [
                Rule::requiredIf(! $isAnonymous && ! $inquiryId),
                'nullable',
                Rule::exists('donor', 'donor_id')->where('is_active', true),
            ],
            'category_id' => 'required|exists:category,category_id',
            'item_name' => 'required|string|max:100',
            'inspection_confirmed' => 'accepted',
            'size' => 'nullable|string|max:10',
            'condition' => 'nullable|string|max:30',
            'target' => 'nullable|string|max:20',
            'quantity' => 'required|integer|min:1|max:100',
        ]);

        $donation = DB::transaction(function () use ($validated, $isAnonymous, $stockAlerts) {
            $inquiry = null;
            if (! empty($validated['donation_inquiry_id'])) {
                $inquiry = DonationInquiry::query()
                    ->lockForUpdate()
                    ->findOrFail($validated['donation_inquiry_id']);
                abort_if(
                    $inquiry->status !== DonationInquiry::STATUS_ACCEPTED || $inquiry->donation()->exists(),
                    422,
                    'This accepted inquiry has already been received or is no longer available.',
                );
            }

            $donation = Donation::create([
                'donor_id' => $inquiry
                    ? $inquiry->donor_id
                    : ($isAnonymous ? null : $validated['donor_id']),
                'donation_date' => now()->toDateString(),
                'status' => 'Received',
                'is_anonymous' => $inquiry ? $inquiry->is_anonymous : $isAnonymous,
                'tracking_code' => Donation::generateTrackingCode(),
                'tracking_status' => 'received',
                'emergency_appeal_id' => $inquiry?->emergency_appeal_id,
                'donation_inquiry_id' => $inquiry?->id,
            ]);

            $donation->trackingUpdates()->create([
                'status' => 'received',
                'message' => 'Your donation has been received. Staff will inspect and prepare the items.',
            ]);

            for ($quantity = 0; $quantity < $validated['quantity']; $quantity++) {
                ClothingItem::create([
                    'donation_id' => $donation->donation_id,
                    'category_id' => $validated['category_id'],
                    'item_name' => $validated['item_name'],
                    'size' => $validated['size'] ?? null,
                    'gender_target' => $validated['target'] ?? null,
                    'item_condition' => $validated['condition'] ?? null,
                    'status' => 'Available',
                ]);
            }

            $stockAlerts->synchronize((int) $validated['category_id']);

            if ($inquiry) {
                $inquiry->update(['status' => DonationInquiry::STATUS_RECEIVED]);
            }

            if ($donation->emergency_appeal_id) {
                $appeal = \App\Models\EmergencyAppeal::query()
                    ->lockForUpdate()
                    ->find($donation->emergency_appeal_id);
                if ($appeal?->target_items) {
                    $received = (int) DB::table('clothing_item')
                        ->join('donation', 'clothing_item.donation_id', '=', 'donation.donation_id')
                        ->where('donation.emergency_appeal_id', $appeal->id)
                        ->count();
                    if ($received >= $appeal->target_items) {
                        $appeal->update(['status' => \App\Models\EmergencyAppeal::STATUS_CLOSED]);
                    }
                }
            }

            return $donation;
        });

        Notification::send(
            User::query()->whereIn('role', ['admin', 'staff'])->whereKeyNot($request->user()->getKey())->get(),
            new AdminActivityNotification(
                'Donation added to inventory',
                "{$validated['quantity']} " . str('clothing item')->plural($validated['quantity']) . " added: {$validated['item_name']}.",
                '/inventory',
            ),
        );

        return redirect()->back()
            ->with('success', 'Donation added to inventory.')
            ->with('tracking_code', $donation->tracking_code);
    }

    public function update(Request $request, ClothingItem $clothingItem, LowStockAlertService $stockAlerts)
    {
        $validated = $request->validate([
            'item_name' => 'required|string|max:100',
            'category_id' => 'required|exists:category,category_id',
            'size' => 'nullable|string|max:10',
            'condition' => 'nullable|string|max:30',
            'target' => 'nullable|string|max:20',
        ]);

        $previousCategoryId = (int) $clothingItem->category_id;
        $nextCategoryId = (int) $validated['category_id'];

        DB::transaction(function () use ($clothingItem, $validated, $previousCategoryId, $nextCategoryId, $stockAlerts) {
            $clothingItem->update([
                'item_name' => $validated['item_name'],
                'category_id' => $nextCategoryId,
                'size' => $validated['size'] ?? null,
                'item_condition' => $validated['condition'] ?? null,
                'gender_target' => $validated['target'] ?? null,
            ]);

            if ($previousCategoryId !== $nextCategoryId) {
                $stockAlerts->synchronize($previousCategoryId);
                $stockAlerts->synchronize($nextCategoryId);
            }
        });

        return redirect()->back()->with('success', 'Clothing item updated.');
    }

    public function destroy(ClothingItem $clothingItem, LowStockAlertService $stockAlerts)
    {
        $categoryId = (int) $clothingItem->category_id;
        DB::transaction(function () use ($clothingItem, $categoryId, $stockAlerts) {
            $clothingItem->delete();
            $stockAlerts->synchronize($categoryId);
        });

        return redirect()->back()->with('success', 'Item removed from inventory.');
    }
}
