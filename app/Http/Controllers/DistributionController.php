<?php

namespace App\Http\Controllers;

use App\Models\Distribution;
use App\Models\Recipient;
use App\Models\ClothingItem;
use App\Models\Donation;
use App\Models\EmergencyAppeal;
use App\Models\User;
use App\Notifications\AdminActivityNotification;
use App\Services\LowStockAlertService;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

class DistributionController extends Controller
{
    public function index(Request $request)
    {
        $distributionRows = $this->getDistributionRows();
        $requestedDonationId = $request->integer('donation_id');
        $availableItems = $this->getAvailableItems($requestedDonationId > 0 ? $requestedDonationId : null);
        $requestedItemId = $request->integer('item_id');
        $preselectedItemIds = $requestedItemId > 0
            && $availableItems->contains(fn ($item) => $item['id'] === $requestedItemId)
            ? [(string) $requestedItemId]
            : [];

        return Inertia::render('Distributions/Index', [
            'distributions' => $this->formatDistributionHistory($distributionRows),
            'totalHandedOut' => $distributionRows->count(),
            'recipients' => $this->getRecipientOptions(),
            'emergencyAppeals' => EmergencyAppeal::query()
                ->orderBy('title')
                ->get(['id', 'title', 'public_location'])
                ->map(fn (EmergencyAppeal $appeal) => [
                    'id' => $appeal->id,
                    'name' => $appeal->title,
                    'location' => $appeal->public_location,
                ])
                ->values(),
            'availableItems' => $availableItems->values()->all(),
            'availableCategories' => $this->getAvailableCategories($availableItems),
            'preselectedItemIds' => $preselectedItemIds,
            'focusedDonationId' => $availableItems->isNotEmpty() && $requestedDonationId > 0
                ? $requestedDonationId
                : null,
        ]);
    }

    private function getDistributionRows(): Collection
    {
        return DB::table('distribution as dist')
            ->leftJoin('recipient as r', 'dist.recipient_id', '=', 'r.recipient_id')
            ->leftJoin('clothing_item as ci', 'dist.item_id', '=', 'ci.item_id')
            ->leftJoin('category as c', 'ci.category_id', '=', 'c.category_id')
            ->select(
                'dist.distribution_id',
                'dist.distribution_date',
                'dist.notes',
                'r.recipient_id',
                'r.organization_name',
                'r.recipient_type',
                'r.contact_person',
                'dist.emergency_appeal_id',
                'ea.title as appeal_title',
                'ci.item_id',
                'ci.size',
                'ci.gender_target',
                'ci.item_condition',
                'c.category_name'
            )
            ->leftJoin('emergency_appeals as ea', 'dist.emergency_appeal_id', '=', 'ea.id')
            ->orderBy('dist.distribution_date', 'desc')
            ->orderBy('dist.distribution_id', 'desc')
            ->get();
    }

    private function formatDistributionHistory(Collection $rawDistributions): array
    {
        // Group distributions by recipient and date to represent clean handouts
        $grouped = [];
        foreach ($rawDistributions as $row) {
            $key = ($row->recipient_id ?: 'unknown') . '_' . ($row->emergency_appeal_id ?: 'no-appeal') . '_' . $row->distribution_date;
            if (! isset($grouped[$key])) {
                $timeText = $row->distribution_date ? date('M d, Y', strtotime($row->distribution_date)) : 'Recent';
                $grouped[$key] = [
                    'distribution_id' => $row->distribution_id,
                    'recipient_name' => $row->organization_name ?: 'Recipient',
                    'appeal_title' => $row->appeal_title,
                    'recipient_type' => $row->recipient_type,
                    'contact_person' => $row->contact_person,
                    'distribution_date' => $row->distribution_date,
                    'time_formatted' => $timeText,
                    'total' => 0,
                    'status' => 'Completed',
                    'notes' => $row->notes,
                ];
            }
            $grouped[$key]['total'] += 1;
            if ($row->appeal_title) {
                $grouped[$key]['recipient_name'] = $row->appeal_title;
            }
            $itemDescription = trim(($row->category_name ?? '') . ($row->size ? " · {$row->size}" : ''));
            if ($itemDescription !== '') {
                $grouped[$key]['item_labels'][] = $itemDescription;
            }
        }

        foreach ($grouped as &$distribution) {
            $itemSummary = implode(', ', array_unique($distribution['item_labels'] ?? []));
            $notes = $distribution['notes'] ?? '';
            $distribution['items_summary'] = implode(' · ', array_filter([$itemSummary, $notes]));
            unset($distribution['item_labels'], $distribution['notes']);
        }
        unset($distribution);

        return array_values($grouped);
    }

    private function getRecipientOptions(): array
    {
        return Recipient::query()
            ->orderBy('organization_name')
            ->get(['recipient_id', 'organization_name'])
            ->map(fn ($recipient) => [
                'id' => $recipient->recipient_id,
                'name' => $recipient->organization_name,
            ])
            ->values()
            ->all();
    }

    private function getAvailableItems(?int $donationId = null): Collection
    {
        return ClothingItem::query()
            ->with('category')
            ->whereHas('donation', function ($query) use ($donationId) {
                $query->where('tracking_status', 'in_inventory')
                    ->when($donationId, fn ($donations) => $donations->where('donation_id', $donationId));
            })
            ->where(function ($query) {
                $query->whereIn('status', ['In Stock', 'in stock', 'available', 'Available'])
                    ->orWhereNull('status');
            })
            ->orderBy('item_id')
            ->get()
            ->map(fn ($item) => [
                'id' => $item->item_id,
                'label' => trim(
                    ($item->item_name ?: ($item->category?->category_name ?? 'Clothing'))
                    . ($item->size ? " · {$item->size}" : '')
                    . ($item->gender_target ? " · {$item->gender_target}" : '')
                ),
                'category_id' => $item->category_id,
                'category' => $item->category?->category_name ?? 'Other',
                'size' => $item->size,
                'target' => $item->gender_target,
                'condition' => $item->item_condition,
            ]);
    }

    private function getAvailableCategories(Collection $availableItems): array
    {
        return $availableItems
            ->unique('category_id')
            ->sortBy('category')
            ->map(fn ($item) => [
                'id' => $item['category_id'],
                'name' => $item['category'],
            ])
            ->values()
            ->all();
    }

    public function store(Request $request, LowStockAlertService $stockAlerts)
    {
        $validated = $request->validate([
            'recipient_id' => 'required|exists:recipient,recipient_id',
            'emergency_appeal_id' => ['nullable', 'integer', 'exists:emergency_appeals,id'],
            'distribution_date' => 'required|date',
            'item_ids' => 'required|array|min:1|max:100',
            'item_ids.*' => 'required|integer|distinct|exists:clothing_item,item_id',
            'notes' => 'nullable|string|max:1000',
        ]);

        DB::transaction(function () use ($validated, $stockAlerts) {
            $items = ClothingItem::query()
                ->whereIn('item_id', $validated['item_ids'])
                ->where(function ($query) {
                    $query->whereIn('status', ['In Stock', 'in stock', 'available', 'Available'])
                        ->orWhereNull('status');
                })
                ->whereHas('donation', fn ($query) => $query->where('tracking_status', 'in_inventory'))
                ->lockForUpdate()
                ->get();

            if ($items->count() !== \count($validated['item_ids'])) {
                throw ValidationException::withMessages([
                    'item_ids' => 'Some selected clothing is no longer available for handout. Confirm its donation is in inventory, then refresh and try again.',
                ]);
            }

            $categoryIds = $items->pluck('category_id')->unique();

            foreach ($items as $item) {
                Distribution::create([
                    'recipient_id' => $validated['recipient_id'],
                    'item_id' => $item->item_id,
                    'distribution_date' => $validated['distribution_date'],
                    'notes' => $validated['notes'] ?? null,
                    'emergency_appeal_id' => $validated['emergency_appeal_id'] ?? null,
                ]);

                $item->status = 'Distributed';
                $item->save();
            }

            foreach ($categoryIds as $categoryId) {
                $stockAlerts->synchronize((int) $categoryId);
            }

            $donationIds = $items->pluck('donation_id')->unique();
            foreach ($donationIds as $donationId) {
                $donation = Donation::query()->lockForUpdate()->find($donationId);
                if (
                    $donation
                    && $donation->tracking_status === 'in_inventory'
                    && ! $donation->clothingItems()
                        ->whereDoesntHave('distribution')
                        ->exists()
                ) {
                    $donation->update(['tracking_status' => 'dispatched']);
                    $donation->trackingUpdates()->create([
                        'status' => 'dispatched',
                        'message' => 'All items in this donation have been dispatched to a community partner.',
                    ]);
                }
            }
        });

        $recipient = Recipient::query()->findOrFail($validated['recipient_id']);
        Notification::send(
            User::query()->whereIn('role', ['admin', 'staff'])->whereKeyNot($request->user()->getKey())->get(),
            new AdminActivityNotification(
                'Clothing distributed',
                count($validated['item_ids']) . ' clothing ' . str('item')->plural(count($validated['item_ids'])) . " distributed to {$recipient->organization_name}.",
                '/distribute',
            ),
        );

        return redirect()->back()->with('success', 'Clothing handout recorded.');
    }
}
