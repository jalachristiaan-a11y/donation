<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Donor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DonorTest extends TestCase
{
    use RefreshDatabase;

    public function test_donor_page_displays_saved_donors(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/donors', [
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'email' => 'avery@example.com',
        ]);

        $this->get('/donors')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Donors/Index')
                ->has('donors', 1)
                ->where('donors.0.first_name', 'Avery')
                ->where('donors.0.last_name', 'Taylor')
                ->where('donors.0.is_active', true)
                ->where('activeDonorsCount', 1)
            );
    }

    public function test_donor_can_be_created_with_optional_contact_details(): void
    {
        $this->actingAs(User::factory()->create())
            ->from('/donors')
            ->post('/donors', [
                'first_name' => 'Jordan',
                'last_name' => 'Lee',
                'phone' => '555-0100',
                'email' => 'jordan@example.com',
                'address' => '10 Main Street',
            ])
            ->assertRedirect('/donors');

        $this->assertDatabaseHas('donor', [
            'first_name' => 'Jordan',
            'last_name' => 'Lee',
            'phone' => '555-0100',
            'email' => 'jordan@example.com',
            'address' => '10 Main Street',
        ]);
    }

    public function test_duplicate_donor_email_is_rejected(): void
    {
        $this->actingAs(User::factory()->create())
            ->post('/donors', [
            'first_name' => 'Jordan',
            'last_name' => 'Lee',
            'email' => 'jordan@example.com',
        ]);

        $this->post('/donors', [
            'first_name' => 'Taylor',
            'last_name' => 'Gray',
            'email' => 'jordan@example.com',
        ])
            ->assertSessionHasErrors('email');

        $this->assertDatabaseCount('donor', 1);
    }

    public function test_donor_can_be_deactivated_without_deleting_donation_history_and_reactivated(): void
    {
        $user = User::factory()->create();
        $donor = Donor::create([
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
        ]);
        $donation = $donor->donations()->create([
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
        ]);

        $this->actingAs($user)
            ->patch("/donors/{$donor->donor_id}/status", ['is_active' => false])
            ->assertRedirect();

        $this->assertDatabaseHas('donor', [
            'donor_id' => $donor->donor_id,
            'is_active' => false,
        ]);
        $this->assertDatabaseHas('donation', [
            'donation_id' => $donation->donation_id,
            'donor_id' => $donor->donor_id,
        ]);

        $this->patch("/donors/{$donor->donor_id}/status", ['is_active' => true])
            ->assertRedirect();

        $this->assertDatabaseHas('donor', [
            'donor_id' => $donor->donor_id,
            'is_active' => true,
        ]);
    }

    public function test_inactive_donor_remains_in_directory_but_is_not_counted_as_active(): void
    {
        Donor::create([
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
            'is_active' => false,
        ]);

        $this->actingAs(User::factory()->create())
            ->get('/donors')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Donors/Index')
                ->has('donors', 1)
                ->where('donors.0.is_active', false)
                ->where('activeDonorsCount', 0)
            );
    }

    public function test_guests_are_redirected_to_login_before_accessing_donor_management(): void
    {
        $this->get('/donors')
            ->assertRedirect(route('login'));

        $this->post('/donors', [
            'first_name' => 'Avery',
            'last_name' => 'Taylor',
        ])->assertRedirect(route('login'));

        $this->assertDatabaseCount('donor', 0);
    }
}
