<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user()
                    ? $request->user()->only(['id', 'name', 'email', 'role'])
                    : null,
            ],
            'viewAs' => fn () => $request->attributes->get('view_as'),
            'flash' => fn () => [
                'success' => $request->session()->get('success'),
                'tracking_code' => $request->session()->get('tracking_code'),
            ],
            'notificationCenter' => fn () => $request->user()?->hasAdminAccess()
                ? [
                    'unreadCount' => $request->user()->unreadNotifications()->count(),
                ]
                : null,
        ];
    }
}
