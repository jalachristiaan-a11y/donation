<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\Distribution;
use App\Models\Donation;
use App\Models\DonationInquiry;
use App\Models\Donor;
use App\Models\Recipient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_is_redirected_to_the_reports_dashboard_after_login(): void
    {
        User::factory()->create([
            'email' => 'admin@gmail.com',
            'role' => 'admin',
        ]);

        $this->post('/login', [
            'email' => 'admin@gmail.com',
            'password' => 'password',
        ])->assertRedirect(route('admin.dashboard'));
    }

    public function test_staff_is_redirected_to_the_staff_dashboard_after_login(): void
    {
        User::factory()->create([
            'email' => 'staff@gmail.com',
            'role' => 'staff',
        ]);

        $this->post('/login', [
            'email' => 'staff@gmail.com',
            'password' => 'password',
        ])->assertRedirect(route('dashboard'));
    }

    public function test_admin_visiting_staff_dashboard_is_redirected_to_reports(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->get('/dashboard')
            ->assertRedirect(route('admin.dashboard'));
    }

    public function test_admin_reports_dashboard_loads_system_report_data(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->get('/admin/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dashboard')
                ->has('report.summary')
                ->has('report.chart')
                ->has('report.lowStockCategories')
                ->has('report.recentActivity')
                ->where('report.timeframe', 'all')
            );
    }

    public function test_admin_reports_dashboard_summarizes_donation_distribution_and_low_stock_activity(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $donor = Donor::create([
            'first_name' => 'Jamie',
            'last_name' => 'Taylor',
            'is_active' => true,
        ]);
        $category = Category::create(['category_name' => 'Coats']);
        $donation = Donation::create([
            'donor_id' => $donor->donor_id,
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
        ]);
        $item = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Winter coat',
            'status' => 'Distributed',
        ]);
        $recipient = Recipient::create(['organization_name' => 'Community Shelter']);
        Distribution::create([
            'recipient_id' => $recipient->recipient_id,
            'item_id' => $item->item_id,
            'distribution_date' => now()->toDateString(),
        ]);
        DonationInquiry::create([
            'donor_name' => 'Jamie Taylor',
            'items_description' => 'Winter clothing',
            'delivery_preference' => 'drop_off',
            'status' => 'Pending',
        ]);

        $this->actingAs($admin)
            ->get('/admin/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('report.summary.donations', 1)
                ->where('report.summary.itemsDistributed', 1)
                ->where('report.summary.recipientsHelped', 1)
                ->where('report.summary.pendingInquiries', 1)
                ->where('report.chart.11.donations', 1)
                ->where('report.chart.11.distributions', 1)
                ->where('report.topCategories.0.name', 'Coats')
                ->where('report.topCategories.0.donated', 1)
                ->where('report.lowStockCategories.0.name', 'Coats')
                ->where('report.lowStockCategories.0.stock', 0)
                ->has('report.recentActivity', 3)
            );
    }

    public function test_staff_can_manage_system_pages_but_cannot_open_admin_reports(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($staff)
            ->get('/dashboard')
            ->assertOk();

        $this->get('/admin/dashboard')->assertForbidden();
    }

    public function test_admin_can_download_a_csv_report(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->get('/admin/reports/download')
            ->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8')
            ->assertHeader('content-disposition', 'attachment; filename=threadshare-donation-report.csv');
    }
}
