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
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DonorPortalTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_donor_can_only_see_their_own_non_anonymous_donation_journeys(): void
    {
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera', 'email' => 'jamie@example.com']);
        $otherDonor = Donor::create(['first_name' => 'Taylor', 'last_name' => 'Morgan', 'email' => 'taylor@example.com']);
        $user = User::factory()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);
        $visibleDonation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'received',
        ]);
        $otherDonor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'received',
        ]);
        $anonymousDonation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'is_anonymous' => true,
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'received',
        ]);

        $this->actingAs($user)
            ->get('/my-donations')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Donor/Portal')
                ->where('activeSection', 'donate')
                ->has('donations', 1)
                ->where('donations.0.id', $visibleDonation->donation_id)
                ->missing('donations.1')
            );
        $this->assertDatabaseHas('donation', [
            'donation_id' => $anonymousDonation->donation_id,
            'is_anonymous' => true,
        ]);
    }

    public function test_a_donor_can_open_each_separate_portal_destination(): void
    {
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera', 'email' => 'jamie@example.com']);
        $user = User::factory()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);

        foreach ([
            '/my-donations' => 'donate',
            '/my-donations/journey' => 'journey',
            '/my-donations/items' => 'items',
        ] as $path => $section) {
            $this->actingAs($user)
                ->get($path)
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Donor/Portal')
                    ->where('activeSection', $section)
                );
        }
    }

    public function test_donors_cannot_access_administration_routes_and_admins_cannot_access_the_donor_portal(): void
    {
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera', 'email' => 'jamie@example.com']);
        $donorUser = User::factory()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($donorUser)->get('/inventory')->assertForbidden();
        $this->actingAs($admin)->get('/my-donations')->assertForbidden();
        $this->actingAs($admin)->get('/my-donations/journey')->assertForbidden();
        $this->actingAs($admin)->get('/my-donations/items')->assertForbidden();
        $this->actingAs($admin)->get('/dashboard')->assertRedirect(route('admin.dashboard'));
        $this->actingAs($admin)->post('/my-donation-inquiries', [
            'items_description' => 'Winter coats',
            'delivery_preference' => 'drop_off',
        ])->assertForbidden();
    }

    public function test_a_donor_can_submit_an_inquiry_from_their_account_and_only_sees_their_own_inquiries(): void
    {
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $otherDonor = Donor::create(['first_name' => 'Taylor', 'last_name' => 'Morgan']);
        $user = User::factory()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);
        $otherUser = User::factory()->create([
            'email' => 'taylor@example.com',
            'role' => 'donor',
            'donor_id' => $otherDonor->donor_id,
        ]);
        $admin = User::factory()->create(['role' => 'admin']);
        $otherDonorInquiry = DonationInquiry::create([
            'donor_id' => $otherDonor->donor_id,
            'donor_name' => 'Taylor Morgan',
            'first_name' => 'Taylor',
            'last_name' => 'Morgan',
            'items_description' => 'Children’s coats',
            'delivery_preference' => 'pick_up',
            'status' => 'Pending',
        ]);

        $this->actingAs($user)
            ->from('/my-donations')
            ->post('/my-donation-inquiries', [
                'items_description' => 'Two bags of clean shirts and jackets',
                'estimated_quantity' => '20',
                'delivery_preference' => 'drop_off',
                'donation_intent' => 'specific_recipient',
                'recipient_name' => 'The Rivera family',
                'recipient_details' => 'Their home was recently damaged by fire.',
            ])
            ->assertRedirect('/my-donations')
            ->assertSessionHas('success');

        $inquiry = DonationInquiry::query()->where('donor_id', $donor->donor_id)->sole();
        $this->assertSame('Jamie Rivera', $inquiry->donor_name);
        $this->assertSame('Jamie', $inquiry->first_name);
        $this->assertSame('Rivera', $inquiry->last_name);
        $this->assertSame('jamie@example.com', $inquiry->email);
        $this->assertSame('Pending', $inquiry->status);
        $this->assertSame('specific_recipient', $inquiry->donation_intent);
        $this->assertSame('The Rivera family', $inquiry->recipient_name);
        $this->assertDatabaseCount('donation', 0);
        $this->assertDatabaseCount('clothing_item', 0);
        $this->assertSame('New donation inquiry', $admin->notifications()->first()->data['title']);

        $this->get('/my-donations')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('inquiries', 1)
                ->where('inquiries.0.items_description', 'Two bags of clean shirts and jackets')
                ->where('inquiries.0.donation_intent', 'specific_recipient')
                ->where('inquiries.0.recipient_name', 'The Rivera family')
                ->where('inquiries.0.status', 'Pending')
                ->missing('inquiries.1')
            );

        $this->actingAs($otherUser)
            ->get('/my-donations')
            ->assertInertia(fn (Assert $page) => $page
                ->has('inquiries', 1)
                ->where('inquiries.0.id', $otherDonorInquiry->id)
                ->where('inquiries.0.items_description', 'Children’s coats')
            );
    }

    public function test_donor_portal_shows_distributed_items_and_only_shares_consented_recipient_names(): void
    {
        $donor = Donor::create(['first_name' => 'Jamie', 'last_name' => 'Rivera', 'email' => 'jamie@example.com']);
        $user = User::factory()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'tracking_code' => Donation::generateTrackingCode(),
            'tracking_status' => 'dispatched',
        ]);
        $sharedItem = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Blue winter jacket',
            'status' => 'Distributed',
        ]);
        $privateItem = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Red scarf',
            'status' => 'Distributed',
        ]);
        $sharedRecipient = Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
            'donor_visibility_consented' => true,
        ]);
        $privateRecipient = Recipient::create([
            'organization_name' => 'Private Shelter',
            'recipient_type' => 'Shelter',
        ]);
        Distribution::create([
            'recipient_id' => $sharedRecipient->recipient_id,
            'item_id' => $sharedItem->item_id,
            'distribution_date' => now()->toDateString(),
        ]);
        Distribution::create([
            'recipient_id' => $privateRecipient->recipient_id,
            'item_id' => $privateItem->item_id,
            'distribution_date' => now()->toDateString(),
        ]);

        $this->actingAs($user)
            ->get('/my-donations')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('donations.0.items.0.name', 'Blue winter jacket')
                ->where('donations.0.items.0.status_label', 'Distributed')
                ->where('donations.0.items.0.recipient_name', 'Hope Shelter')
                ->where('donations.0.items.1.status_label', 'Distributed')
                ->where('donations.0.items.1.recipient_name', null)
                ->where('donations.0.distributed_item_count', 2)
                ->where('donations.0.distribution_percent', 100)
            );

        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->post("/donation-tracking/{$donation->donation_id}/updates", [
                'status' => 'delivered',
                'message' => 'Delivery confirmed by the community partner.',
            ])
            ->assertRedirect();

        $this->actingAs($user)
            ->get('/my-donations')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('donations.0.tracking_status', 'delivered')
                ->where('donations.0.status_label', 'Delivery confirmed')
                ->where('donations.0.updates.0.label', 'Delivery confirmed')
            );
    }

    public function test_admin_donor_history_includes_items_and_internal_tracking_photos(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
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
            'item_name' => 'Blue winter jacket',
            'status' => 'In Stock',
        ]);
        $recipient = Recipient::create([
            'organization_name' => 'Hope Shelter',
            'recipient_type' => 'Shelter',
        ]);
        Distribution::create([
            'recipient_id' => $recipient->recipient_id,
            'item_id' => $item->item_id,
            'distribution_date' => now()->toDateString(),
        ]);
        $update = $donation->trackingUpdates()->create([
            'status' => 'received',
            'photo_path' => 'donation-tracking/internal.jpg',
            'photo_permission_confirmed' => false,
        ]);

        $this->actingAs($admin)
            ->get("/donors/{$donor->donor_id}/history")
            ->assertOk()
            ->assertJsonPath('donations.0.items.0.name', 'Blue winter jacket')
            ->assertJsonPath('donations.0.items.0.recipient_name', 'Hope Shelter')
            ->assertJsonPath('donations.0.tracking_status', 'received')
            ->assertJsonPath('donations.0.next_status', 'processing_cleaned')
            ->assertJsonPath('donations.0.updates.0.photo_url', Storage::disk('public')->url($update->photo_path))
            ->assertJsonPath('donations.0.updates.0.photo_permission_confirmed', false);
    }
}
