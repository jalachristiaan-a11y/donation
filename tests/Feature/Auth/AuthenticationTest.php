<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_screen_can_be_rendered(): void
    {
        $response = $this->get('/login');

        $response->assertStatus(200);
    }

    public function test_application_pages_require_login(): void
    {
        foreach ([
            '/dashboard',
            '/inventory',
            '/donors',
            '/distribute',
            '/recipients',
            '/categories',
            '/donation-inquiries',
            '/profile',
            '/test-db',
        ] as $path) {
            $this->get($path)->assertRedirect(route('login'));
        }

        $this->post('/donors')->assertRedirect(route('login'));
        $this->post('/inventory')->assertRedirect(route('login'));
        $this->post('/recipients')->assertRedirect(route('login'));
        $this->post('/categories')->assertRedirect(route('login'));
        $this->post('/distribute')->assertRedirect(route('login'));
    }

    public function test_users_can_authenticate_using_the_login_screen(): void
    {
        $user = User::factory()->create();

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertAuthenticated();
        $response->assertRedirect(route('admin.dashboard', absolute: false));
    }

    public function test_unverified_admin_must_verify_before_using_management_pages(): void
    {
        $user = User::factory()->unverified()->create();

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('verification.notice'));

        $this->assertAuthenticatedAs($user);

        foreach ([
            '/dashboard',
            '/admin/dashboard',
            '/inventory',
            '/donors',
            '/distribute',
            '/recipients',
            '/categories',
            '/donation-inquiries',
            '/test-db',
        ] as $path) {
            $this->get($path)->assertRedirect(route('verification.notice'));
        }

        $this->get('/profile')->assertOk();
        $this->get('/')->assertOk();
    }

    public function test_users_are_returned_to_the_donation_page_after_logging_in(): void
    {
        $user = User::factory()->create();

        $this->get(route('donors.index'))
            ->assertRedirect(route('login'));

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('donors.index', absolute: false));

        $this->assertAuthenticated();
    }

    public function test_users_can_not_authenticate_with_invalid_password(): void
    {
        $user = User::factory()->create();

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ]);

        $this->assertGuest();
    }

    public function test_users_can_logout(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post('/logout');

        $this->assertGuest();
        $response->assertRedirect(route('login'));
    }
}
