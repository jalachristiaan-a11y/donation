<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class ApplyReadOnlyAccountPreview
{
    private const ADMIN_SESSION_KEY = 'view_as_admin_id';

    private const TARGET_SESSION_KEY = 'view_as_user_id';

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->routeIs('admin.view-as.stop')) {
            return $next($request);
        }

        $adminId = $request->session()->get(self::ADMIN_SESSION_KEY);
        $targetId = $request->session()->get(self::TARGET_SESSION_KEY);

        if ($adminId === null && $targetId === null) {
            return $next($request);
        }

        $admin = $request->user();
        if (
            ! $admin
            || ! $admin->isAdmin()
            || (int) $adminId !== (int) $admin->id
            || $targetId === null
        ) {
            $this->clearPreview($request);

            return $next($request);
        }

        $target = User::query()->find($targetId);
        if (
            ! $target
            || ! $target->is_active
            || ! ($target->role === 'staff' || $target->isDonor())
        ) {
            $this->clearPreview($request);

            return to_route('admin.view-as.index')
                ->with('status', 'The selected account is no longer available to preview.');
        }

        if (! in_array($request->method(), ['GET', 'HEAD'], true)) {
            abort(403, 'Changes are disabled while viewing an account preview.');
        }

        $guard = Auth::guard('web');
        $guard->setUser($target);
        $request->setUserResolver(fn () => $target);
        $request->attributes->set('view_as', [
            'active' => true,
            'role' => $target->role,
        ]);

        try {
            return $next($request);
        } finally {
            $guard->setUser($admin);
            $request->setUserResolver(fn () => $admin);
        }
    }

    private function clearPreview(Request $request): void
    {
        $request->session()->forget([
            self::ADMIN_SESSION_KEY,
            self::TARGET_SESSION_KEY,
        ]);
    }
}
