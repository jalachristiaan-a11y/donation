<?php

namespace App\Http\Controllers;

use App\Models\EmergencyAppeal;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class WelcomeController extends Controller
{
    public function __invoke(): Response
    {
        $donationsCount = (int) DB::table('donation')->count();
        $clothingItemsCount = (int) DB::table('clothing_item')->count();
        $distributedItemsCount = (int) DB::table('distribution')->count();
        $recipientsCount = (int) DB::table('distribution')->distinct()->count('recipient_id');

        $appeals = EmergencyAppeal::query()
            ->where('status', EmergencyAppeal::STATUS_OPEN)
            ->with('needs')
            ->withCount('inquiries')
            ->withSum('donations as donated_items', 'donation_id')
            ->latest()
            ->get()
            ->map(function (EmergencyAppeal $appeal) {
                $donatedItems = (int) DB::table('clothing_item')
                    ->join('donation', 'clothing_item.donation_id', '=', 'donation.donation_id')
                    ->where('donation.emergency_appeal_id', $appeal->id)
                    ->count();

                return [
                    ...$appeal->only([
                        'id',
                        'title',
                        'public_location',
                        'summary',
                        'target_items',
                    ]),
                    'image_url' => $appeal->photo_url,
                    'clothing_needs' => $appeal->clothing_needs,
                    'donated_items' => $donatedItems,
                    'distributed_items' => (int) DB::table('distribution')
                        ->where('emergency_appeal_id', $appeal->id)
                        ->count(),
                ];
            })
            ->values();

        return Inertia::render('Welcome', [
            'laravelVersion' => app()->version(),
            'phpVersion' => PHP_VERSION,
            'emergencyAppeals' => $appeals,
            'impactStats' => [
                'donations' => $donationsCount,
                'clothing_items' => $clothingItemsCount,
                'distributed_items' => $distributedItemsCount,
                'recipients' => $recipientsCount,
            ],
            'impactReport' => $this->currentYearReport(),
        ]);
    }

    public function downloadImpactReport(): StreamedResponse
    {
        $report = $this->currentYearReport();

        return response()->streamDownload(function () use ($report): void {
            $output = fopen('php://output', 'w');

            fputcsv($output, ['ThreadShare impact report', $report['year']]);
            fputcsv($output, ['Metric', 'Year to date']);
            fputcsv($output, ['Donations received', $report['donations']]);
            fputcsv($output, ['Clothing items received', $report['clothing_items']]);
            fputcsv($output, ['Clothing items distributed', $report['distributed_items']]);
            fputcsv($output, ['Recipients reached', $report['recipients']]);

            fclose($output);
        }, 'threadshare-impact-report-'.$report['year'].'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function currentYearReport(): array
    {
        $today = now();
        $yearStart = $today->copy()->startOfYear()->toDateString();
        $yearEnd = $today->toDateString();

        return [
            'year' => $today->year,
            'donations' => (int) DB::table('donation')
                ->whereBetween('donation_date', [$yearStart, $yearEnd])
                ->count(),
            'clothing_items' => (int) DB::table('clothing_item')
                ->join('donation', 'donation.donation_id', '=', 'clothing_item.donation_id')
                ->whereBetween('donation.donation_date', [$yearStart, $yearEnd])
                ->count(),
            'distributed_items' => (int) DB::table('distribution')
                ->whereBetween('distribution_date', [$yearStart, $yearEnd])
                ->count(),
            'recipients' => (int) DB::table('distribution')
                ->whereBetween('distribution_date', [$yearStart, $yearEnd])
                ->distinct()
                ->count('recipient_id'),
        ];
    }
}
