<?php

namespace App\Http\Controllers;

use App\Models\ClothingItem;
use App\Models\Donation;
use App\Models\DonationInquiry;
use App\Models\Donor;
use Illuminate\Database\Eloquent\Builder as EloquentBuilder;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminDashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $timeframe = $request->string('timeframe')->toString();
        if (! in_array($timeframe, ['all', 'year', '30days'], true)) {
            $timeframe = 'all';
        }

        $categoryId = $request->integer('category') ?: null;
        $startDate = match ($timeframe) {
            'year' => now()->startOfYear()->toDateString(),
            '30days' => now()->subDays(29)->toDateString(),
            default => null,
        };

        $donationsQuery = Donation::query();
        $this->applyDateFilter($donationsQuery, 'donation_date', $startDate);
        if ($categoryId) {
            $donationsQuery->whereHas(
                'clothingItems',
                fn (EloquentBuilder $items) => $items->where('category_id', $categoryId),
            );
        }
        $donationsCount = (clone $donationsQuery)->count();

        $itemsQuery = DB::table('clothing_item as items')
            ->join('donation as donations', 'donations.donation_id', '=', 'items.donation_id');
        $this->applyDateFilter($itemsQuery, 'donations.donation_date', $startDate);
        if ($categoryId) {
            $itemsQuery->where('items.category_id', $categoryId);
        }
        $donatedItemsCount = (clone $itemsQuery)->count();

        $distributedQuery = DB::table('distribution');
        $this->applyDateFilter($distributedQuery, 'distribution_date', $startDate);
        if ($categoryId) {
            $distributedQuery
                ->join('clothing_item', 'clothing_item.item_id', '=', 'distribution.item_id')
                ->where('clothing_item.category_id', $categoryId);
        }
        $distributedCount = (clone $distributedQuery)->count();

        $recipientsHelpedQuery = DB::table('distribution');
        $this->applyDateFilter($recipientsHelpedQuery, 'distribution_date', $startDate);
        if ($categoryId) {
            $recipientsHelpedQuery
                ->join('clothing_item', 'clothing_item.item_id', '=', 'distribution.item_id')
                ->where('clothing_item.category_id', $categoryId);
        }
        $recipientsHelped = (clone $recipientsHelpedQuery)->distinct()->count('recipient_id');

        $inquiriesQuery = DonationInquiry::query();
        if ($startDate) {
            $inquiriesQuery->whereDate('created_at', '>=', $startDate);
        }
        $pendingInquiries = (clone $inquiriesQuery)->where('status', 'Pending')->count();

        $activeDonors = Donor::query()->where('is_active', true)->count();
        $allDonors = Donor::query()->count();
        $inStockQuery = ClothingItem::query()->whereIn('status', ['In Stock', 'in stock', 'available', 'Available']);
        if ($categoryId) {
            $inStockQuery->where('category_id', $categoryId);
        }
        $inStock = $inStockQuery->count();
        $averageItems = $donationsCount > 0 ? round($donatedItemsCount / $donationsCount, 1) : 0;

        $chartStart = $startDate
            ? Carbon::parse($startDate)->startOfMonth()
            : now()->subMonths(11)->startOfMonth();
        $chartEnd = now()->endOfMonth();
        $monthlyDonations = Donation::query()
            ->whereDate('donation_date', '>=', $chartStart->toDateString())
            ->whereDate('donation_date', '<=', $chartEnd->toDateString())
            ->when($categoryId, fn (EloquentBuilder $query) => $query->whereHas(
                'clothingItems',
                fn (EloquentBuilder $items) => $items->where('category_id', $categoryId),
            ))
            ->orderBy('donation_date')
            ->get(['donation_date'])
            ->groupBy(fn (Donation $donation) => Carbon::parse($donation->donation_date)->format('Y-m'));

        $monthlyDistributions = DB::table('distribution')
            ->join('clothing_item', 'clothing_item.item_id', '=', 'distribution.item_id')
            ->whereDate('distribution_date', '>=', $chartStart->toDateString())
            ->whereDate('distribution_date', '<=', $chartEnd->toDateString())
            ->when($categoryId, fn (Builder $query) => $query->where('clothing_item.category_id', $categoryId))
            ->orderBy('distribution_date')
            ->get(['distribution_date'])
            ->groupBy(fn ($distribution) => Carbon::parse($distribution->distribution_date)->format('Y-m'));

        $activityChart = [];
        for ($month = $chartStart->copy(); $month <= $chartEnd; $month->addMonth()) {
            $key = $month->format('Y-m');
            $activityChart[] = [
                'label' => $month->format('M'),
                'donations' => $monthlyDonations->get($key, collect())->count(),
                'distributions' => $monthlyDistributions->get($key, collect())->count(),
            ];
        }

        $lowStockQuery = DB::table('category')
            ->leftJoin('clothing_item', function ($join) {
                $join->on('clothing_item.category_id', '=', 'category.category_id')
                    ->where(function ($query) {
                        $query->whereIn('clothing_item.status', ['In Stock', 'in stock', 'available', 'Available'])
                            ->orWhereNull('clothing_item.status');
                    });
            })
            ->select('category.category_id', 'category.category_name', 'category.low_stock_threshold')
            ->selectRaw('COUNT(clothing_item.item_id) as stock_count')
            ->groupBy('category.category_id', 'category.category_name', 'category.low_stock_threshold')
            ->havingRaw('COUNT(clothing_item.item_id) <= category.low_stock_threshold')
            ->orderBy('stock_count');
        if ($categoryId) {
            $lowStockQuery->where('category.category_id', $categoryId);
        }
        $lowStockCategories = $lowStockQuery
            ->limit(6)
            ->get()
            ->map(fn ($row) => [
                'id' => $row->category_id,
                'name' => $row->category_name,
                'stock' => (int) $row->stock_count,
                'threshold' => (int) $row->low_stock_threshold,
            ]);

        $topCategoriesQuery = DB::table('clothing_item as items')
            ->join('donation as donations', 'donations.donation_id', '=', 'items.donation_id')
            ->join('category', 'category.category_id', '=', 'items.category_id')
            ->select('category.category_id', 'category.category_name')
            ->selectRaw('COUNT(items.item_id) as donated_count')
            ->selectRaw(
                '(SELECT COUNT(*) FROM clothing_item AS stock_items WHERE stock_items.category_id = category.category_id AND stock_items.status IN (?, ?, ?, ?)) AS stock_count',
                ['In Stock', 'in stock', 'available', 'Available'],
            )
            ->groupBy('category.category_id', 'category.category_name')
            ->orderByDesc('donated_count');
        $this->applyDateFilter($topCategoriesQuery, 'donations.donation_date', $startDate);
        if ($categoryId) {
            $topCategoriesQuery->where('category.category_id', $categoryId);
        }
        $topCategories = $topCategoriesQuery->limit(4)->get()->map(fn ($row) => [
            'id' => $row->category_id,
            'name' => $row->category_name,
            'donated' => (int) $row->donated_count,
            'stock' => (int) $row->stock_count,
        ]);

        $recentDonationsQuery = Donation::query()->with('donor')->withCount('clothingItems')->orderByDesc('donation_date');
        $this->applyDateFilter($recentDonationsQuery, 'donation_date', $startDate);
        if ($categoryId) {
            $recentDonationsQuery->whereHas(
                'clothingItems',
                fn (EloquentBuilder $items) => $items->where('category_id', $categoryId),
            );
        }
        $recentDonations = $recentDonationsQuery->limit(5)->get()->map(fn (Donation $donation) => [
            'type' => 'Donation received',
            'id' => $donation->donation_id,
            'title' => $donation->is_anonymous || ! $donation->donor
                ? 'Anonymous donation'
                : trim($donation->donor->first_name . ' ' . $donation->donor->last_name),
            'detail' => $donation->clothing_items_count . ' items received',
            'date' => Carbon::parse($donation->donation_date)->format('M j, Y'),
            'timestamp' => Carbon::parse($donation->donation_date)->timestamp,
            'href' => '/inventory',
        ]);

        $recentDistributionsQuery = DB::table('distribution')
            ->join('recipient', 'recipient.recipient_id', '=', 'distribution.recipient_id')
            ->join('clothing_item', 'clothing_item.item_id', '=', 'distribution.item_id')
            ->orderByDesc('distribution.distribution_date')
            ->select(
                'distribution.distribution_id',
                'distribution.distribution_date',
                'recipient.organization_name',
                'clothing_item.item_name',
            );
        $this->applyDateFilter($recentDistributionsQuery, 'distribution.distribution_date', $startDate);
        if ($categoryId) {
            $recentDistributionsQuery->where('clothing_item.category_id', $categoryId);
        }
        $recentDistributions = $recentDistributionsQuery->limit(5)->get()->map(fn ($distribution) => [
            'type' => 'Distribution recorded',
            'id' => $distribution->distribution_id,
            'title' => $distribution->organization_name,
            'detail' => "{$distribution->item_name} distributed",
            'date' => Carbon::parse($distribution->distribution_date)->format('M j, Y'),
            'timestamp' => Carbon::parse($distribution->distribution_date)->timestamp,
            'href' => '/distribute',
        ]);

        $recentInquiriesQuery = DonationInquiry::query()->orderByDesc('updated_at');
        if ($startDate) {
            $recentInquiriesQuery->whereDate('created_at', '>=', $startDate);
        }
        $recentInquiries = $recentInquiriesQuery->limit(5)->get()->map(fn (DonationInquiry $inquiry) => [
            'type' => 'Inquiry updated',
            'id' => $inquiry->id,
            'title' => $inquiry->is_anonymous ? 'Anonymous donor inquiry' : $inquiry->donor_name,
            'detail' => "Inquiry status: {$inquiry->status}",
            'date' => $inquiry->updated_at->format('M j, Y'),
            'timestamp' => $inquiry->updated_at->timestamp,
            'href' => '/donation-inquiries',
        ]);

        $recentActivity = $recentDonations
            ->concat($recentDistributions)
            ->concat($recentInquiries)
            ->sortByDesc('timestamp')
            ->take(8)
            ->values()
            ->map(fn ($activity) => collect($activity)->except('timestamp')->all());

        return Inertia::render('Admin/Dashboard', [
            'report' => [
                'timeframe' => $timeframe,
                'categoryId' => $categoryId,
                'summary' => [
                    'activeDonors' => $activeDonors,
                    'totalDonors' => $allDonors,
                    'donations' => $donationsCount,
                    'itemsReceived' => $donatedItemsCount,
                    'itemsInStock' => $inStock,
                    'itemsDistributed' => $distributedCount,
                    'recipientsHelped' => $recipientsHelped,
                    'pendingInquiries' => $pendingInquiries,
                    'averageItemsPerDonation' => $averageItems,
                ],
                'chart' => $activityChart,
                'lowStockCategories' => $lowStockCategories,
                'topCategories' => $topCategories,
                'recentActivity' => $recentActivity,
                'categoryOptions' => DB::table('category')
                    ->orderBy('category_name')
                    ->get(['category_id as id', 'category_name as name']),
            ],
        ]);
    }

    public function download(Request $request): StreamedResponse
    {
        $timeframe = $request->string('timeframe')->toString();
        $startDate = match ($timeframe) {
            'year' => now()->startOfYear()->toDateString(),
            '30days' => now()->subDays(29)->toDateString(),
            default => null,
        };
        $categoryId = $request->integer('category') ?: null;

        $donations = Donation::query()
            ->with('donor')
            ->withCount('clothingItems')
            ->when($startDate, fn (EloquentBuilder $query) => $query->whereDate('donation_date', '>=', $startDate))
            ->when($categoryId, fn (EloquentBuilder $query) => $query->whereHas(
                'clothingItems',
                fn (EloquentBuilder $items) => $items->where('category_id', $categoryId),
            ))
            ->orderByDesc('donation_date')
            ->get();

        return response()->streamDownload(function () use ($donations): void {
            $output = fopen('php://output', 'w');
            if ($output === false) {
                throw new \RuntimeException('Unable to open the report stream.');
            }

            fputcsv($output, ['Donation date', 'Donor', 'Tracking code', 'Items received', 'Status']);
            foreach ($donations as $donation) {
                fputcsv($output, [
                    $donation->donation_date,
                    $donation->is_anonymous || ! $donation->donor
                        ? 'Anonymous donation'
                        : trim($donation->donor->first_name . ' ' . $donation->donor->last_name),
                    $donation->tracking_code,
                    $donation->clothing_items_count,
                    $donation->tracking_status ?: $donation->status,
                ]);
            }

            fclose($output);
        }, 'threadshare-donation-report.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function applyDateFilter(Builder|EloquentBuilder $query, string $column, ?string $startDate): void
    {
        if ($startDate) {
            $query->whereDate($column, '>=', $startDate);
        }
    }
}
