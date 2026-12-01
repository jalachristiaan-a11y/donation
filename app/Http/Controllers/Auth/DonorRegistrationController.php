<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\Donor;
use App\Models\User;
use App\Services\DonorEmailVerificationService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DonorRegistrationController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Auth/Register');
    }

    public function store(Request $request, DonorEmailVerificationService $verification): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'lowercase', 'email', 'max:100'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = DB::transaction(function () use ($validated) {
            $donor = Donor::query()
                ->whereRaw('LOWER(email) = ?', [$validated['email']])
                ->lockForUpdate()
                ->first();

            if (! $donor) {
                throw ValidationException::withMessages([
                    'email' => 'We could not find a donor record for this email. Please contact the donation team to confirm your details.',
                ]);
            }

            if (! $donor->is_active) {
                throw ValidationException::withMessages([
                    'email' => 'This donor record is inactive. Please contact the donation team for assistance.',
                ]);
            }

            if (User::query()->where('donor_id', $donor->donor_id)->exists()) {
                throw ValidationException::withMessages([
                    'email' => 'A donor account is already linked to this email. Please sign in or reset your password.',
                ]);
            }

            if (User::query()->whereRaw('LOWER(email) = ?', [$validated['email']])->exists()) {
                throw ValidationException::withMessages([
                    'email' => 'This email is already used by an account. Please sign in or contact the donation team.',
                ]);
            }

            return User::create([
                'name'              => trim($donor->first_name . ' ' . $donor->last_name),
                'email'             => $validated['email'],
                'password'          => $validated['password'],
                'role'              => 'donor',
                'donor_id'          => $donor->donor_id,
                'is_active'         => true,
            ]);
        });

        event(new Registered($user));
        Auth::login($user);
        $request->session()->regenerate();
        $verification->send($user, $request->session());

        return redirect()->route('donor.verification.notice')
            ->with('status', 'verification-code-sent');
    }
}
