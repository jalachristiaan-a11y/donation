<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class AdminViewAsController extends Controller
{
    private const ADMIN_SESSION_KEY = 'view_as_admin_id';

    private const TARGET_SESSION_KEY = 'view_as_user_id';

    public function index(): Response
    {
        return Inertia::render('Admin/ViewAs', [
            'accounts' => User::query()
                ->where('is_active', true)
                ->where(function ($query) {
                    $query->where('role', 'staff')
                        ->orWhere(function ($donorQuery) {
                            $donorQuery->where('role', 'donor')
                                ->whereNotNull('donor_id');
                        });
                })
                ->orderBy('role')
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'role']),
            'status' => session('status'),
        ]);
    }

    public function start(Request $request): RedirectResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $target = User::query()->findOrFail($validated['user_id']);
        abort_unless(
            $target->is_active && ($target->role === 'staff' || $target->isDonor()),
            404,
        );

        $request->session()->put([
            self::ADMIN_SESSION_KEY => $request->user()->id,
            self::TARGET_SESSION_KEY => $target->id,
        ]);
        $request->session()->regenerate();

        Log::info('Admin started a read-only account preview.', [
            'admin_id' => $request->user()->id,
            'target_user_id' => $target->id,
            'target_role' => $target->role,
        ]);

        return $target->isDonor()
            ? to_route('donor.portal')
            : to_route('dashboard');
    }

    public function stop(Request $request): RedirectResponse
    {
        $adminId = $request->session()->get(self::ADMIN_SESSION_KEY);
        abort_unless(
            $request->user()?->isAdmin()
                && (int) $adminId === (int) $request->user()->id,
            403,
        );

        Log::info('Admin ended a read-only account preview.', [
            'admin_id' => $request->user()->id,
            'target_user_id' => $request->session()->get(self::TARGET_SESSION_KEY),
        ]);

        $request->session()->forget([
            self::ADMIN_SESSION_KEY,
            self::TARGET_SESSION_KEY,
        ]);
        $request->session()->regenerate();

        return to_route('admin.dashboard')->with('status', 'Preview ended.');
    }
}
