<?php

namespace App\Http\Controllers;

use App\Models\ClothingType;
use App\Models\HubSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class AdminHubSettingsController extends Controller
{
    private const CLOTHING_TYPES = [
        'Tops',
        'Pants and bottoms',
        'Coats and jackets',
        'Dresses and skirts',
        'Children’s clothing',
        'Shoes',
        'Accessories',
    ];

    public function index(): Response
    {
        $settings = $this->settings();
        $settings->load('acceptedClothingTypes');
        $settingsData = $settings->only([
            'hub_name',
            'contact_email',
            'contact_phone',
            'address',
            'operating_hours',
            'pickup_available',
            'service_area',
            'notify_email',
            'notify_in_app',
        ]);
        $settingsData['accepted_clothing_types'] = $settings->acceptedClothingTypes
            ->pluck('name')
            ->all();

        return Inertia::render('Admin/OrganizationSettings', [
            'settings' => $settingsData,
            'clothingTypes' => self::CLOTHING_TYPES,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'hub_name' => ['required', 'string', 'max:150'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'contact_phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:2000'],
            'operating_hours' => ['nullable', 'string', 'max:2000'],
            'accepted_clothing_types' => ['present', 'array', 'max:20'],
            'accepted_clothing_types.*' => ['required', 'string', 'distinct', 'in:'.implode(',', self::CLOTHING_TYPES)],
            'pickup_available' => ['required', 'boolean'],
            'service_area' => ['nullable', 'string', 'max:2000'],
            'notify_email' => ['required', 'boolean'],
            'notify_in_app' => ['required', 'boolean'],
        ]);

        $acceptedClothingTypes = $validated['accepted_clothing_types'];
        unset($validated['accepted_clothing_types']);

        DB::transaction(function () use ($validated, $acceptedClothingTypes): void {
            $settings = $this->settings();
            $settings->update($validated);

            $typeIds = ClothingType::query()
                ->whereIn('name', $acceptedClothingTypes)
                ->pluck('id', 'name');
            $sync = [];
            foreach ($acceptedClothingTypes as $position => $name) {
                $typeId = $typeIds->get($name);
                if ($typeId === null) {
                    throw new RuntimeException("Configured clothing type '{$name}' is missing from the lookup table.");
                }

                $sync[$typeId] = ['position' => $position];
            }

            $settings->acceptedClothingTypes()->sync($sync);
        });

        return to_route('admin.organization-settings.index')->with('status', 'Organization settings saved.');
    }

    private function settings(): HubSetting
    {
        return HubSetting::query()->firstOrCreate(
            ['id' => 1],
            [
                'id' => 1,
                'hub_name' => 'ThreadShare',
                'pickup_available' => false,
                'notify_email' => true,
                'notify_in_app' => true,
            ],
        );
    }
}
