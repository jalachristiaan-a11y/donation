<?php

namespace Tests\Feature\Auth;

use App\Models\Donor;
use App\Models\User;
use App\Notifications\DonorEmailVerificationCodeNotification;
use Illuminate\Auth\Events\Registered;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_donor_can_register_only_with_the_email_on_an_existing_donor_record(): void
    {
        Event::fake([Registered::class]);
        Notification::fake();
        $donor = Donor::create([
            'first_name' => 'Jamie',
            'last_name' => 'Rivera',
            'email' => 'jamie@example.com',
        ]);

        $this->get('/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Auth/Register'));

        $this->post('/register', [
            'email' => 'jamie@example.com',
            'password' => 'StrongPassword123!',
            'password_confirmation' => 'StrongPassword123!',
        ])->assertRedirect(route('donor.verification.notice'));

        $user = User::query()->sole();
        $this->assertSame('donor', $user->role);
        $this->assertSame($donor->donor_id, $user->donor_id);
        $this->assertSame('Jamie Rivera', $user->name);
        $this->assertAuthenticatedAs($user);
        Event::assertDispatched(Registered::class, fn (Registered $event) => $event->user->is($user));
        Notification::assertSentTo($user, DonorEmailVerificationCodeNotification::class);

        $this->get('/my-donations')->assertRedirect(route('donor.verification.notice'));
        $this->get('/dashboard')->assertRedirect(route('donor.verification.notice'));

        $notification = Notification::sent($user, DonorEmailVerificationCodeNotification::class)->first();
        $this->post(route('donor.verification.verify'), ['code' => $notification->code])
            ->assertRedirect(route('donor.portal'));

        $this->get('/my-donations')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Donor/Portal')
                ->has('donations', 0)
            );
        $this->get('/dashboard')->assertRedirect(route('donor.portal'));
    }

    public function test_registration_rejects_an_email_without_a_donor_record(): void
    {
        $this->post('/register', [
            'email' => 'unknown@example.com',
            'password' => 'StrongPassword123!',
            'password_confirmation' => 'StrongPassword123!',
        ])->assertSessionHasErrors('email');

        $this->assertDatabaseCount('users', 0);
    }

    public function test_donor_sign_in_redirects_to_the_donor_portal(): void
    {
        $donor = Donor::create([
            'first_name' => 'Jamie',
            'last_name' => 'Rivera',
            'email' => 'jamie@example.com',
        ]);
        $user = User::factory()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('donor.portal'));

        $this->assertAuthenticatedAs($user);
    }

    public function test_unverified_donor_sign_in_sends_a_code_and_requires_verification(): void
    {
        Notification::fake();
        $donor = Donor::create([
            'first_name' => 'Jamie',
            'last_name' => 'Rivera',
            'email' => 'jamie@example.com',
        ]);
        $user = User::factory()->unverified()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('donor.verification.notice'));

        Notification::assertSentTo($user, DonorEmailVerificationCodeNotification::class);
        $this->get('/my-donations')->assertRedirect(route('donor.verification.notice'));
    }

    public function test_an_invalid_code_does_not_verify_the_donor(): void
    {
        Notification::fake();
        $donor = Donor::create([
            'first_name' => 'Jamie',
            'last_name' => 'Rivera',
            'email' => 'jamie@example.com',
        ]);
        $user = User::factory()->unverified()->create([
            'email' => 'jamie@example.com',
            'role' => 'donor',
            'donor_id' => $donor->donor_id,
        ]);

        $this->actingAs($user)->get(route('donor.verification.notice'));
        $notification = Notification::sent($user, DonorEmailVerificationCodeNotification::class)->first();
        $wrongCode = $notification->code === '000000' ? '000001' : '000000';

        $this->post(route('donor.verification.verify'), ['code' => $wrongCode])
            ->assertSessionHasErrors('code');

        $this->assertFalse($user->fresh()->hasVerifiedEmail());
        $this->get('/my-donations')->assertRedirect(route('donor.verification.notice'));
    }

    public function test_verification_notification_renders_branded_html_and_plain_text_emails(): void
    {
        $user = User::factory()->create(['name' => 'Taylor']);
        $message = (new DonorEmailVerificationCodeNotification('012345'))->toMail($user);

        $html = app('mailer')->render($message->view['html'], $message->viewData);
        $text = app('mailer')->render($message->view['text'], $message->viewData);

        $this->assertStringContainsString('ThreadShare', $html);
        $this->assertStringContainsString('012345', $html);
        $this->assertStringContainsString('Hello, Taylor.', $html);
        $this->assertStringContainsString('10 minutes', $html);
        $this->assertStringContainsString('012345', $text);
        $this->assertStringContainsString('Hello, Taylor.', $text);
    }
}
