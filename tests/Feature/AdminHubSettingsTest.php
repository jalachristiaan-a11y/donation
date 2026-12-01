<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminHubSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_multi_valued_and_duplicate_legacy_columns_are_normalized(): void
    {
        $this->assertFalse(Schema::hasColumn('hub_settings', 'accepted_clothing_types'));
        $this->assertFalse(Schema::hasColumn('partner_hubs', 'accepted_clothing_types'));
        $this->assertFalse(Schema::hasColumn('emergency_appeals', 'clothing_needs'));
        $this->assertFalse(Schema::hasColumn('donation_inquiries', 'donor_name'));
        $this->assertFalse(Schema::hasTable('categories'));
        $this->assertFalse(Schema::hasTable('clothing_items'));
        $this->assertTrue(Schema::hasTable('hub_setting_clothing_types'));
        $this->assertTrue(Schema::hasTable('partner_hub_clothing_types'));
        $this->assertTrue(Schema::hasTable('emergency_appeal_needs'));
    }

    public function test_admin_can_view_organization_settings_and_save_them(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->get('/admin/organization-settings')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/OrganizationSettings')
                ->where('settings.hub_name', 'ThreadShare')
                ->has('clothingTypes', 7)
            );

        $this->actingAs($admin)
            ->put('/admin/organization-settings', [
                'hub_name' => 'Northside Clothing Hub',
                'contact_email' => 'northside@example.com',
                'contact_phone' => '555-0101',
                'address' => '12 Community Road',
                'operating_hours' => 'Monday to Friday, 9 AM to 5 PM',
                'accepted_clothing_types' => ['Tops', 'Coats and jackets'],
                'pickup_available' => true,
                'service_area' => 'Northside and nearby neighborhoods',
                'notify_email' => false,
                'notify_in_app' => true,
            ])
            ->assertRedirect('/admin/organization-settings')
            ->assertSessionHas('status', 'Organization settings saved.');

        $this->assertDatabaseHas('hub_settings', [
            'id' => 1,
            'hub_name' => 'Northside Clothing Hub',
            'contact_email' => 'northside@example.com',
            'pickup_available' => true,
            'notify_email' => false,
            'notify_in_app' => true,
        ]);
        $this->assertDatabaseCount('hub_settings', 1);
        $this->assertDatabaseCount('hub_setting_clothing_types', 2);
        $this->assertSame(
            ['Tops', 'Coats and jackets'],
            \DB::table('hub_setting_clothing_types')
                ->join('clothing_types', 'clothing_types.id', '=', 'hub_setting_clothing_types.clothing_type_id')
                ->where('hub_setting_id', 1)
                ->orderBy('position')
                ->pluck('name')
                ->all(),
        );
    }

    public function test_staff_cannot_access_admin_hub_settings(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);

        $this->actingAs($staff)
            ->get('/admin/organization-settings')
            ->assertForbidden();

        $this->actingAs($staff)
            ->put('/admin/organization-settings', [])
            ->assertForbidden();
    }

    public function test_hub_settings_reject_invalid_clothing_types(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->put('/admin/organization-settings', [
                'hub_name' => 'ThreadShare',
                'accepted_clothing_types' => ['Furniture'],
                'pickup_available' => false,
                'notify_email' => true,
                'notify_in_app' => true,
            ])
            ->assertSessionHasErrors('accepted_clothing_types.0');

        $this->assertDatabaseCount('hub_settings', 0);
    }
}
