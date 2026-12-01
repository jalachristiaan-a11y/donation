<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\Donation;
use App\Models\Donor;
use App\Models\Distribution;
use App\Models\Recipient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DonationTrackingTest extends TestCase
{
    use RefreshDatabase;

    public function test_inventory_intake_generates_a_tracking_code_for_the_donor_receipt(): void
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
                'inspection_confirmed' => true,
                'quantity' => 1,
            ])
            ->assertRedirect('/inventory')
            ->assertSessionHas('tracking_code');

        $donation = Donation::query()->firstOrFail();
        $this->assertMatchesRegularExpression('/^TS-[A-Z0-9]{4}-[A-Z0-9]{4}$/', $donation->tracking_code);
        $this->assertSame('received', $donation->tracking_status);
        $this->assertDatabaseHas('clothing_item', [
            'donation_id' => $donation->donation_id,
            'status' => 'Available',
        ]);
        $this->assertDatabaseHas('donation_tracking_updates', [
            'donation_id' => $donation->donation_id,
            'status' => 'received',
        ]);

        $this->actingAs($user)
            ->get('/donation-tracking')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tracking/Manage')
                ->where('donations.0.tracking_code', $donation->tracking_code)
                ->where('donations.0.status_label', 'Received')
            );
    }

    public function test_public_tracking_lookup_shows_timeline_without_donor_or_recipient_identity(): void
    {
        $donor = Donor::create(['first_name' => 'Private', 'last_name' => 'Donor']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'received',
        ]);
        $donation->trackingUpdates()->create([
            'status' => 'received',
            'message' => 'Donation received.',
        ]);

        $this->get('/track')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tracking/Public')
                ->where('searched', false)
                ->where('donation', null)
            );

        $this->post('/track', ['tracking_code' => strtolower($donation->tracking_code)])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tracking/Public')
                ->where('searched', true)
                ->where('donation.tracking_code', $donation->tracking_code)
                ->where('donation.tracking_status', 'received')
                ->where('donation.timeline.0.label', 'Received')
                ->missing('donation.donor')
                ->missing('donation.recipient')
            );
    }

    public function test_public_tracking_does_not_find_an_unknown_code(): void
    {
        $this->post('/track', ['tracking_code' => 'TS-NOTF-OUND1'])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tracking/Public')
                ->where('searched', true)
                ->where('donation', null)
            );
    }

    public function test_tracking_photo_requires_permission_and_is_only_published_after_confirmation(): void
    {
        Storage::fake('public');
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'received',
        ]);
        $photo = UploadedFile::fake()->create('clothing.jpg', 10, 'image/jpeg');

        $this->actingAs($user)
            ->post("/donation-tracking/{$donation->donation_id}/updates", [
                'status' => 'processing_cleaned',
                'photo' => $photo,
            ])
            ->assertSessionHasErrors('photo_permission_confirmed');
        $this->assertDatabaseCount('donation_tracking_updates', 0);

        $this->post("/donation-tracking/{$donation->donation_id}/updates", [
            'status' => 'processing_cleaned',
            'photo' => UploadedFile::fake()->create('clothing.jpg', 10, 'image/jpeg'),
            'photo_permission_confirmed' => true,
        ])->assertRedirect();

        $update = $donation->trackingUpdates()->where('status', 'processing_cleaned')->firstOrFail();
        $this->assertTrue($update->photo_permission_confirmed);
        Storage::disk('public')->assertExists($update->photo_path);

        $this->post('/track', ['tracking_code' => $donation->tracking_code])
            ->assertInertia(fn (Assert $page) => $page
                ->where('donation.timeline.0.photo_url', Storage::disk('public')->url($update->photo_path))
            );
    }

    public function test_tracking_update_can_be_posted_without_a_photo_or_photo_permission(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'received',
        ]);

        $this->actingAs($user)
            ->post("/donation-tracking/{$donation->donation_id}/updates", [
                'status' => 'processing_cleaned',
                'photo_permission_confirmed' => false,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $update = $donation->trackingUpdates()->where('status', 'processing_cleaned')->firstOrFail();
        $this->assertNull($update->photo_path);
        $this->assertFalse($update->photo_permission_confirmed);
    }

    public function test_staff_can_advance_a_donation_journey_sequentially_and_dispatch_requires_all_items_distributed(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'received',
        ]);
        $item = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'status' => 'In Stock',
        ]);

        $this->actingAs($user)
            ->post("/donation-tracking/{$donation->donation_id}/updates", [
                'status' => 'in_inventory',
            ])
            ->assertSessionHasErrors('status');

        $this->post("/donation-tracking/{$donation->donation_id}/updates", [
            'status' => 'processing_cleaned',
            'message' => 'Items inspected and prepared.',
        ])->assertRedirect();

        $this->post("/donation-tracking/{$donation->donation_id}/updates", [
            'status' => 'in_inventory',
        ])->assertSessionHasErrors('status');

        $this->post("/donation-tracking/{$donation->donation_id}/updates", [
            'status' => 'packaged',
            'message' => 'Items packed for distribution.',
        ])->assertRedirect();

        $this->post("/donation-tracking/{$donation->donation_id}/updates", [
            'status' => 'in_inventory',
        ])->assertRedirect();

        $this->post("/donation-tracking/{$donation->donation_id}/updates", [
            'status' => 'dispatched',
        ])->assertSessionHasErrors('status');

        $item->update(['status' => 'Distributed']);
        $recipient = Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
        ]);
        Distribution::create([
            'recipient_id' => $recipient->recipient_id,
            'item_id' => $item->item_id,
            'distribution_date' => now()->toDateString(),
        ]);
        $this->post("/donation-tracking/{$donation->donation_id}/updates", [
            'status' => 'dispatched',
        ])->assertRedirect();
        $this->post("/donation-tracking/{$donation->donation_id}/updates", [
            'status' => 'delivered',
            'message' => 'Items delivered to a community shelter.',
        ])->assertRedirect();

        $this->assertSame('delivered', $donation->fresh()->tracking_status);
        $this->assertDatabaseCount('donation_tracking_updates', 5);
    }

    public function test_distribution_marks_an_inventory_ready_donation_as_dispatched_once_all_items_are_handed_out(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'in_inventory',
        ]);
        $item = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'status' => 'In Stock',
        ]);
        $recipient = Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($user)
            ->post('/distribute', [
                'recipient_id' => $recipient->recipient_id,
                'distribution_date' => now()->toDateString(),
                'item_ids' => [(string) $item->item_id],
            ])
            ->assertRedirect();

        $this->assertSame('dispatched', $donation->fresh()->tracking_status);
        $this->assertDatabaseHas('donation_tracking_updates', [
            'donation_id' => $donation->donation_id,
            'status' => 'dispatched',
        ]);
    }

    public function test_partial_handouts_update_item_progress_without_completing_the_donation_journey(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'in_inventory',
        ]);
        $distributedItem = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'status' => 'Available',
        ]);
        $remainingItem = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'status' => 'Available',
        ]);
        $recipient = Recipient::create([
            'organization_name' => 'Private Shelter',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($user)
            ->post('/distribute', [
                'recipient_id' => $recipient->recipient_id,
                'distribution_date' => now()->toDateString(),
                'item_ids' => [(string) $distributedItem->item_id],
            ])
            ->assertRedirect();

        $this->assertSame('in_inventory', $donation->fresh()->tracking_status);
        $this->assertSame('Distributed', $distributedItem->fresh()->status);
        $this->assertSame('Available', $remainingItem->fresh()->status);
        $this->assertDatabaseMissing('donation_tracking_updates', [
            'donation_id' => $donation->donation_id,
            'status' => 'dispatched',
        ]);

        $this->get('/donation-tracking')
            ->assertInertia(fn (Assert $page) => $page
                ->where('donations.0.item_count', 2)
                ->where('donations.0.distributed_item_count', 1)
                ->where('donations.0.distribution_percent', 50)
                ->where('donations.0.tracking_status', 'in_inventory')
            );

        $this->post('/track', ['tracking_code' => $donation->tracking_code])
            ->assertInertia(fn (Assert $page) => $page
                ->where('donation.item_count', 2)
                ->where('donation.distributed_item_count', 1)
                ->where('donation.distribution_percent', 50)
                ->missing('donation.recipient')
            );

        $this->post('/distribute', [
            'recipient_id' => $recipient->recipient_id,
            'distribution_date' => now()->toDateString(),
            'item_ids' => [(string) $remainingItem->item_id],
        ])->assertRedirect();

        $this->assertSame('dispatched', $donation->fresh()->tracking_status);
        $this->assertDatabaseHas('donation_tracking_updates', [
            'donation_id' => $donation->donation_id,
            'status' => 'dispatched',
        ]);
    }
}
