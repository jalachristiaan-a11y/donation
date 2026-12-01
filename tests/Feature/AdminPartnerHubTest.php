<?php

namespace Tests\Feature;

use App\Models\PartnerHub;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPartnerHubTest extends TestCase
{
    use RefreshDatabase;

    public function test_partner_hub_management_is_removed_without_deleting_existing_records(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $hub = PartnerHub::query()->create([
            'name' => 'Northside Collection Hub',
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->get('/admin/partner-hubs')
            ->assertNotFound();

        $this->assertDatabaseHas('partner_hubs', [
            'id' => $hub->id,
            'name' => 'Northside Collection Hub',
            'is_active' => true,
        ]);
    }

    public function test_partner_hub_write_routes_are_removed(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->post('/admin/partner-hubs', [])
            ->assertNotFound();
    }
}
