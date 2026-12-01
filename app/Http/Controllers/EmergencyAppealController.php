<?php

namespace App\Http\Controllers;

use App\Models\EmergencyAppeal;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class EmergencyAppealController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('EmergencyAppeals/Index', [
            'appeals' => EmergencyAppeal::query()
                ->with('needs')
                ->withCount(['inquiries', 'donations'])
                ->orderByRaw("CASE WHEN status = 'open' THEN 0 ELSE 1 END")
                ->latest()
                ->get()
                ->map(function (EmergencyAppeal $appeal) {
                    return [
                        ...$appeal->only([
                            'id',
                            'title',
                            'public_location',
                            'summary',
                            'target_items',
                            'image_url',
                            'status',
                        ]),
                        'photo_url' => $appeal->photo_url,
                        'clothing_needs' => $appeal->clothing_needs,
                        'inquiries_count' => $appeal->inquiries_count,
                        'donated_items' => $appeal->donations()
                            ->withCount('clothingItems')
                            ->get()
                            ->sum('clothing_items_count'),
                        'distributed_items' => DB::table('distribution')
                            ->where('emergency_appeal_id', $appeal->id)
                            ->count(),
                    ];
                })
                ->values(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validated($request);
        $needs = $validated['clothing_needs'];
        $image = $validated['image'] ?? null;
        $removeImage = (bool) ($validated['remove_image'] ?? false);
        unset($validated['clothing_needs'], $validated['image'], $validated['remove_image']);

        $imagePath = $this->storeImage($image);
        if ($imagePath) {
            $validated['image_path'] = $imagePath;
            $validated['image_url'] = null;
        } elseif ($removeImage) {
            $validated['image_path'] = null;
            $validated['image_url'] = null;
        }

        try {
            DB::transaction(function () use ($validated, $needs): void {
                $appeal = EmergencyAppeal::query()->create($validated);
                $appeal->replaceNeeds($needs);
            });
        } catch (Throwable $exception) {
            $this->deleteImage($imagePath);
            throw $exception;
        }

        return to_route('emergency-appeals.index')->with('success', 'Emergency appeal created.');
    }

    public function update(Request $request, EmergencyAppeal $emergencyAppeal): RedirectResponse
    {
        $validated = $this->validated($request);
        $needs = $validated['clothing_needs'];
        $image = $validated['image'] ?? null;
        $removeImage = (bool) ($validated['remove_image'] ?? false);
        unset($validated['clothing_needs'], $validated['image'], $validated['remove_image']);

        $previousImagePath = $emergencyAppeal->image_path;
        $imagePath = $this->storeImage($image);
        if ($imagePath) {
            $validated['image_path'] = $imagePath;
            $validated['image_url'] = null;
        } elseif ($removeImage) {
            $validated['image_path'] = null;
            $validated['image_url'] = null;
        } elseif (! empty($validated['image_url'])) {
            $validated['image_path'] = null;
        } else {
            unset($validated['image_path']);
        }

        try {
            DB::transaction(function () use ($emergencyAppeal, $validated, $needs): void {
                $emergencyAppeal->update($validated);
                $emergencyAppeal->replaceNeeds($needs);
            });
        } catch (Throwable $exception) {
            $this->deleteImage($imagePath);
            throw $exception;
        }

        if ($previousImagePath && ($imagePath || $removeImage || ! empty($validated['image_url']))) {
            $this->deleteImage($previousImagePath);
        }

        return to_route('emergency-appeals.index')->with('success', 'Emergency appeal updated.');
    }

    public function updateStatus(Request $request, EmergencyAppeal $emergencyAppeal): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in([EmergencyAppeal::STATUS_OPEN, EmergencyAppeal::STATUS_CLOSED])],
        ]);

        $emergencyAppeal->update($validated);

        return to_route('emergency-appeals.index')->with(
            'success',
            $emergencyAppeal->status === EmergencyAppeal::STATUS_OPEN
                ? 'Emergency appeal reopened.'
                : 'Emergency appeal closed.',
        );
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'public_location' => ['required', 'string', 'max:150'],
            'summary' => ['required', 'string', 'max:2000'],
            'clothing_needs' => ['required', 'string', 'max:2000'],
            'target_items' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'image_url' => ['nullable', 'url:https', 'max:2048'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'remove_image' => ['nullable', 'boolean'],
            'status' => ['required', Rule::in([EmergencyAppeal::STATUS_OPEN, EmergencyAppeal::STATUS_CLOSED])],
        ]);
    }

    private function storeImage(?UploadedFile $image): ?string
    {
        $path = $image?->store('emergency-appeals', 'public');
        if ($image && ! $path) {
            throw new \RuntimeException('The appeal image could not be saved.');
        }

        return $path;
    }

    private function deleteImage(?string $path): void
    {
        if ($path && ! Storage::disk('public')->delete($path)) {
            Log::warning('An emergency appeal image could not be removed from public storage.', [
                'path' => $path,
            ]);
        }
    }
}
