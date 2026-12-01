<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureDonorEmailIsVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user?->isDonor() && ! $user->hasVerifiedEmail()) {
            return redirect()->route('donor.verification.notice');
        }

        return $next($request);
    }
}
