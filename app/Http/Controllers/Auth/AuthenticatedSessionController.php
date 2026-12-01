<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\DonorEmailVerificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request, DonorEmailVerificationService $verification): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        // Donors go directly to the donor portal
        if ($request->user()->isDonor()) {
            if (! $request->user()->hasVerifiedEmail()) {
                $sent = $verification->send($request->user(), $request->session());

                return redirect()->route('donor.verification.notice')
                    ->with('status', $sent ? 'verification-code-sent' : 'verification-code-wait');
            }

            return redirect()->route('donor.portal');
        }

        if ($request->user()->hasAdminAccess() && ! $request->user()->hasVerifiedEmail()) {
            return redirect()->route('verification.notice');
        }

        if ($request->user()->isAdmin()) {
            return redirect()->intended(route('admin.dashboard'));
        }

        // Staff go directly to the management dashboard
        return redirect()->intended(route('dashboard', absolute: false));
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
