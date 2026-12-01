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
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StaffAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_can_access_the_admin_management_pages(): void
    {
        $staff = User::factory()->create([
            'email' => 'staff@gmail.com',
            'role' => 'staff',
        ]);

        $this->actingAs($staff)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->has('lowStockCategories')
            );

        $this->get('/donors')->assertOk();
    }

    public function test_donor_accounts_cannot_access_staff_management_pages(): void
    {
        $donor = User::factory()->create([
            'role' => 'donor',
        ]);

        $this->actingAs($donor)
            ->get('/dashboard')
            ->assertForbidden();
    }

    public function test_staff_dashboard_includes_live_summary_and_twelve_month_activity_data(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $donation = Donation::create([
            'donor_id' => $donor->donor_id,
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
        ]);
        $category = Category::create(['category_name' => 'Coats']);
        $item = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Winter coat',
            'status' => 'In Stock',
        ]);
        $recipient = Recipient::create(['organization_name' => 'Community Shelter']);
        Distribution::create([
            'recipient_id' => $recipient->recipient_id,
            'item_id' => $item->item_id,
            'distribution_date' => now()->toDateString(),
        ]);
        DonationInquiry::create([
            'donor_name' => 'Taylor Morgan',
            'items_description' => 'Warm clothing',
            'delivery_preference' => 'drop_off',
            'status' => 'Pending',
        ]);

        $this->actingAs($staff)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->where('summary.donations', 1)
                ->where('summary.itemsInStock', 1)
                ->where('summary.itemsDistributed', 1)
                ->where('summary.recipientsHelped', 1)
                ->where('summary.pendingInquiries', 1)
                ->has('activityChart', 12)
                ->where('activityChart.11.donations', 1)
                ->where('activityChart.11.distributions', 1)
            );
    }

    public function test_database_seeder_creates_the_staff_account_without_an_admin_account(): void
    {
        $this->seed(DatabaseSeeder::class);

        $staff = User::query()->where('email', 'staff@gmail.com')->sole();

        $this->assertSame('staff', $staff->role);
        $this->assertTrue(Hash::check('password', $staff->password));
        $this->assertDatabaseMissing('users', ['email' => 'admin@gmail.com']);
    }
}
