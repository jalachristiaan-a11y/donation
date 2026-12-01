<?php

namespace Tests\Feature;

use App\Models\DonationInquiry;
use App\Models\Donor;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DonationInquiryTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_guest_can_submit_a_donation_inquiry_without_creating_inventory(): void
    {
        $admin = User::factory()->create();
        $staff = User::factory()->create(['role' => 'staff']);

        $this->from('/')
            ->post('/donation-inquiries', [
                'first_name' => 'Avery',
                'last_name' => 'Taylor',
                'email' => 'avery@example.com',
                'phone' => '',
                'items_description' => 'Several clean jackets',
                'estimated_quantity' => '5',
                'delivery_preference' => 'drop_off',
            ])
            ->assertRedirect('/');

        $this->assertDatabaseHas('donation_inquiries', [
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'email' => 'avery@example.com',
            'status' => 'Pending',
            'donation_intent' => 'system',
        ]);
        $this->assertDatabaseCount('donation', 0);
        $this->assertDatabaseCount('clothing_item', 0);
        $this->assertDatabaseCount('notifications', 2);
        $this->assertSame(
            'New donation inquiry',
            $admin->notifications()->first()->data['title'],
        );
        $this->assertSame(
            'New donation inquiry',
            $staff->notifications()->first()->data['title'],
        );
    }

    public function test_a_guest_can_direct_a_donation_to_a_specific_recipient(): void
    {
        $this->from('/')
            ->post('/donation-inquiries', [
                'first_name' => 'Avery',
                'last_name' => 'Taylor',
                'email' => 'avery@example.com',
                'items_description' => 'Several clean jackets',
                'delivery_preference' => 'drop_off',
                'donation_intent' => 'specific_recipient',
                'recipient_name' => 'The Rivera family',
                'recipient_details' => 'Their home was recently damaged by a fire.',
            ])
            ->assertRedirect('/')
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('donation_inquiries', [
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'donation_intent' => 'specific_recipient',
            'recipient_name' => 'The Rivera family',
            'recipient_details' => 'Their home was recently damaged by a fire.',
        ]);
    }

    public function test_specific_recipient_inquiries_can_be_submitted_without_a_known_name(): void
    {
        $this->from('/')
            ->post('/donation-inquiries', [
                'first_name' => 'Avery',
                'last_name' => 'Taylor',
                'email' => 'avery@example.com',
                'items_description' => 'Several clean jackets',
                'delivery_preference' => 'drop_off',
                'donation_intent' => 'specific_recipient',
                'recipient_details' => 'A family whose home was recently damaged by fire.',
            ])
            ->assertRedirect('/')
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('donation_inquiries', [
            'donation_intent' => 'specific_recipient',
            'recipient_name' => null,
            'recipient_details' => 'A family whose home was recently damaged by fire.',
        ]);
    }

    public function test_specific_recipient_inquiries_require_recipient_details(): void
    {
        $this->from('/')
            ->post('/donation-inquiries', [
                'first_name' => 'Avery',
                'last_name' => 'Taylor',
                'email' => 'avery@example.com',
                'items_description' => 'Several clean jackets',
                'delivery_preference' => 'drop_off',
                'donation_intent' => 'specific_recipient',
            ])
            ->assertSessionHasErrors('recipient_details');

        $this->assertDatabaseCount('donation_inquiries', 0);
    }

    public function test_an_inquiry_requires_a_way_to_contact_the_donor(): void
    {
        $this->from('/')
            ->post('/donation-inquiries', [
                'donor_name' => 'Avery Taylor',
                'email' => '',
                'phone' => '',
                'items_description' => 'Several clean jackets',
                'delivery_preference' => 'not_sure',
            ])
            ->assertSessionHasErrors(['email', 'phone']);

        $this->assertDatabaseCount('donation_inquiries', 0);
    }

    public function test_an_inquiry_requires_first_and_last_names_for_non_anonymous_donors(): void
    {
        $this->from('/')
            ->post('/donation-inquiries', [
                'first_name' => 'Avery',
                'email' => 'avery@example.com',
                'items_description' => 'Several clean jackets',
                'delivery_preference' => 'drop_off',
            ])
            ->assertSessionHasErrors('last_name');

        $this->assertDatabaseCount('donation_inquiries', 0);
    }

    public function test_separate_inquiry_names_are_preserved_when_creating_a_donor(): void
    {
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Mary Jane Doe',
            'first_name' => 'Mary Jane',
            'last_name' => 'Doe',
            'email' => 'mary@example.com',
            'items_description' => 'Clean jackets',
            'delivery_preference' => 'drop_off',
            'status' => 'Accepted',
        ]);

        $this->actingAs(User::factory()->create())
            ->post("/donation-inquiries/{$inquiry->id}/donor")
            ->assertRedirect();

        $this->assertDatabaseHas('donor', [
            'first_name' => 'Mary Jane',
            'last_name' => 'Doe',
            'email' => 'mary@example.com',
        ]);
    }

    public function test_an_anonymous_donor_can_optionally_provide_private_contact_details(): void
    {
        $this->from('/')
            ->post('/donation-inquiries', [
                'is_anonymous' => true,
                'donor_name' => 'Private donor name',
                'email' => 'private@example.com',
                'phone' => '5551234567',
                'items_description' => 'Several clean jackets',
                'delivery_preference' => 'drop_off',
            ])
            ->assertRedirect('/');

        $this->assertDatabaseHas('donation_inquiries', [
            'email' => 'private@example.com',
            'phone' => '5551234567',
            'is_anonymous' => true,
            'first_name' => null,
            'last_name' => null,
            'delivery_preference' => 'drop_off',
        ]);
    }

    public function test_an_anonymous_drop_off_inquiry_can_be_submitted_without_contact_details(): void
    {
        $this->from('/')
            ->post('/donation-inquiries', [
                'is_anonymous' => true,
                'items_description' => 'Several clean jackets',
                'delivery_preference' => 'drop_off',
            ])
            ->assertRedirect('/');

        $this->assertDatabaseHas('donation_inquiries', [
            'email' => null,
            'phone' => null,
            'is_anonymous' => true,
            'first_name' => null,
            'last_name' => null,
            'delivery_preference' => 'drop_off',
        ]);
    }

    public function test_anonymous_inquiries_cannot_request_pickup(): void
    {
        $this->from('/')
            ->post('/donation-inquiries', [
                'is_anonymous' => true,
                'items_description' => 'Several clean jackets',
                'delivery_preference' => 'pick_up',
            ])
            ->assertSessionHasErrors('delivery_preference');

        $this->assertDatabaseCount('donation_inquiries', 0);
    }

    public function test_inquiries_are_only_visible_to_authenticated_admins(): void
    {
        $this->get('/donation-inquiries')->assertRedirect(route('login'));

        $this->actingAs(User::factory()->create())
            ->get('/donation-inquiries')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('DonationInquiries/Index')
                ->has('inquiries', 0)
            );
    }

    public function test_an_authenticated_admin_can_update_an_inquiry_status(): void
    {
        $admin = User::factory()->create();
        $otherAdmin = User::factory()->create();
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'email' => 'avery@example.com',
            'items_description' => 'Several clean jackets',
            'delivery_preference' => 'not_sure',
            'status' => 'Pending',
        ]);

        $this->actingAs($admin)
            ->patch("/donation-inquiries/{$inquiry->id}", ['status' => 'Contacted'])
            ->assertRedirect();

        $this->assertDatabaseHas('donation_inquiries', [
            'id' => $inquiry->id,
            'status' => 'Contacted',
        ]);
        $this->assertDatabaseCount('notifications', 1);
        $this->assertCount(0, $admin->notifications);
        $this->assertSame('Inquiry status updated', $otherAdmin->notifications()->first()->data['title']);
    }

    public function test_an_inquiry_can_only_move_forward_through_its_progress(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'email' => 'avery@example.com',
            'items_description' => 'Several clean jackets',
            'delivery_preference' => 'not_sure',
            'status' => 'Pending',
        ]);

        foreach (['Contacted', 'Accepted', 'Received'] as $status) {
            $this->actingAs($staff)
                ->patch("/donation-inquiries/{$inquiry->id}", ['status' => $status])
                ->assertRedirect()
                ->assertSessionHasNoErrors();

            $this->assertSame($status, $inquiry->fresh()->status);
        }

        $this->actingAs($staff)
            ->patch("/donation-inquiries/{$inquiry->id}", ['status' => 'Declined'])
            ->assertSessionHasErrors('status');
        $this->assertSame('Received', $inquiry->fresh()->status);
    }

    public function test_an_inquiry_cannot_move_backward_or_skip_a_progress_stage(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'email' => 'avery@example.com',
            'items_description' => 'Several clean jackets',
            'delivery_preference' => 'not_sure',
            'status' => 'Contacted',
        ]);

        foreach (['Pending', 'Received'] as $status) {
            $this->actingAs($staff)
                ->patch("/donation-inquiries/{$inquiry->id}", ['status' => $status])
                ->assertSessionHasErrors('status');

            $this->assertSame('Contacted', $inquiry->fresh()->status);
        }
    }

    public function test_declining_an_inquiry_is_a_separate_terminal_outcome(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'email' => 'avery@example.com',
            'items_description' => 'Several clean jackets',
            'delivery_preference' => 'not_sure',
            'status' => 'Accepted',
        ]);

        $this->actingAs($staff)
            ->patch("/donation-inquiries/{$inquiry->id}", ['status' => 'Declined'])
            ->assertRedirect()
            ->assertSessionHasNoErrors();
        $this->assertSame('Declined', $inquiry->fresh()->status);

        $this->actingAs($staff)
            ->patch("/donation-inquiries/{$inquiry->id}", ['status' => 'Accepted'])
            ->assertSessionHasErrors('status');
        $this->assertSame('Declined', $inquiry->fresh()->status);
    }

    public function test_staff_can_create_and_link_a_donor_from_an_accepted_inquiry(): void
    {
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'email' => 'avery@example.com',
            'phone' => '555-0100',
            'items_description' => 'Clean jackets',
            'delivery_preference' => 'drop_off',
            'status' => 'Accepted',
        ]);

        $this->actingAs(User::factory()->create())
            ->post("/donation-inquiries/{$inquiry->id}/donor")
            ->assertRedirect()
            ->assertSessionHas('success', 'Donor created and linked to this inquiry.');

        $donor = Donor::query()->sole();
        $this->assertSame('Avery', $donor->first_name);
        $this->assertSame('Taylor', $donor->last_name);
        $this->assertSame('avery@example.com', $donor->email);
        $this->assertSame('555-0100', $donor->phone);
        $this->assertSame($donor->donor_id, $inquiry->fresh()->donor_id);
    }

    public function test_create_donor_reuses_existing_donor_with_matching_email_and_is_idempotent(): void
    {
        $donor = Donor::create([
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'email' => 'avery@example.com',
        ]);
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'email' => 'avery@example.com',
            'phone' => '555-0100',
            'items_description' => 'Clean jackets',
            'delivery_preference' => 'drop_off',
            'status' => 'Accepted',
        ]);
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post("/donation-inquiries/{$inquiry->id}/donor")
            ->assertSessionHas('success', 'Existing donor found and linked to this inquiry.');

        $this->post("/donation-inquiries/{$inquiry->id}/donor")
            ->assertSessionHas('success', 'Existing donor found and linked to this inquiry.');

        $this->assertDatabaseCount('donor', 1);
        $this->assertSame($donor->donor_id, $inquiry->fresh()->donor_id);
    }

    public function test_create_donor_reuses_existing_donor_with_matching_phone(): void
    {
        $donor = Donor::create([
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'phone' => '555-0100',
        ]);
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'phone' => '555-0100',
            'items_description' => 'Clean jackets',
            'delivery_preference' => 'drop_off',
            'status' => 'Accepted',
        ]);

        $this->actingAs(User::factory()->create())
            ->post("/donation-inquiries/{$inquiry->id}/donor")
            ->assertSessionHas('success', 'Existing donor found and linked to this inquiry.');

        $this->assertDatabaseCount('donor', 1);
        $this->assertSame($donor->donor_id, $inquiry->fresh()->donor_id);
    }

    public function test_create_donor_rejects_email_and_phone_matching_different_donors(): void
    {
        Donor::create([
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'email' => 'avery@example.com',
        ]);
        Donor::create([
            'first_name' => 'Jordan',
            'last_name' => 'Lee',
            'phone' => '555-0100',
        ]);
        $inquiry = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'email' => 'avery@example.com',
            'phone' => '555-0100',
            'items_description' => 'Clean jackets',
            'delivery_preference' => 'drop_off',
            'status' => 'Accepted',
        ]);

        $this->actingAs(User::factory()->create())
            ->post("/donation-inquiries/{$inquiry->id}/donor")
            ->assertSessionHasErrors('donor_contact');

        $this->assertDatabaseCount('donor', 2);
        $this->assertNull($inquiry->fresh()->donor_id);
    }

    public function test_anonymous_or_unaccepted_inquiries_cannot_create_donor_records(): void
    {
        $user = User::factory()->create();
        $anonymous = DonationInquiry::create([
            'donor_name' => 'Anonymous donor',
            'is_anonymous' => true,
            'email' => 'private@example.com',
            'items_description' => 'Clean jackets',
            'delivery_preference' => 'drop_off',
            'status' => 'Accepted',
        ]);
        $pending = DonationInquiry::create([
            'donor_name' => 'Avery Taylor',
            'email' => 'avery@example.com',
            'items_description' => 'Clean jackets',
            'delivery_preference' => 'drop_off',
            'status' => 'Pending',
        ]);

        $this->actingAs($user)
            ->post("/donation-inquiries/{$anonymous->id}/donor")
            ->assertStatus(422);
        $this->post("/donation-inquiries/{$pending->id}/donor")
            ->assertStatus(422);

        $this->assertDatabaseCount('donor', 0);
    }
}
