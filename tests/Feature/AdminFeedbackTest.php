<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\Distribution;
use App\Models\DistributionFeedback;
use App\Models\Donation;
use App\Models\Donor;
use App\Models\Recipient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminFeedbackTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_feedback_page_is_separate_and_lists_distributions_and_responses(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $distribution = $this->createDistribution();
        $feedback = DistributionFeedback::query()->create([
            'distribution_id' => $distribution->distribution_id,
            'recorded_by' => $admin->id,
            'rating' => 4,
            'comments' => 'The clothing was helpful and in good condition.',
        ]);

        $this->actingAs($admin)
            ->get('/admin/feedback')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Feedback')
                ->has('feedback', 1)
                ->where('feedback.0.id', $feedback->id)
                ->where('feedback.0.rating', 4)
                ->where('feedback.0.comments', 'The clothing was helpful and in good condition.')
                ->has('distributions', 1)
            );
    }

    public function test_admin_can_record_feedback_for_a_distribution(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $distribution = $this->createDistribution();

        $this->actingAs($admin)
            ->post('/admin/feedback', [
                'distribution_id' => $distribution->distribution_id,
                'rating' => 5,
                'comments' => 'The recipient appreciated the winter coat.',
            ])
            ->assertRedirect('/admin/feedback');

        $this->assertDatabaseHas('distribution_feedback', [
            'distribution_id' => $distribution->distribution_id,
            'recorded_by' => $admin->id,
            'rating' => 5,
            'comments' => 'The recipient appreciated the winter coat.',
        ]);
    }

    public function test_staff_cannot_view_or_submit_admin_feedback(): void
    {
        $staff = User::factory()->create(['role' => 'staff']);
        $distribution = $this->createDistribution();

        $this->actingAs($staff)
            ->get('/admin/feedback')
            ->assertForbidden();

        $this->post('/admin/feedback', [
            'distribution_id' => $distribution->distribution_id,
            'rating' => 5,
            'comments' => 'Unauthorized feedback.',
        ])->assertForbidden();
    }

    private function createDistribution(): Distribution
    {
        $donor = Donor::create([
            'first_name' => 'Alex',
            'last_name' => 'Rivera',
            'is_active' => true,
        ]);
        $category = Category::create(['category_name' => 'Jackets']);
        $donation = Donation::create([
            'donor_id' => $donor->donor_id,
            'donation_date' => now()->toDateString(),
            'status' => 'Received',
        ]);
        $item = ClothingItem::create([
            'donation_id' => $donation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Winter jacket',
            'status' => 'Distributed',
        ]);
        $recipient = Recipient::create(['organization_name' => 'Community Shelter']);

        return Distribution::create([
            'recipient_id' => $recipient->recipient_id,
            'item_id' => $item->item_id,
            'distribution_date' => now()->toDateString(),
        ]);
    }
}
