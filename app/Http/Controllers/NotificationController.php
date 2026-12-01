<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class NotificationController extends Controller
{
    private const PER_PAGE = 15;

    public function index(Request $request)
    {
        $notifications = $request->user()
            ->notifications()
            ->latest()
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return Inertia::render('Notifications/Index', [
            'notifications' => $notifications->through(fn ($notification) => [
                'id' => $notification->id,
                'title' => $notification->data['title'],
                'message' => $notification->data['message'],
                'url' => $notification->data['url'],
                'created_at' => $notification->created_at->format('M j, Y g:i A'),
                'read_at' => $notification->read_at,
            ]),
            'pagination' => [
                'current_page' => $notifications->currentPage(),
                'last_page' => $notifications->lastPage(),
                'from' => $notifications->firstItem(),
                'to' => $notifications->lastItem(),
                'total' => $notifications->total(),
                'previous_url' => $notifications->previousPageUrl(),
                'next_url' => $notifications->nextPageUrl(),
            ],
            'unreadCount' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function markRead(Request $request, string $notification)
    {
        $request->user()
            ->notifications()
            ->whereKey($notification)
            ->firstOrFail()
            ->markAsRead();

        return back();
    }

    public function markAllRead(Request $request)
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return back();
    }

    public function destroyAll(Request $request)
    {
        $request->user()->notifications()->delete();

        return redirect()->route('notifications.index');
    }

    public function destroySelected(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['required', 'uuid', 'distinct'],
        ]);

        $notifications = $request->user()->notifications()->whereIn('id', $validated['ids']);

        abort_unless($notifications->count() === count($validated['ids']), 404);

        $notifications->delete();

        return $this->redirectToValidPage($request);
    }

    public function destroy(Request $request, string $notification)
    {
        $request->user()
            ->notifications()
            ->whereKey($notification)
            ->firstOrFail()
            ->delete();

        return $this->redirectToValidPage($request);
    }

    private function redirectToValidPage(Request $request): RedirectResponse
    {
        $currentPage = max(1, $request->integer('page', 1));
        $lastPage = max(1, (int) ceil($request->user()->notifications()->count() / self::PER_PAGE));
        $query = $request->query();

        if ($currentPage > $lastPage) {
            $query['page'] = $lastPage;
        }

        return redirect()->route('notifications.index', $query);
    }
}
