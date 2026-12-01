<?php

namespace App\Http\Controllers;

use App\Models\DistributionFeedback;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AdminFeedbackController extends Controller
{
    public function index(): Response
    {
        $feedback = DistributionFeedback::query()
            ->with(['distribution.recipient', 'distribution.clothingItem.category', 'recorder'])
            ->latest()
            ->get()
            ->map(fn (DistributionFeedback $entry) => [
                'id' => $entry->id,
                'distribution' => $entry->distribution
                    ? $entry->distribution->recipient?->organization_name . ' · ' .
                        ($entry->distribution->clothingItem?->item_name
                            ?: $entry->distribution->clothingItem?->category?->category_name
                            ?: 'Clothing item')
                    : 'Distribution unavailable',
                'distributionDate' => $entry->distribution?->distribution_date,
                'rating' => $entry->rating,
                'comments' => $entry->comments,
                'recordedBy' => $entry->recorder?->name ?? 'Former staff member',
                'createdAt' => $entry->created_at->format('M j, Y'),
            ]);

        $distributions = DB::table('distribution')
            ->join('recipient', 'recipient.recipient_id', '=', 'distribution.recipient_id')
            ->join('clothing_item', 'clothing_item.item_id', '=', 'distribution.item_id')
            ->leftJoin('category', 'category.category_id', '=', 'clothing_item.category_id')
            ->orderByDesc('distribution.distribution_date')
            ->get([
                'distribution.distribution_id as id',
                'distribution.distribution_date as date',
                'recipient.organization_name as recipient',
                'clothing_item.item_name as item',
                'category.category_name as category',
            ])
            ->map(fn ($distribution) => [
                'id' => $distribution->id,
                'label' => $distribution->recipient . ' · ' .
                    ($distribution->item ?: $distribution->category ?: 'Clothing item') .
                    ' · ' . $distribution->date,
            ]);

        return Inertia::render('Admin/Feedback', [
            'feedback' => $feedback,
            'distributions' => $distributions,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'distribution_id' => ['required', 'integer', 'exists:distribution,distribution_id'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'comments' => ['required', 'string', 'max:2000'],
        ]);

        DistributionFeedback::query()->create([
            ...$validated,
            'recorded_by' => $request->user()->id,
        ]);

        return to_route('admin.feedback.index')->with('status', 'Distribution feedback recorded.');
    }
}
