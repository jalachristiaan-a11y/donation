<?php

use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AdminFeedbackController;
use App\Http\Controllers\AdminHubSettingsController;
use App\Http\Controllers\AdminStaffController;
use App\Http\Controllers\AdminViewAsController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DistributionController;
use App\Http\Controllers\DonationInquiryController;
use App\Http\Controllers\DonationTrackingController;
use App\Http\Controllers\DonorController;
use App\Http\Controllers\DonorPortalController;
use App\Http\Controllers\EmergencyAppealController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RecipientController;
use App\Http\Controllers\WelcomeController;
use App\Http\Middleware\EnsureDonorEmailIsVerified;
use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\Donation;
use App\Models\DonationInquiry;
use App\Models\Donor;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', WelcomeController::class)->name('welcome');
Route::get('/impact-report.csv', [WelcomeController::class, 'downloadImpactReport'])
    ->name('impact-report.download');

Route::post('/donation-inquiries', [DonationInquiryController::class, 'store'])
    ->middleware('throttle:5,1')
    ->name('donation-inquiries.store');

Route::get('/track', [DonationTrackingController::class, 'publicPage'])->name('tracking.public');
Route::post('/track', [DonationTrackingController::class, 'lookup'])
    ->middleware('throttle:10,1')
    ->name('tracking.lookup');

Route::middleware(['auth', EnsureDonorEmailIsVerified::class, 'can:view-donor-portal'])
    ->group(function () {
        Route::get('/my-donations', [DonorPortalController::class, 'index'])->name('donor.portal');
        Route::get('/my-donations/journey', [DonorPortalController::class, 'journey'])->name('donor.journey');
        Route::get('/my-donations/items', [DonorPortalController::class, 'items'])->name('donor.items');
        Route::get('/my-donations/needs', [DonorPortalController::class, 'needs'])->name('donor.needs');
        Route::post('/my-donation-inquiries', [DonationInquiryController::class, 'storeForDonor'])
            ->middleware('throttle:5,1')
            ->name('donor.inquiries.store');
    });

Route::middleware('auth')->get('/dashboard', function (Request $request) {
    if ($request->user()->isDonor()) {
        return $request->user()->hasVerifiedEmail()
            ? redirect()->route('donor.portal')
            : redirect()->route('donor.verification.notice');
    }

    abort_unless($request->user()->hasAdminAccess(), 403);

    if (! $request->user()->hasVerifiedEmail()) {
        return redirect()->route('verification.notice');
    }

    if ($request->user()->isAdmin()) {
        return redirect()->route('admin.dashboard');
    }

    $lowStockCategories = Category::query()
        ->withCount([
            'clothingItems as available_count' => function ($query) {
                $query->where(function ($stockQuery) {
                    $stockQuery->whereIn('status', ['In Stock', 'in stock', 'available', 'Available'])
                        ->orWhereNull('status');
                });
            },
        ])
        ->get()
        ->filter(fn (Category $category) => $category->available_count <= $category->low_stock_threshold)
        ->sortBy('available_count')
        ->take(6)
        ->map(fn (Category $category) => [
            'id' => $category->category_id,
            'name' => $category->category_name,
            'stock' => (int) $category->available_count,
            'threshold' => (int) $category->low_stock_threshold,
        ])
        ->values();

    $itemsInStock = ClothingItem::query()
        ->whereIn('status', ['In Stock', 'in stock', 'available', 'Available'])
        ->count();
    $itemsDistributed = DB::table('distribution')->count();
    $recipientsHelped = DB::table('distribution')->distinct()->count('recipient_id');
    $pendingInquiries = DonationInquiry::query()->where('status', 'Pending')->count();

    $chartStart = now()->subMonths(11)->startOfMonth();
    $chartEnd = now()->endOfMonth();
    $monthlyDonations = Donation::query()
        ->whereBetween('donation_date', [$chartStart->toDateString(), $chartEnd->toDateString()])
        ->orderBy('donation_date')
        ->get(['donation_date'])
        ->groupBy(fn (Donation $donation) => Carbon::parse($donation->donation_date)->format('Y-m'));
    $monthlyDistributions = DB::table('distribution')
        ->whereBetween('distribution_date', [$chartStart->toDateString(), $chartEnd->toDateString()])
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

    return Inertia::render('Dashboard', [
        'lowStockCategories' => $lowStockCategories,
        'summary' => [
            'donations' => Donation::query()->count(),
            'itemsInStock' => $itemsInStock,
            'itemsDistributed' => $itemsDistributed,
            'recipientsHelped' => $recipientsHelped,
            'pendingInquiries' => $pendingInquiries,
        ],
        'activityChart' => $activityChart,
    ]);
})->name('dashboard');

Route::middleware(['auth', 'verified', 'can:view-admin-dashboard'])->group(function () {
    Route::get('/admin/view-as', [AdminViewAsController::class, 'index'])
        ->name('admin.view-as.index');
    Route::post('/admin/view-as', [AdminViewAsController::class, 'start'])
        ->name('admin.view-as.start');
});

Route::middleware('auth')->post('/admin/view-as/stop', [AdminViewAsController::class, 'stop'])
    ->name('admin.view-as.stop');

Route::middleware(['auth', 'verified', 'can:manage-admin'])->group(function () {
    Route::get('/emergency-appeals', [EmergencyAppealController::class, 'index'])
        ->name('emergency-appeals.index');
    Route::post('/emergency-appeals', [EmergencyAppealController::class, 'store'])
        ->name('emergency-appeals.store');
    Route::put('/emergency-appeals/{emergencyAppeal}', [EmergencyAppealController::class, 'update'])
        ->name('emergency-appeals.update');
    Route::patch('/emergency-appeals/{emergencyAppeal}/status', [EmergencyAppealController::class, 'updateStatus'])
        ->name('emergency-appeals.status');

    Route::get('/admin/dashboard', AdminDashboardController::class)
        ->middleware('can:view-admin-dashboard')
        ->name('admin.dashboard');
    Route::get('/admin/reports/download', [AdminDashboardController::class, 'download'])
        ->middleware('can:view-admin-dashboard')
        ->name('admin.reports.download');
    Route::get('/admin/staff', [AdminStaffController::class, 'index'])
        ->middleware('can:view-admin-dashboard')
        ->name('admin.staff.index');
    Route::post('/admin/staff', [AdminStaffController::class, 'store'])
        ->middleware('can:view-admin-dashboard')
        ->name('admin.staff.store');
    Route::patch('/admin/staff/{user}/status', [AdminStaffController::class, 'updateStatus'])
        ->middleware('can:view-admin-dashboard')
        ->name('admin.staff.status');
    Route::get('/admin/feedback', [AdminFeedbackController::class, 'index'])
        ->middleware('can:view-admin-dashboard')
        ->name('admin.feedback.index');
    Route::post('/admin/feedback', [AdminFeedbackController::class, 'store'])
        ->middleware('can:view-admin-dashboard')
        ->name('admin.feedback.store');
    Route::get('/admin/organization-settings', [AdminHubSettingsController::class, 'index'])
        ->middleware('can:view-admin-dashboard')
        ->name('admin.organization-settings.index');
    Route::put('/admin/organization-settings', [AdminHubSettingsController::class, 'update'])
        ->middleware('can:view-admin-dashboard')
        ->name('admin.organization-settings.update');

    Route::get('/inventory', [InventoryController::class, 'index'])->name('inventory.index');
    Route::get('/donors', [DonorController::class, 'index'])->name('donors.index');
    Route::get('/donors/{donor}/history', [DonorController::class, 'history'])->name('donors.history');
    Route::post('/donors', [DonorController::class, 'store'])->name('donors.store');
    Route::patch('/donors/{donor}/status', [DonorController::class, 'updateStatus'])->name('donors.status.update');
    Route::get('/distribute', [DistributionController::class, 'index'])->name('distributions.index');
    Route::post('/distribute', [DistributionController::class, 'store'])->name('distributions.store');
    Route::get('/recipients', [RecipientController::class, 'index'])->name('recipients.index');
    Route::post('/recipients', [RecipientController::class, 'store'])->name('recipients.store');
    Route::patch('/recipients/{recipient}/donor-visibility', [RecipientController::class, 'updateDonorVisibility'])->name('recipients.donor-visibility.update');
    Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
    Route::post('/categories', [CategoryController::class, 'store'])->name('categories.store');
    Route::patch('/categories/{category}/stock-threshold', [CategoryController::class, 'updateStockThreshold'])->name('categories.stock-threshold.update');
    Route::get('/donation-inquiries', [DonationInquiryController::class, 'index'])->name('donation-inquiries.index');
    Route::patch('/donation-inquiries/{donationInquiry}', [DonationInquiryController::class, 'update'])->name('donation-inquiries.update');
    Route::post('/donation-inquiries/{donationInquiry}/donor', [DonationInquiryController::class, 'createDonor'])->name('donation-inquiries.donor.store');
    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead'])->name('notifications.read');
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');
    Route::delete('/notifications', [NotificationController::class, 'destroyAll'])->name('notifications.destroy-all');
    Route::delete('/notifications/selected', [NotificationController::class, 'destroySelected'])->name('notifications.destroy-selected');
    Route::delete('/notifications/{notification}', [NotificationController::class, 'destroy'])->name('notifications.destroy');
    Route::get('/donation-tracking', [DonationTrackingController::class, 'index'])->name('tracking.index');
    Route::post('/donation-tracking/{donation}/updates', [DonationTrackingController::class, 'storeUpdate'])->name('tracking.updates.store');

    Route::get('/test-db', function () {
        return 'SUCCESS! Found '.Donor::count().' donors in your database.';
    });

    Route::post('/inventory', [InventoryController::class, 'store'])->name('inventory.store');
    Route::put('/inventory/{clothingItem}', [InventoryController::class, 'update'])->name('inventory.update');
    Route::delete('/inventory/{clothingItem}', [InventoryController::class, 'destroy'])->name('inventory.destroy');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
