<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\Donor;
use App\Models\Donation;
use App\Models\Recipient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LowStockAlertTest extends TestCase
{
    use RefreshDatabase;

    public function test_staff_dashboard_uses_each_categories_configured_alert_limit(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $lowCategory = Category::create([
            'category_name' => 'Coats',
            'low_stock_threshold' => 2,
        ]);
        $healthyCategory = Category::create([
            'category_name' => 'Shirts',
            'low_stock_threshold' => 2,
        ]);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
        ]);

        foreach ([$lowCategory, $lowCategory, $healthyCategory, $healthyCategory, $healthyCategory] as $category) {
            ClothingItem::create([
                'donation_id' => $donation->donation_id,
                'category_id' => $category->category_id,
                'status' => 'Available',
            ]);
        }

        $this->actingAs($staff)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Dashboard')
                ->has('lowStockCategories', 1)
                ->where('lowStockCategories.0.name', 'Coats')
                ->where('lowStockCategories.0.stock', 2)
                ->where('lowStockCategories.0.threshold', 2)
            );
    }

    public function test_category_threshold_can_be_changed_and_notifies_staff_when_already_low(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $staff = User::factory()->create(['role' => 'staff']);
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Coats']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
        ]);
        ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'status' => 'Available',
        ]);

        $this->actingAs($admin)
            ->patch("/categories/{$category->category_id}/stock-threshold", [
                'low_stock_threshold' => 1,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('category', [
            'category_id' => $category->category_id,
            'low_stock_threshold' => 1,
        ]);
        $this->assertSame(
            1,
            $staff->notifications()->get()->filter(fn ($notification) => $notification->data['title'] === 'Low stock alert')->count(),
        );
    }

    public function test_low_stock_notification_repeats_only_after_stock_recovers(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create([
            'category_name' => 'Coats',
            'low_stock_threshold' => 2,
        ]);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_status' => 'in_inventory',
        ]);
        $items = collect(range(1, 3))->map(fn () => ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'status' => 'Available',
        ]));
        $recipient = Recipient::create([
            'organization_name' => 'Community Shelter',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($staff)->post('/distribute', [
            'recipient_id' => $recipient->recipient_id,
            'distribution_date' => now()->toDateString(),
            'item_ids' => [(string) $items[0]->item_id],
        ])->assertRedirect();

        $this->assertLowStockNotificationCount($staff, 1);

        $this->post('/inventory', [
            'donor_id' => $donor->donor_id,
            'category_id' => $category->category_id,
            'item_name' => 'New coat',
            'inspection_confirmed' => true,
            'quantity' => 1,
        ])->assertRedirect();

        $this->post('/distribute', [
            'recipient_id' => $recipient->recipient_id,
            'distribution_date' => now()->toDateString(),
            'item_ids' => [(string) $items[1]->item_id],
        ])->assertRedirect();

        $this->assertLowStockNotificationCount($staff, 2);
    }

    private function assertLowStockNotificationCount(User $user, int $expected): void
    {
        $count = $user->notifications()
            ->get()
            ->filter(fn ($notification) => $notification->data['title'] === 'Low stock alert')
            ->count();

        $this->assertSame($expected, $count);
    }
}
