<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Auth\Events\Verified;
use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\RedirectResponse;

class VerifyEmailController extends Controller
{
    /**
     * Mark the authenticated user's email address as verified.
     */
    public function __invoke(EmailVerificationRequest $request): RedirectResponse
    {
        if ($request->user()->hasVerifiedEmail()) {
            return $this->redirectForRole($request);
        }

        if ($request->user()->markEmailAsVerified()) {
            event(new Verified($request->user()));
        }

        return $this->redirectForRole($request);
    }

    private function redirectForRole(EmailVerificationRequest $request): RedirectResponse
    {
        if ($request->user()->isDonor()) {
            return redirect()->route('donor.portal');
        }

        return redirect()->intended(route('dashboard', absolute: false).'?verified=1');
    }
}
