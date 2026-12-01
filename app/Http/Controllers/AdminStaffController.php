<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class AdminStaffController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Staff', [
            'staffMembers' => User::query()
                ->where('role', 'staff')
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'created_at', 'is_active']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        User::query()->create([
            ...$validated,
            'role' => 'staff',
        ]);

        return to_route('admin.staff.index')->with('status', 'Staff account created.');
    }

    public function updateStatus(Request $request, User $user): RedirectResponse
    {
        abort_unless($user->role === 'staff', 404);

        $validated = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        $user->update($validated);

        return to_route('admin.staff.index')->with(
            'status',
            $user->is_active ? 'Staff account activated.' : 'Staff account deactivated.',
        );
    }
}
