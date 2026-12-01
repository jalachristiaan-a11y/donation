<?php

namespace App\Http\Controllers;

use App\Models\DonationInquiry;
use App\Models\Donor;
use App\Models\EmergencyAppeal;
use App\Models\User;
use App\Notifications\AdminActivityNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class DonationInquiryController extends Controller
{
    public function index()
    {
        return Inertia::render('DonationInquiries/Index', [
            'inquiries' => DonationInquiry::query()
                ->with('emergencyAppeal')
                ->latest()
                ->get()
                ->map(fn ($inquiry) => [
                    'id' => $inquiry->id,
                    'donor_id' => $inquiry->donor_id,
                    'donor_name' => $inquiry->donor_name,
                    'first_name' => $inquiry->first_name,
                    'last_name' => $inquiry->last_name,
                    'is_anonymous' => $inquiry->is_anonymous,
                    'email' => $inquiry->email,
                    'phone' => $inquiry->phone,
                    'items_description' => $inquiry->items_description,
                    'donation_intent' => $inquiry->donation_intent,
                    'recipient_name' => $inquiry->recipient_name,
                    'recipient_details' => $inquiry->recipient_details,
                    'estimated_quantity' => $inquiry->estimated_quantity,
                    'delivery_preference' => $inquiry->delivery_preference,
                    'emergency_appeal_id' => $inquiry->emergency_appeal_id,
                    'emergency_appeal_title' => $inquiry->emergencyAppeal?->title,
                    'status' => $inquiry->status,
                    'created_at' => $inquiry->created_at->format('M j, Y g:i A'),
                ])
                ->all(),
        ]);
    }

    public function store(Request $request)
    {
        $isAnonymous = $request->boolean('is_anonymous');
        $donationIntent = $request->input('donation_intent', 'system');
        $validated = $request->validate([
            'is_anonymous' => ['sometimes', 'boolean'],
            'first_name' => [
                Rule::requiredIf(! $isAnonymous && ! $request->filled('donor_name')),
                'nullable',
                'string',
                'max:50',
            ],
            'last_name' => [
                Rule::requiredIf(! $isAnonymous && ! $request->filled('donor_name')),
                'nullable',
                'string',
                'max:50',
            ],
            'donor_name' => ['nullable', 'string', 'max:100'],
            'email' => [
                'nullable',
                Rule::requiredIf(! $isAnonymous && ! $request->filled('phone')),
                'email',
                'max:255',
            ],
            'phone' => [
                'nullable',
                Rule::requiredIf(! $isAnonymous && ! $request->filled('email')),
                'string',
                'max:30',
            ],
            'items_description' => ['required', 'string', 'max:2000'],
            'estimated_quantity' => ['nullable', 'integer', 'min:1', 'max:5000'],
            'donation_intent' => ['sometimes', Rule::in(['system', 'specific_recipient'])],
            'emergency_appeal_id' => [
                'nullable',
                'integer',
                Rule::exists('emergency_appeals', 'id')->where('status', 'open'),
            ],
            'recipient_name' => [
                'nullable',
                'string',
                'max:150',
            ],
            'recipient_details' => [
                Rule::requiredIf($donationIntent === 'specific_recipient' && ! $request->filled('emergency_appeal_id')),
                'nullable',
                'string',
                'max:2000',
            ],
            'delivery_preference' => [
                'required',
                Rule::in($isAnonymous ? ['drop_off'] : ['drop_off', 'pick_up', 'not_sure']),
            ],
        ]);

        if ($isAnonymous) {
            $nameParts = [null, null];
        } elseif (isset($validated['first_name'], $validated['last_name'])) {
            $nameParts = [trim($validated['first_name']), trim($validated['last_name'])];
        } else {
            $nameParts = preg_split('/\s+/', trim($validated['donor_name']), 2) ?: [];
            $nameParts = [$nameParts[0] ?? '', $nameParts[1] ?? ''];
        }
        unset($validated['donor_name']);

        $inquiry = DonationInquiry::create([
            ...$validated,
            'first_name' => $nameParts[0],
            'last_name' => $nameParts[1],
            'email' => $validated['email'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'is_anonymous' => $isAnonymous,
            'donation_intent' => ! empty($validated['emergency_appeal_id']) ? 'specific_recipient' : $donationIntent,
            'recipient_name' => ! empty($validated['emergency_appeal_id'])
                ? EmergencyAppeal::query()->findOrFail($validated['emergency_appeal_id'])->title
                : ($donationIntent === 'specific_recipient' ? ($validated['recipient_name'] ?? null) : null),
            'recipient_details' => ! empty($validated['emergency_appeal_id'])
                ? $this->appealDetails($validated['emergency_appeal_id'])
                : ($donationIntent === 'specific_recipient' ? $validated['recipient_details'] : null),
            'emergency_appeal_id' => $validated['emergency_appeal_id'] ?? null,
            'status' => 'Pending',
        ]);

        Notification::send(
            User::query()->whereIn('role', ['admin', 'staff'])->get(),
            new AdminActivityNotification(
                'New donation inquiry',
                $inquiry->is_anonymous
                    ? 'An anonymous donor sent a donation inquiry.'
                    : "{$inquiry->donor_name} sent a donation inquiry.",
                '/donation-inquiries',
            ),
        );

        return back()->with('success', 'Thank you! Your donation inquiry was sent. We will contact you to discuss the next steps.');
    }

    public function storeForDonor(Request $request)
    {
        $donationIntent = $request->input('donation_intent', 'system');
        $validated = $request->validate([
            'items_description' => ['required', 'string', 'max:2000'],
            'estimated_quantity' => ['nullable', 'integer', 'min:1', 'max:5000'],
            'donation_intent' => ['sometimes', Rule::in(['system', 'specific_recipient'])],
            'emergency_appeal_id' => [
                'nullable',
                'integer',
                Rule::exists('emergency_appeals', 'id')->where('status', 'open'),
            ],
            'recipient_name' => [
                'nullable',
                'string',
                'max:150',
            ],
            'recipient_details' => [
                Rule::requiredIf($donationIntent === 'specific_recipient' && ! $request->filled('emergency_appeal_id')),
                'nullable',
                'string',
                'max:2000',
            ],
            'delivery_preference' => ['required', Rule::in(['drop_off', 'pick_up', 'not_sure'])],
        ]);

        $user = $request->user();
        $donor = $user->donor;
        abort_if(! $donor, 403, 'Your account is not linked to a donor profile.');

        $inquiry = DonationInquiry::create([
            'donor_id' => $donor->donor_id,
            'first_name' => $donor->first_name,
            'last_name' => $donor->last_name,
            'is_anonymous' => false,
            'email' => $donor->email ?: $user->email,
            'phone' => $donor->phone,
            'items_description' => $validated['items_description'],
            'estimated_quantity' => $validated['estimated_quantity'] ?? null,
            'delivery_preference' => $validated['delivery_preference'],
            'donation_intent' => ! empty($validated['emergency_appeal_id']) ? 'specific_recipient' : $donationIntent,
            'recipient_name' => ! empty($validated['emergency_appeal_id'])
                ? EmergencyAppeal::query()->findOrFail($validated['emergency_appeal_id'])->title
                : ($donationIntent === 'specific_recipient' ? ($validated['recipient_name'] ?? null) : null),
            'recipient_details' => ! empty($validated['emergency_appeal_id'])
                ? $this->appealDetails($validated['emergency_appeal_id'])
                : ($donationIntent === 'specific_recipient' ? $validated['recipient_details'] : null),
            'emergency_appeal_id' => $validated['emergency_appeal_id'] ?? null,
            'status' => 'Pending',
        ]);

        Notification::send(
            User::query()->whereIn('role', ['admin', 'staff'])->get(),
            new AdminActivityNotification(
                'New donation inquiry',
                "{$inquiry->donor_name} sent a donation inquiry from their donor account.",
                '/donation-inquiries',
            ),
        );

        return back()->with('success', 'Your donation inquiry was sent to the team. Items are not added to inventory until staff records them.');
    }

    public function update(Request $request, DonationInquiry $donationInquiry)
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in([
                DonationInquiry::STATUS_PENDING,
                DonationInquiry::STATUS_CONTACTED,
                DonationInquiry::STATUS_ACCEPTED,
                DonationInquiry::STATUS_DECLINED,
                DonationInquiry::STATUS_RECEIVED,
            ])],
        ]);

        $previousStatus = null;
        DB::transaction(function () use ($donationInquiry, $validated, &$previousStatus) {
            $lockedInquiry = DonationInquiry::query()->lockForUpdate()->findOrFail($donationInquiry->id);
            $newStatus = $validated['status'];

            if ($lockedInquiry->status === $newStatus) {
                return;
            }

            if (! $lockedInquiry->canTransitionTo($newStatus)) {
                throw ValidationException::withMessages([
                    'status' => "An inquiry cannot move from {$lockedInquiry->status} to {$newStatus}.",
                ]);
            }

            if (
                $newStatus === DonationInquiry::STATUS_RECEIVED
                && $lockedInquiry->emergency_appeal_id
                && ! $lockedInquiry->donation()->exists()
            ) {
                throw ValidationException::withMessages([
                    'status' => 'Record the received clothing in Inventory before completing this emergency appeal inquiry.',
                ]);
            }

            $previousStatus = $lockedInquiry->status;
            $lockedInquiry->update(['status' => $newStatus]);
        });

        if ($previousStatus !== null) {
            Notification::send(
                User::query()->whereIn('role', ['admin', 'staff'])->whereKeyNot($request->user()->getKey())->get(),
                new AdminActivityNotification(
                    'Inquiry status updated',
                    "{$donationInquiry->donor_name}'s inquiry is now {$validated['status']}.",
                    '/donation-inquiries',
                ),
            );
        }

        return back()->with('success', $previousStatus === null
            ? 'The inquiry already has that status.'
            : 'Inquiry status updated.');
    }

    public function createDonor(DonationInquiry $donationInquiry)
    {
        abort_if($donationInquiry->is_anonymous, 422, 'Anonymous inquiries cannot be added to the donor directory.');
        abort_if($donationInquiry->status !== 'Accepted', 422, 'Only accepted inquiries can be added to the donor directory.');

        $nameParts = $donationInquiry->first_name !== null
            ? [$donationInquiry->first_name, $donationInquiry->last_name ?? '']
            : (preg_split('/\s+/', trim($donationInquiry->donor_name), 2) ?: []);
        $firstName = $nameParts[0] ?? '';
        $lastName = $nameParts[1] ?? '';
        if ($firstName === '' || mb_strlen($firstName) > 50 || mb_strlen($lastName) > 50) {
            throw ValidationException::withMessages([
                'donor_name' => 'This name cannot fit the donor directory fields. Update the inquiry name before creating the donor.',
            ]);
        }

        if (($donationInquiry->email && mb_strlen($donationInquiry->email) > 100)
            || ($donationInquiry->phone && mb_strlen($donationInquiry->phone) > 20)) {
            throw ValidationException::withMessages([
                'donor_contact' => 'The contact details exceed the donor directory field limits. Update the inquiry before creating the donor.',
            ]);
        }

        [$donor, $created] = DB::transaction(function () use ($donationInquiry, $firstName, $lastName) {
            $lockedInquiry = DonationInquiry::query()->lockForUpdate()->findOrFail($donationInquiry->id);
            abort_if($lockedInquiry->is_anonymous, 422, 'Anonymous inquiries cannot be added to the donor directory.');
            abort_if($lockedInquiry->status !== 'Accepted', 422, 'Only accepted inquiries can be added to the donor directory.');

            if ($lockedInquiry->donor_id) {
                return [$lockedInquiry->donor, false];
            }

            $emailDonor = $lockedInquiry->email
                ? Donor::query()->where('email', $lockedInquiry->email)->lockForUpdate()->first()
                : null;
            $phoneDonor = $lockedInquiry->phone
                ? Donor::query()->where('phone', $lockedInquiry->phone)->lockForUpdate()->first()
                : null;

            if ($emailDonor && $phoneDonor && $emailDonor->donor_id !== $phoneDonor->donor_id) {
                throw ValidationException::withMessages([
                    'donor_contact' => 'The email and phone number belong to different donor records. Review the donor directory and link this inquiry manually.',
                ]);
            }

            $donor = $emailDonor ?? $phoneDonor;
            $created = false;
            if (! $donor) {
                $donor = Donor::create([
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'email' => $lockedInquiry->email,
                    'phone' => $lockedInquiry->phone,
                    'is_active' => true,
                ]);
                $created = true;
            }

            $lockedInquiry->update(['donor_id' => $donor->donor_id]);

            return [$donor, $created];
        });

        return back()->with(
            'success',
            $created
                ? 'Donor created and linked to this inquiry.'
                : 'Existing donor found and linked to this inquiry.',
        );
    }

    private function appealDetails(int $appealId): string
    {
        $appeal = EmergencyAppeal::query()->findOrFail($appealId);

        return "{$appeal->public_location}\n{$appeal->summary}\nClothing needed: {$appeal->clothing_needs}";
    }
}
