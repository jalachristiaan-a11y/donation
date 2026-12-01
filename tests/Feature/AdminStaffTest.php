<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminStaffTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_staff_accounts(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($admin)
            ->get('/admin/staff')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Staff')
                ->has('staffMembers', 1)
                ->where('staffMembers.0.id', $staff->id)
                ->where('staffMembers.0.email', $staff->email)
                ->where('staffMembers.0.is_active', true)
            );
    }

    public function test_admin_can_deactivate_and_reactivate_staff_accounts(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($admin)
            ->patch("/admin/staff/{$staff->id}/status", ['is_active' => false])
            ->assertRedirect('/admin/staff')
            ->assertSessionHas('status', 'Staff account deactivated.');

        $this->assertDatabaseHas('users', ['id' => $staff->id, 'is_active' => false]);

        $this->actingAs($admin)
            ->patch("/admin/staff/{$staff->id}/status", ['is_active' => true])
            ->assertRedirect('/admin/staff')
            ->assertSessionHas('status', 'Staff account activated.');

        $this->assertDatabaseHas('users', ['id' => $staff->id, 'is_active' => true]);
    }

    public function test_admin_cannot_change_status_of_non_staff_accounts(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $anotherAdmin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->patch("/admin/staff/{$anotherAdmin->id}/status", ['is_active' => false])
            ->assertNotFound();

        $this->assertDatabaseHas('users', ['id' => $anotherAdmin->id, 'is_active' => true]);
    }

    public function test_admin_can_create_staff_accounts_but_cannot_assign_another_role(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->post('/admin/staff', [
                'name' => 'New Staff',
                'email' => 'new.staff@example.com',
                'password' => 'StrongPassword123!',
                'password_confirmation' => 'StrongPassword123!',
                'role' => 'admin',
            ])
            ->assertRedirect('/admin/staff');

        $staff = User::query()->where('email', 'new.staff@example.com')->firstOrFail();
        $this->assertSame('staff', $staff->role);
        $this->assertTrue(password_verify('StrongPassword123!', $staff->password));
    }

    public function test_staff_cannot_open_admin_staff_management(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($staff)
            ->get('/admin/staff')
            ->assertForbidden();

        $this->post('/admin/staff', [
            'name' => 'Unauthorized',
            'email' => 'unauthorized@example.com',
            'password' => 'StrongPassword123!',
            'password_confirmation' => 'StrongPassword123!',
        ])->assertForbidden();
    }

    public function test_deactivated_staff_cannot_log_in(): void
    {
        $staff = User::factory()->create([
            'role' => 'staff',
            'password' => 'StrongPassword123!',
            'is_active' => false,
        ]);

        $this->post('/login', [
            'email' => $staff->email,
            'password' => 'StrongPassword123!',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_deactivating_a_signed_in_staff_account_ends_its_session(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $staff->update(['is_active' => false]);

        $this->actingAs($staff)
            ->get('/dashboard')
            ->assertRedirect('/login');

        $this->assertGuest();
    }
}
