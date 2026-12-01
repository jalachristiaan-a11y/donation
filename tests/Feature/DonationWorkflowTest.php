<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\Donor;
use App\Models\Distribution;
use App\Models\Recipient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DonationWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_received_clothing_is_recorded_under_the_selected_donor_as_a_batch(): void
    {
        $user = User::factory()->create();
        $otherAdmin = User::factory()->create();
        $donor = Donor::create([
            'first_name' => 'Jamie',
            'last_name' => 'Rivera',
        ]);
        $category = Category::create(['category_name' => 'Jackets']);

        $this->actingAs($user)
            ->from('/inventory')
            ->post('/inventory', [
                'donor_id' => $donor->donor_id,
                'category_id' => $category->category_id,
                'item_name' => 'Blue winter jacket',
                'inspection_confirmed' => true,
                'size' => 'M',
                'condition' => 'Good',
                'target' => 'Unisex',
                'quantity' => 3,
            ])
            ->assertRedirect('/inventory');

        $this->assertDatabaseHas('donation', [
            'donor_id' => $donor->donor_id,
            'status' => 'Received',
        ]);
        $this->assertDatabaseCount('clothing_item', 3);
        $this->assertSame(
            3,
            ClothingItem::query()->where('donation_id', $donor->donations()->value('donation_id'))->count()
        );
        $donationNotification = $otherAdmin->notifications()
            ->get()
            ->first(fn ($notification) => $notification->data['title'] === 'Donation added to inventory');
        $this->assertNotNull($donationNotification);
        $this->assertSame(
            'Donation added to inventory',
            $donationNotification->data['title'],
        );
    }

    public function test_anonymous_received_clothing_is_saved_without_a_donor_profile(): void
    {
        $user = User::factory()->create();
        $category = Category::create(['category_name' => 'Jackets']);

        $this->actingAs($user)
            ->from('/inventory')
            ->post('/inventory', [
                'is_anonymous' => true,
                'category_id' => $category->category_id,
                'item_name' => 'Red running shoes',
                'inspection_confirmed' => true,
                'quantity' => 2,
            ])
            ->assertRedirect('/inventory');

        $this->assertDatabaseHas('donation', [
            'donor_id' => null,
            'is_anonymous' => true,
            'status' => 'Received',
        ]);
        $this->assertDatabaseCount('clothing_item', 2);
    }

    public function test_inactive_donor_cannot_be_selected_for_a_new_donation(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create([
            'first_name' => 'Inactive',
            'last_name' => 'Donor',
            'is_active' => false,
        ]);
        $category = Category::create(['category_name' => 'Jackets']);

        $this->actingAs($user)
            ->from('/inventory')
            ->post('/inventory', [
                'donor_id' => $donor->donor_id,
                'category_id' => $category->category_id,
                'item_name' => 'Green raincoat',
                'inspection_confirmed' => true,
                'quantity' => 1,
            ])
            ->assertSessionHasErrors('donor_id');

        $this->assertDatabaseCount('donation', 0);
    }

    public function test_clothing_cannot_be_added_to_inventory_without_inspection_confirmation(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Jackets']);

        $this->actingAs($user)
            ->from('/inventory')
            ->post('/inventory', [
                'donor_id' => $donor->donor_id,
                'category_id' => $category->category_id,
                'item_name' => 'Blue winter jacket',
                'quantity' => 1,
            ])
            ->assertSessionHasErrors('inspection_confirmed');

        $this->assertDatabaseCount('donation', 0);
        $this->assertDatabaseCount('clothing_item', 0);
    }

    public function test_inventory_labels_anonymous_donations_without_a_donor_link(): void
    {
        $user = User::factory()->create();
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = \App\Models\Donation::create([
            'donor_id' => null,
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'is_anonymous' => true,
        ]);
        ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'status' => 'Available',
        ]);

        $this->actingAs($user)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Inventory/Index')
                ->where('items.0.donor.first_name', 'Anonymous')
                ->where('items.0.donor.is_anonymous', true)
            );
    }

    public function test_inventory_can_filter_by_status_and_edit_a_descriptive_item_name(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Footwear']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
        ]);
        $inStock = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Red running shoes',
            'status' => 'Available',
        ]);
        ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Black leather boots',
            'status' => 'Distributed',
        ]);

        $this->actingAs($user)
            ->get('/inventory?status=in_stock')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Inventory/Index')
                ->has('items', 1)
                ->where('items.0.name', 'Red running shoes')
                ->where('summary.total', 2)
                ->where('summary.in_stock', 1)
                ->where('summary.distributed', 1)
            );

        $this->actingAs($user)
            ->put('/inventory/' . $inStock->item_id, [
                'item_name' => 'Scarlet trail runners',
                'category_id' => $category->category_id,
                'size' => 'M',
                'condition' => 'Good',
                'target' => 'Unisex',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('clothing_item', [
            'item_id' => $inStock->item_id,
            'item_name' => 'Scarlet trail runners',
        ]);
    }

    public function test_handout_records_selected_stock_and_changes_its_status(): void
    {
        $user = User::factory()->create();
        $otherAdmin = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_status' => 'in_inventory',
        ]);
        $selectedItem = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'size' => 'M',
            'status' => 'Available',
        ]);
        $unselectedItem = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'size' => 'L',
            'status' => 'Available',
        ]);
        $recipient = Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($user)
            ->from('/distribute')
            ->post('/distribute', [
                'recipient_id' => $recipient->recipient_id,
                'distribution_date' => now()->toDateString(),
                'item_ids' => [(string) $selectedItem->item_id],
                'notes' => 'Winter handout',
            ])
            ->assertRedirect('/distribute');

        $this->assertDatabaseHas('distribution', [
            'recipient_id' => $recipient->recipient_id,
            'item_id' => $selectedItem->item_id,
            'notes' => 'Winter handout',
        ]);
        $this->assertDatabaseHas('clothing_item', [
            'item_id' => $selectedItem->item_id,
            'status' => 'Distributed',
        ]);
        $this->assertDatabaseHas('clothing_item', [
            'item_id' => $unselectedItem->item_id,
            'status' => 'Available',
        ]);
        $distributionNotification = $otherAdmin->notifications()
            ->get()
            ->first(fn ($notification) => $notification->data['title'] === 'Clothing distributed');
        $this->assertNotNull($distributionNotification);
        $this->assertSame(
            'Clothing distributed',
            $distributionNotification->data['title'],
        );

        $this->actingAs($user)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.1.donor.first_name', 'Jamie')
                ->where('items.1.donor.last_name', 'Rivera')
                ->where('items.1.distribution.recipient_name', 'Hope Shelter')
                ->where('items.1.status', 'distributed')
            );
    }

    public function test_unavailable_item_is_not_created_or_recorded_as_a_handout(): void
    {
        $user = User::factory()->create();
        $recipient = Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($user)
            ->from('/distribute')
            ->post('/distribute', [
                'recipient_id' => $recipient->recipient_id,
                'distribution_date' => now()->toDateString(),
                'item_ids' => ['999'],
            ])
            ->assertSessionHasErrors('item_ids.0');

        $this->assertDatabaseCount('clothing_item', 0);
        $this->assertDatabaseCount('distribution', 0);
    }

    public function test_handout_form_shows_registered_recipients_and_available_stock(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_status' => 'in_inventory',
        ]);
        $availableItem = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'White hoodie',
            'size' => 'M',
            'status' => 'Available',
        ]);
        Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($user)
            ->get('/distribute?item_id=' . $availableItem->item_id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Distributions/Index')
                ->has('recipients', 1)
                ->has('availableItems', 1)
                ->where('availableItems.0.label', 'White hoodie · M')
                ->where('availableItems.0.category_id', $category->category_id)
                ->where('availableItems.0.category', 'Jackets')
                ->where('availableItems.0.size', 'M')
                ->where('preselectedItemIds.0', (string) $availableItem->item_id)
                ->where('availableCategories.0.id', $category->category_id)
                ->where('availableCategories.0.name', 'Jackets')
            );
    }

    public function test_handout_only_offers_items_from_donations_that_reached_inventory(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Jackets']);
        $receivedDonation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_status' => 'received',
        ]);
        $inventoryDonation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_status' => 'in_inventory',
        ]);
        $notReadyItem = ClothingItem::create([
            'donation_id' => $receivedDonation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Not ready yet',
            'status' => 'Available',
        ]);
        $readyItem = ClothingItem::create([
            'donation_id' => $inventoryDonation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Ready for handout',
            'status' => 'Available',
        ]);
        $recipient = Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($user)
            ->get('/distribute')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('availableItems', 1)
                ->where('availableItems.0.id', $readyItem->item_id)
            );

        $this->post('/distribute', [
            'recipient_id' => $recipient->recipient_id,
            'distribution_date' => now()->toDateString(),
            'item_ids' => [(string) $notReadyItem->item_id],
        ])->assertSessionHasErrors('item_ids');

        $this->assertDatabaseCount('distribution', 0);
    }

    public function test_inventory_explains_when_available_clothing_is_not_ready_for_handout(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_status' => 'received',
        ]);
        $item = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Blue winter jacket',
            'status' => 'Available',
        ]);

        $this->actingAs($user)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Inventory/Index')
                ->where('items.0.id', $item->item_id)
                ->where('items.0.donation_tracking_status', 'received')
                ->where('items.0.can_distribute', false)
            );

        $this->get('/distribute')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Distributions/Index')
                ->has('availableItems', 0)
            );

        $donation->update(['tracking_status' => 'in_inventory']);

        $this->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Inventory/Index')
                ->where('items.0.can_distribute', true)
            );

        $this->get('/distribute')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Distributions/Index')
                ->has('availableItems', 1)
            );
    }

    public function test_recipient_type_is_saved_for_future_handouts(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/recipients', [
                'organization_name' => 'Rivera Household',
                'recipient_type' => 'Family',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('recipient', [
            'organization_name' => 'Rivera Household',
            'recipient_type' => 'Family',
            'donor_visibility_consented' => false,
        ]);
    }

    public function test_recipient_must_opt_in_before_its_name_is_shared_with_donors(): void
    {
        $user = User::factory()->create();
        $recipient = Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($user)
            ->patch("/recipients/{$recipient->recipient_id}/donor-visibility", [
                'donor_visibility_consented' => true,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('recipient', [
            'recipient_id' => $recipient->recipient_id,
            'donor_visibility_consented' => true,
        ]);
    }
}
