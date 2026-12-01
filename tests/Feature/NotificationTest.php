<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\AdminActivityNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_pages_share_the_notification_unread_count(): void
    {
        $user = User::factory()->create();
        $user->notify(new AdminActivityNotification(
            'New donation inquiry',
            'A donor sent an inquiry.',
            '/donation-inquiries',
        ));

        $this->actingAs($user)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('notificationCenter.unreadCount', 1)
            );
    }

    public function test_staff_can_view_their_notifications_on_a_dedicated_page(): void
    {
        $user = User::factory()->create(['role' => 'staff']);
        $user->notify(new AdminActivityNotification(
            'New donation inquiry',
            'A donor sent an inquiry.',
            '/donation-inquiries',
        ));

        $this->actingAs($user)
            ->get('/notifications')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Notifications/Index')
                ->where('notifications.data.0.title', 'New donation inquiry')
                ->where('notifications.data.0.url', '/donation-inquiries')
                ->where('pagination.total', 1)
            );
    }

    public function test_notifications_page_is_limited_to_staff_and_admin_users(): void
    {
        $this->get('/notifications')->assertRedirect('/login');

        $donor = User::factory()->create(['role' => 'donor']);

        $this->actingAs($donor)
            ->get('/notifications')
            ->assertForbidden();
    }

    public function test_notifications_page_only_shows_the_current_users_notifications_and_paginates(): void
    {
        $user = User::factory()->create(['role' => 'staff']);
        $otherUser = User::factory()->create(['role' => 'staff']);

        for ($index = 1; $index <= 16; $index++) {
            $user->notify(new AdminActivityNotification(
                "Update {$index}",
                'An organization update.',
                '/donation-inquiries',
            ));
        }

        $otherUser->notify(new AdminActivityNotification(
            'Private update',
            'This belongs to another staff member.',
            '/donation-inquiries',
        ));

        $this->actingAs($user)
            ->get('/notifications')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('notifications.data', 15)
                ->where('pagination.current_page', 1)
                ->where('pagination.last_page', 2)
                ->where('pagination.total', 16)
            );

        $this->actingAs($user)
            ->get('/notifications?page=2')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('notifications.data', 1)
                ->has('notifications.data.0.title')
                ->where('pagination.current_page', 2)
                ->where('pagination.total', 16)
            )
            ->assertDontSee('Private update');
    }

    public function test_user_can_mark_their_notification_read_but_not_another_users_notification(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $otherUser->notify(new AdminActivityNotification(
            'New donation inquiry',
            'A donor sent an inquiry.',
            '/donation-inquiries',
        ));
        $notificationId = $otherUser->notifications()->firstOrFail()->id;

        $this->actingAs($user)
            ->patch("/notifications/{$notificationId}/read")
            ->assertNotFound();

        $this->actingAs($otherUser)
            ->patch("/notifications/{$notificationId}/read")
            ->assertRedirect();

        $this->assertNotNull($otherUser->notifications()->firstOrFail()->read_at);
    }

    public function test_user_can_mark_all_notifications_read(): void
    {
        $user = User::factory()->create();
        $user->notify(new AdminActivityNotification(
            'New donation inquiry',
            'A donor sent an inquiry.',
            '/donation-inquiries',
        ));

        $this->actingAs($user)
            ->patch('/notifications/read-all')
            ->assertRedirect();

        $this->assertSame(0, $user->unreadNotifications()->count());
    }

    public function test_user_can_delete_their_notification_and_is_returned_to_an_existing_page(): void
    {
        $user = User::factory()->create(['role' => 'staff']);

        for ($index = 1; $index <= 16; $index++) {
            $user->notify(new AdminActivityNotification(
                "Update {$index}",
                'An organization update.',
                '/donation-inquiries',
            ));
        }

        $notificationId = $user->notifications()->latest()->firstOrFail()->id;

        $this->actingAs($user)
            ->delete("/notifications/{$notificationId}?page=2")
            ->assertRedirect(route('notifications.index', ['page' => 1]));

        $this->assertSame(15, $user->notifications()->count());
        $this->assertDatabaseMissing('notifications', ['id' => $notificationId]);

        $this->actingAs($user)
            ->get('/notifications?page=1')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('pagination.current_page', 1)
                ->where('pagination.total', 15)
            );
    }

    public function test_user_can_delete_all_of_their_notifications_without_deleting_another_users(): void
    {
        $user = User::factory()->create(['role' => 'staff']);
        $otherUser = User::factory()->create(['role' => 'staff']);
        $user->notify(new AdminActivityNotification(
            'First update',
            'An organization update.',
            '/donation-inquiries',
        ));
        $user->notify(new AdminActivityNotification(
            'Second update',
            'Another organization update.',
            '/donation-inquiries',
        ));
        $otherUser->notify(new AdminActivityNotification(
            'Private update',
            'This belongs to another staff member.',
            '/donation-inquiries',
        ));
        $otherNotificationId = $otherUser->notifications()->firstOrFail()->id;

        $this->actingAs($user)
            ->delete('/notifications')
            ->assertRedirect(route('notifications.index'));

        $this->assertSame(0, $user->notifications()->count());
        $this->assertDatabaseHas('notifications', ['id' => $otherNotificationId]);
    }

    public function test_user_can_delete_selected_notifications_without_deleting_unselected_or_another_users_notifications(): void
    {
        $user = User::factory()->create(['role' => 'staff']);
        $otherUser = User::factory()->create(['role' => 'staff']);
        foreach (['First update', 'Second update', 'Keep this update'] as $title) {
            $user->notify(new AdminActivityNotification(
                $title,
                'An organization update.',
                '/donation-inquiries',
            ));
        }
        $otherUser->notify(new AdminActivityNotification(
            'Private update',
            'This belongs to another staff member.',
            '/donation-inquiries',
        ));

        $selectedIds = $user->notifications()
            ->whereIn('data->title', ['First update', 'Second update'])
            ->pluck('id')
            ->all();
        $keptNotificationId = $user->notifications()
            ->where('data->title', 'Keep this update')
            ->value('id');
        $otherNotificationId = $otherUser->notifications()->firstOrFail()->id;

        $this->actingAs($user)
            ->delete('/notifications/selected', ['ids' => $selectedIds])
            ->assertRedirect(route('notifications.index'));

        $this->assertSame(1, $user->notifications()->count());
        $this->assertDatabaseHas('notifications', ['id' => $keptNotificationId]);
        $this->assertDatabaseHas('notifications', ['id' => $otherNotificationId]);
    }

    public function test_selected_delete_rejects_notifications_owned_by_another_user(): void
    {
        $user = User::factory()->create(['role' => 'staff']);
        $otherUser = User::factory()->create(['role' => 'staff']);
        $user->notify(new AdminActivityNotification(
            'My update',
            'An organization update.',
            '/donation-inquiries',
        ));
        $otherUser->notify(new AdminActivityNotification(
            'Private update',
            'This belongs to another staff member.',
            '/donation-inquiries',
        ));

        $myNotificationId = $user->notifications()->firstOrFail()->id;
        $otherNotificationId = $otherUser->notifications()->firstOrFail()->id;

        $this->actingAs($user)
            ->delete('/notifications/selected', ['ids' => [$myNotificationId, $otherNotificationId]])
            ->assertNotFound();

        $this->assertDatabaseHas('notifications', ['id' => $myNotificationId]);
        $this->assertDatabaseHas('notifications', ['id' => $otherNotificationId]);
    }

    public function test_user_cannot_delete_another_users_notification(): void
    {
        $user = User::factory()->create(['role' => 'staff']);
        $otherUser = User::factory()->create(['role' => 'staff']);
        $otherUser->notify(new AdminActivityNotification(
            'Private update',
            'This belongs to another staff member.',
            '/donation-inquiries',
        ));
        $notificationId = $otherUser->notifications()->firstOrFail()->id;

        $this->actingAs($user)
            ->delete("/notifications/{$notificationId}")
            ->assertNotFound();

        $this->assertDatabaseHas('notifications', ['id' => $notificationId]);
    }
}
