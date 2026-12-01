<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\DonorEmailVerificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DonorEmailVerificationController extends Controller
{
    public function show(Request $request, DonorEmailVerificationService $verification): Response|RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->isDonor(), 403);

        if ($user->hasVerifiedEmail()) {
            return redirect()->route('donor.portal');
        }

        $sent = $verification->send($user, $request->session());

        return Inertia::render('Auth/VerifyDonorEmail', [
            'email' => $user->email,
            'status' => $request->session()->get('status') ?? ($sent ? 'verification-code-sent' : null),
        ]);
    }

    public function verify(Request $request, DonorEmailVerificationService $verification): RedirectResponse
    {
        abort_unless($request->user()->isDonor(), 403);

        $validated = $request->validate([
            'code' => ['required', 'digits:6'],
        ]);

        if (! $verification->verify($request->user(), $validated['code'], $request->session())) {
            throw ValidationException::withMessages([
                'code' => 'The code is invalid or expired. Request a new code and try again.',
            ]);
        }

        return redirect()->route('donor.portal')->with('status', 'email-verified');
    }

    public function resend(Request $request, DonorEmailVerificationService $verification): RedirectResponse
    {
        abort_unless($request->user()->isDonor(), 403);

        if ($request->user()->hasVerifiedEmail()) {
            return redirect()->route('donor.portal');
        }

        $sent = $verification->send($request->user(), $request->session());

        return back()->with('status', $sent ? 'verification-code-sent' : 'verification-code-wait');
    }
}
