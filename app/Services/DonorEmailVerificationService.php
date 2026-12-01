<?php

namespace App\Services;

use App\Models\User;
use App\Notifications\DonorEmailVerificationCodeNotification;
use Illuminate\Contracts\Session\Session;
use Illuminate\Support\Facades\Hash;

class DonorEmailVerificationService
{
    private const SESSION_KEY = 'donor_email_verification';

    public function send(User $user, Session $session): bool
    {
        $verification = $session->get(self::SESSION_KEY);

        if (
            is_array($verification)
            && ($verification['user_id'] ?? null) === $user->id
            && ($verification['email'] ?? null) === $user->email
            && ($verification['last_sent_at'] ?? 0) > now()->subSeconds(60)->timestamp
        ) {
            return false;
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $session->put(self::SESSION_KEY, [
            'user_id' => $user->id,
            'email' => $user->email,
            'code_hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(10)->timestamp,
            'last_sent_at' => now()->timestamp,
        ]);

        $user->notify(new DonorEmailVerificationCodeNotification($code));

        return true;
    }

    public function verify(User $user, string $code, Session $session): bool
    {
        $verification = $session->get(self::SESSION_KEY);

        if (
            ! is_array($verification)
            || ($verification['user_id'] ?? null) !== $user->id
            || ($verification['email'] ?? null) !== $user->email
            || ($verification['expires_at'] ?? 0) < now()->timestamp
            || ($verification['attempts'] ?? 5) >= 5
        ) {
            $session->forget(self::SESSION_KEY);

            return false;
        }

        if (! Hash::check($code, $verification['code_hash'])) {
            $verification['attempts']++;

            if ($verification['attempts'] >= 5) {
                $session->forget(self::SESSION_KEY);
            } else {
                $session->put(self::SESSION_KEY, $verification);
            }

            return false;
        }

        $session->forget(self::SESSION_KEY);
        $user->forceFill(['email_verified_at' => now()])->save();

        return true;
    }
}
