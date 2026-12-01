<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\ClothingItem;
use App\Models\Distribution;
use App\Models\Donation;
use App\Models\Donor;
use App\Models\Recipient;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WelcomeControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_landing_page_shows_lifetime_impact_and_current_year_report_totals(): void
    {
        $donor = Donor::query()->create([
            'first_name' => 'Jamie',
            'last_name' => 'Rivera',
        ]);
        $category = Category::query()->create(['category_name' => 'Jackets']);
        $recipient = Recipient::query()->create(['organization_name' => 'Community Center']);

        $currentDonation = Donation::query()->create([
            'donor_id' => $donor->donor_id,
            'donation_date' => now()->toDateString(),
        ]);
        $currentItems = collect(range(1, 2))->map(fn () => ClothingItem::query()->create([
            'donation_id' => $currentDonation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Winter jacket',
        ]));

        Distribution::query()->create([
            'recipient_id' => $recipient->recipient_id,
            'item_id' => $currentItems->first()->item_id,
            'distribution_date' => now()->toDateString(),
        ]);

        $previousDonation = Donation::query()->create([
            'donor_id' => $donor->donor_id,
            'donation_date' => now()->subYear()->toDateString(),
        ]);
        ClothingItem::query()->create([
            'donation_id' => $previousDonation->donation_id,
            'category_id' => $category->category_id,
            'item_name' => 'Raincoat',
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->where('impactStats.donations', 2)
                ->where('impactStats.clothing_items', 3)
                ->where('impactStats.distributed_items', 1)
                ->where('impactStats.recipients', 1)
                ->where('impactReport.year', now()->year)
                ->where('impactReport.donations', 1)
                ->where('impactReport.clothing_items', 2)
                ->where('impactReport.distributed_items', 1)
                ->where('impactReport.recipients', 1));
    }

    public function test_impact_report_download_is_public_and_contains_aggregate_data(): void
    {
        $response = $this->get('/impact-report.csv');

        $response
            ->assertOk()
            ->assertDownload('threadshare-impact-report-'.now()->year.'.csv');
        $this->assertStringContainsString(
            '"ThreadShare impact report",'.now()->year,
            $response->streamedContent(),
        );
        $this->assertStringContainsString('"Donations received",0', $response->streamedContent());
    }
}
