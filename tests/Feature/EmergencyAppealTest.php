<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\Donation;
use App\Models\DonationInquiry;
use App\Models\Donor;
use App\Models\EmergencyAppeal;
use App\Models\Recipient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EmergencyAppealTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_page_shows_open_emergency_appeals_only(): void
    {
        $open = $this->createAppeal(['image_url' => 'https://example.com/community-photo.jpg']);
        $this->createAppeal(['status' => 'closed', 'title' => 'Closed case']);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->has('emergencyAppeals', 1)
                ->where('emergencyAppeals.0.id', $open->id)
                ->where('emergencyAppeals.0.title', $open->title)
                ->where('emergencyAppeals.0.image_url', $open->image_url)
            );
    }

    public function test_staff_can_create_edit_close_and_reopen_appeals(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($staff)
            ->get('/emergency-appeals')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('EmergencyAppeals/Index'));

        $this->actingAs($staff)
            ->post('/emergency-appeals', $this->appealData())
            ->assertRedirect('/emergency-appeals');

        $appeal = EmergencyAppeal::query()->sole();

        $this->actingAs($staff)
            ->put("/emergency-appeals/{$appeal->id}", [
                ...$this->appealData(),
                'title' => 'Updated verified need',
                'clothing_needs' => "Adult coats\nShoes",
            ])
            ->assertRedirect('/emergency-appeals');

        $this->actingAs($staff)
            ->patch("/emergency-appeals/{$appeal->id}/status", ['status' => 'closed'])
            ->assertRedirect('/emergency-appeals');

        $this->actingAs($staff)
            ->patch("/emergency-appeals/{$appeal->id}/status", ['status' => 'open'])
            ->assertRedirect('/emergency-appeals');

        $this->assertDatabaseHas('emergency_appeals', [
            'id' => $appeal->id,
            'title' => 'Updated verified need',
            'status' => 'open',
        ]);
        $this->assertDatabaseCount('emergency_appeal_needs', 2);
        $this->assertDatabaseHas('emergency_appeal_needs', [
            'emergency_appeal_id' => $appeal->id,
            'description' => 'Shoes',
            'position' => 1,
        ]);
    }

    public function test_guest_cannot_manage_appeals_and_staff_cannot_publish_invalid_data(): void
    {
        $this->get('/emergency-appeals')->assertRedirect('/login');

        $staff = User::factory()->create(['role' => 'staff']);
        $this->actingAs($staff)
            ->post('/emergency-appeals', [...$this->appealData(), 'image_url' => 'javascript:alert(1)'])
            ->assertSessionHasErrors('image_url');

        $this->assertDatabaseCount('emergency_appeals', 0);
    }

    public function test_staff_can_upload_an_appeal_image_and_public_page_uses_it(): void
    {
        Storage::fake('public');
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($staff)
            ->post('/emergency-appeals', [
                ...$this->appealData(),
                'image_url' => 'https://example.com/remote-photo.jpg',
                'image' => $this->uploadedAppealImage('appeal.png'),
            ])
            ->assertRedirect('/emergency-appeals');

        $appeal = EmergencyAppeal::query()->sole();
        $this->assertNotNull($appeal->image_path);
        $this->assertNull($appeal->image_url);
        Storage::disk('public')->assertExists($appeal->image_path);

        $this->get('/')
            ->assertInertia(fn (Assert $page) => $page
                ->where('emergencyAppeals.0.image_url', Storage::disk('public')->url($appeal->image_path))
            );
    }

    public function test_updating_an_appeal_can_replace_or_remove_its_uploaded_image(): void
    {
        Storage::fake('public');
        $staff = User::factory()->create(['role' => 'staff']);
        $oldImagePath = $this->uploadedAppealImage('old-appeal.png')->store('emergency-appeals', 'public');
        $appeal = $this->createAppeal(['image_path' => $oldImagePath]);

        $this->actingAs($staff)
            ->post("/emergency-appeals/{$appeal->id}", [
                ...$this->appealData(),
                '_method' => 'put',
                'image' => $this->uploadedAppealImage('new-appeal.png'),
            ])
            ->assertRedirect('/emergency-appeals');

        $appeal->refresh();
        $this->assertNotSame($oldImagePath, $appeal->image_path);
        Storage::disk('public')->assertMissing($oldImagePath);
        Storage::disk('public')->assertExists($appeal->image_path);
        $newImagePath = $appeal->image_path;

        $this->actingAs($staff)
            ->post("/emergency-appeals/{$appeal->id}", [
                ...$this->appealData(),
                '_method' => 'put',
            ])
            ->assertRedirect('/emergency-appeals');

        $this->assertSame($newImagePath, $appeal->fresh()->image_path);
        Storage::disk('public')->assertExists($newImagePath);

        $this->actingAs($staff)
            ->post("/emergency-appeals/{$appeal->id}", [
                ...$this->appealData(),
                '_method' => 'put',
                'remove_image' => '1',
            ])
            ->assertRedirect('/emergency-appeals');

        $this->assertNull($appeal->fresh()->image_path);
        Storage::disk('public')->assertMissing($newImagePath);
    }

    public function test_appeal_image_upload_rejects_non_image_files(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($staff)
            ->post('/emergency-appeals', [
                ...$this->appealData(),
                'image' => UploadedFile::fake()->create('appeal.txt', 10, 'text/plain'),
            ])
            ->assertSessionHasErrors('image');

        $this->assertDatabaseCount('emergency_appeals', 0);
    }

    public function test_appeal_card_inquiry_uses_staff_verified_public_details(): void
    {
        $appeal = $this->createAppeal();

        $this->from('/')
            ->post('/donation-inquiries', [
                'first_name' => 'Avery',
                'last_name' => 'Taylor',
                'email' => 'avery@example.com',
                'items_description' => 'Two warm coats',
                'delivery_preference' => 'drop_off',
                'donation_intent' => 'system',
                'emergency_appeal_id' => $appeal->id,
                'recipient_name' => 'Untrusted donor name',
                'recipient_details' => 'Untrusted detail',
            ])
            ->assertRedirect('/')
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('donation_inquiries', [
            'emergency_appeal_id' => $appeal->id,
            'donation_intent' => 'specific_recipient',
            'recipient_name' => $appeal->title,
            'recipient_details' => "{$appeal->public_location}\n{$appeal->summary}\nClothing needed: {$appeal->clothing_needs}",
        ]);
    }

    public function test_closed_appeal_cannot_receive_new_donor_inquiries(): void
    {
        $appeal = $this->createAppeal(['status' => 'closed']);

        $this->from('/')
            ->post('/donation-inquiries', [
                'first_name' => 'Avery',
                'last_name' => 'Taylor',
                'email' => 'avery@example.com',
                'items_description' => 'Two warm coats',
                'delivery_preference' => 'drop_off',
                'donation_intent' => 'specific_recipient',
                'emergency_appeal_id' => $appeal->id,
                'recipient_details' => 'A family affected by a fire.',
            ])
            ->assertSessionHasErrors('emergency_appeal_id');

        $this->assertDatabaseCount('donation_inquiries', 0);
    }

    public function test_donor_can_browse_open_needs_and_send_an_inquiry_for_one(): void
    {
        $donor = Donor::query()->create([
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'email' => 'avery@example.com',
        ]);
        $user = User::factory()->create([
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
            'email_verified_at' => now(),
        ]);
        $open = $this->createAppeal();
        $this->createAppeal(['status' => 'closed', 'title' => 'Closed case']);
        $category = Category::query()->create(['category_name' => 'Coats']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'emergency_appeal_id' => $open->id,
            'tracking_status' => 'in_inventory',
        ]);
        ClothingItem::query()->create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Winter coat',
            'status' => 'Available',
        ]);

        $this->actingAs($user)
            ->get('/my-donations/needs')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Donor/Portal')
                ->where('activeSection', 'needs')
                ->has('communityNeeds', 1)
                ->where('communityNeeds.0.id', $open->id)
                ->where('communityNeeds.0.clothing_needs', $open->clothing_needs)
                ->where('communityNeeds.0.donated_items', 1)
            );

        $this->actingAs($user)
            ->get("/my-donations/items?appeal={$open->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('selectedAppeal.id', $open->id)
                ->where('selectedAppeal.clothing_needs', $open->clothing_needs)
            );

        $this->actingAs($user)
            ->post('/my-donation-inquiries', [
                'items_description' => 'Two warm coats',
                'delivery_preference' => 'drop_off',
                'donation_intent' => 'specific_recipient',
                'emergency_appeal_id' => $open->id,
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('donation_inquiries', [
            'donor_id' => $donor->donor_id,
            'emergency_appeal_id' => $open->id,
            'donation_intent' => 'specific_recipient',
            'recipient_name' => $open->title,
        ]);
    }

    public function test_accepted_appeal_inquiry_is_recorded_to_inventory_and_goal_closes(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $appeal = $this->createAppeal(['target_items' => 2]);
        $inquiry = DonationInquiry::query()->create([
            'donor_name' => 'Avery Taylor',
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'email' => 'avery@example.com',
            'items_description' => 'Two warm coats',
            'delivery_preference' => 'drop_off',
            'donation_intent' => 'specific_recipient',
            'recipient_name' => $appeal->title,
            'recipient_details' => $appeal->summary,
            'emergency_appeal_id' => $appeal->id,
            'status' => 'Accepted',
        ]);
        $category = Category::query()->first();
        if (! $category) {
            $category = Category::query()->create(['category_name' => 'Coats']);
        }

        $this->actingAs($staff)
            ->post('/inventory', [
                'donation_inquiry_id' => $inquiry->id,
                'category_id' => $category->category_id,
                'item_name' => 'Winter coat',
                'inspection_confirmed' => '1',
                'quantity' => 2,
            ])
            ->assertRedirect();

        $donation = Donation::query()->sole();
        $this->assertSame($inquiry->id, $donation->donation_inquiry_id);
        $this->assertSame($appeal->id, $donation->emergency_appeal_id);
        $this->assertSame('Received', $inquiry->fresh()->status);
        $this->assertSame('closed', $appeal->fresh()->status);
        $this->assertDatabaseCount('clothing_item', 2);
    }

    public function test_staff_must_record_appeal_clothing_before_marking_its_inquiry_received(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $appeal = $this->createAppeal();
        $inquiry = DonationInquiry::query()->create([
            'donor_name' => 'Avery Taylor',
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'email' => 'avery@example.com',
            'items_description' => 'Two warm coats',
            'delivery_preference' => 'drop_off',
            'donation_intent' => 'specific_recipient',
            'recipient_name' => $appeal->title,
            'recipient_details' => $appeal->summary,
            'emergency_appeal_id' => $appeal->id,
            'status' => 'Accepted',
        ]);

        $this->actingAs($staff)
            ->patch("/donation-inquiries/{$inquiry->id}", ['status' => 'Received'])
            ->assertSessionHasErrors('status');

        $this->assertSame('Accepted', $inquiry->fresh()->status);
    }

    public function test_distribution_can_be_counted_as_delivery_for_an_emergency_appeal(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $appeal = $this->createAppeal();
        $donor = Donor::query()->create(['first_name' => 'Jamie', 'last_name' => 'Rivera']);
        $category = Category::query()->first()
            ?? Category::query()->create(['category_name' => 'Coats']);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
            'emergency_appeal_id' => $appeal->id,
            'tracking_status' => 'in_inventory',
        ]);
        $item = ClothingItem::query()->create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Warm coat',
            'status' => 'Available',
        ]);
        $recipient = Recipient::query()->create([
            'organization_name' => 'Community Relief Team',
            'recipient_type' => 'Shelter',
        ]);

        $this->actingAs($staff)
            ->post('/distribute', [
                'recipient_id' => $recipient->recipient_id,
                'emergency_appeal_id' => $appeal->id,
                'distribution_date' => now()->toDateString(),
                'item_ids' => [(string) $item->item_id],
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('distribution', [
            'item_id' => $item->item_id,
            'emergency_appeal_id' => $appeal->id,
        ]);
        $this->get('/')
            ->assertInertia(fn (Assert $page) => $page
                ->where('emergencyAppeals.0.distributed_items', 1)
            );
    }

    private function appealData(): array
    {
        return [
            'title' => 'Clothing support after a house fire',
            'public_location' => 'Northside, Springfield',
            'summary' => 'A verified local household needs clothing after a recent fire.',
            'clothing_needs' => "Adult coats\nChildren’s clothing\nShoes",
            'target_items' => 12,
            'image_url' => '',
            'status' => 'open',
        ];
    }

    private function createAppeal(array $overrides = []): EmergencyAppeal
    {
        $data = array_replace($this->appealData(), $overrides);
        $needs = $data['clothing_needs'];
        unset($data['clothing_needs']);

        $appeal = EmergencyAppeal::query()->create($data);
        $appeal->replaceNeeds($needs);

        return $appeal->load('needs');
    }

    private function uploadedAppealImage(string $filename): UploadedFile
    {
        return new UploadedFile(
            resource_path('images/threadshare-logo.png'),
            $filename,
            'image/png',
            UPLOAD_ERR_OK,
            true,
        );
    }
}
