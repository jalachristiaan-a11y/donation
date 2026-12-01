<?php

namespace Tests\Feature;

use App\Models\Donor;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminViewAsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_choose_active_accounts_without_receiving_password_data(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $staff = User::factory()->create(['role' => 'staff']);
        $donor = Donor::create([
            'first_name' => 'Jamie',
            'last_name' => 'Rivera',
            'email' => 'jamie@example.com',
        ]);
        $donorUser = User::factory()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);
        User::factory()->create([
            'role' => 'staff',
            'is_active' => false,
        ]);

        $this->actingAs($admin)
            ->get('/admin/view-as')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/ViewAs')
                ->has('accounts', 2)
                ->where('accounts.0.id', $donorUser->id)
                ->missing('accounts.0.password')
                ->missing('accounts.0.remember_token')
                ->missing('accounts.1.password')
                ->missing('accounts.1.remember_token')
            );
    }

    public function test_admin_can_preview_staff_read_only_and_return_to_their_own_account(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($admin)
            ->post('/admin/view-as', ['user_id' => $staff->id])
            ->assertRedirect('/dashboard');

        $this->get('/profile')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Profile/Edit')
                ->where('auth.user.id', $staff->id)
                ->where('auth.user.role', 'staff')
                ->where('viewAs.active', true)
                ->where('viewAs.role', 'staff')
                ->missing('auth.user.password')
            );

        $this->patch('/profile', ['name' => 'Changed in preview'])
            ->assertForbidden();
        $this->assertDatabaseHas('users', [
            'id' => $staff->id,
            'name' => $staff->name,
        ]);

        $this->post('/admin/view-as/stop')
            ->assertRedirect('/admin/dashboard');

        $this->get('/admin/view-as')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/ViewAs')
                ->where('auth.user.id', $admin->id)
                ->where('viewAs', null)
            );
    }

    public function test_admin_can_preview_a_donors_own_portal(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $donor = Donor::create([
            'first_name' => 'Jamie',
            'last_name' => 'Rivera',
            'email' => 'jamie@example.com',
        ]);
        $donorUser = User::factory()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
            'email_verified_at' => now(),
        ]);

        $this->actingAs($admin)
            ->post('/admin/view-as', ['user_id' => $donorUser->id])
            ->assertRedirect('/my-donations');

        $this->get('/my-donations')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Donor/Portal')
                ->where('auth.user.id', $donorUser->id)
                ->where('auth.user.role', 'donor')
                ->where('viewAs.active', true)
            );
    }

    public function test_non_admins_cannot_start_or_manage_account_previews(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $target = User::factory()->create(['role' => 'staff']);

        $this->actingAs($staff)
            ->get('/admin/view-as')
            ->assertForbidden();

        $this->post('/admin/view-as', ['user_id' => $target->id])
            ->assertForbidden();
    }

    public function test_admin_cannot_preview_admin_or_inactive_accounts(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $anotherAdmin = User::factory()->create(['role' => 'admin']);
        $inactiveStaff = User::factory()->create([
            'role' => 'staff',
            'is_active' => false,
        ]);

        $this->actingAs($admin)
            ->post('/admin/view-as', ['user_id' => $anotherAdmin->id])
            ->assertNotFound();

        $this->post('/admin/view-as', ['user_id' => $inactiveStaff->id])
            ->assertNotFound();
    }
}
