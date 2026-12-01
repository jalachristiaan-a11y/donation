import AppNavbar from '@/Components/AppNavbar';
import Modal from '@/Components/Modal';
import { Head, Link, router } from '@inertiajs/react';
import { DialogTitle } from '@headlessui/react';
import { useState } from 'react';

interface Notification {
    id: string;
    title: string;
    message: string;
    url: string;
    created_at: string;
    read_at: string | null;
}

interface Props {
    notifications: {
        data: Notification[];
    };
    pagination: {
        current_page: number;
        last_page: number;
        from: number | null;
        to: number | null;
        total: number;
        previous_url: string | null;
        next_url: string | null;
    };
    unreadCount: number;
}

type DeleteConfirmation =
    | { type: 'notification'; notification: Notification }
    | { type: 'selected'; count: number }
    | { type: 'all'; count: number };

export default function NotificationsIndex({ notifications, pagination, unreadCount }: Props) {
    const [deletingNotificationId, setDeletingNotificationId] = useState<string | null>(null);
    const [deletingAllNotifications, setDeletingAllNotifications] = useState(false);
    const [selectedNotificationIds, setSelectedNotificationIds] = useState<string[]>([]);
    const [deletingSelectedNotifications, setDeletingSelectedNotifications] = useState(false);
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [deleteConfirmation, setDeleteConfirmation] = useState<DeleteConfirmation | null>(null);

    const isDeleting = deletingNotificationId !== null || deletingAllNotifications || deletingSelectedNotifications;

    const allOnPageSelected = notifications.data.length > 0
        && notifications.data.every((notification) => selectedNotificationIds.includes(notification.id));

    const toggleNotificationSelection = (notificationId: string) => {
        setSelectedNotificationIds((selectedIds) => selectedIds.includes(notificationId)
            ? selectedIds.filter((id) => id !== notificationId)
            : [...selectedIds, notificationId]);
    };

    const togglePageSelection = () => {
        const pageIds = notifications.data.map((notification) => notification.id);
        setSelectedNotificationIds((selectedIds) => allOnPageSelected
            ? selectedIds.filter((id) => !pageIds.includes(id))
            : [...new Set([...selectedIds, ...pageIds])]);
    };

    const toggleSelectionMode = () => {
        setIsSelectionMode((enabled) => !enabled);
        setSelectedNotificationIds([]);
    };

    const markAsRead = (notification: Notification) => {
        router.patch(`/notifications/${notification.id}/read`, {}, { preserveScroll: true });
    };

    const deleteAllNotifications = () => {
        setDeleteConfirmation({ type: 'all', count: pagination.total });
    };

    const deleteSelectedNotifications = () => {
        setDeleteConfirmation({ type: 'selected', count: selectedNotificationIds.length });
    };

    const confirmDeletion = () => {
        if (!deleteConfirmation || isDeleting) {
            return;
        }

        if (deleteConfirmation.type === 'notification') {
            const { notification } = deleteConfirmation;
            router.delete(`/notifications/${notification.id}?page=${pagination.current_page}`, {
                preserveScroll: true,
                onStart: () => setDeletingNotificationId(notification.id),
                onSuccess: () => {
                    setSelectedNotificationIds((selectedIds) => selectedIds.filter((id) => id !== notification.id));
                    setDeleteConfirmation(null);
                },
                onFinish: () => setDeletingNotificationId(null),
            });
            return;
        }

        if (deleteConfirmation.type === 'all') {
            router.delete('/notifications', {
                preserveScroll: true,
                onStart: () => setDeletingAllNotifications(true),
                onSuccess: () => {
                    setSelectedNotificationIds([]);
                    setIsSelectionMode(false);
                    setDeleteConfirmation(null);
                },
                onFinish: () => setDeletingAllNotifications(false),
            });
            return;
        }

        const ids = [...selectedNotificationIds];
        router.delete(`/notifications/selected?page=${pagination.current_page}`, {
            data: { ids },
            preserveScroll: true,
            onStart: () => setDeletingSelectedNotifications(true),
            onSuccess: () => {
                setSelectedNotificationIds([]);
                setIsSelectionMode(false);
                setDeleteConfirmation(null);
            },
            onFinish: () => setDeletingSelectedNotifications(false),
        });
    };

    const openNotification = (notification: Notification) => {
        if (notification.read_at) {
            router.visit(notification.url);
            return;
        }

        router.patch(`/notifications/${notification.id}/read`, {}, {
            onSuccess: () => router.visit(notification.url),
        });
    };

    return (
        <div className="threadshare-theme min-h-screen pb-16">
            <Head title="Notifications - ThreadShare" />
            <AppNavbar active="notifications" />

            <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
                <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <h1 className="text-3xl font-bold text-[#1C2421]">Notifications</h1>
                        <p className="mt-2 text-sm text-stone-600">
                            Updates about donation inquiries and activity across your organization.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {notifications.data.length > 0 && (
                            <>
                                <button
                                    type="button"
                                    onClick={toggleSelectionMode}
                                    disabled={deletingSelectedNotifications}
                                    className="inline-flex min-h-10 items-center justify-center rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-[#1C2421] transition hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isSelectionMode ? 'Cancel selection' : 'Select'}
                                </button>
                                {isSelectionMode && (
                                    <button
                                        type="button"
                                        onClick={deleteSelectedNotifications}
                                        disabled={selectedNotificationIds.length === 0 || deletingSelectedNotifications}
                                        className="inline-flex min-h-10 items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        Delete selected ({selectedNotificationIds.length})
                                    </button>
                                )}
                            </>
                        )}
                        <button
                            type="button"
                            onClick={() => router.patch('/notifications/read-all', {}, { preserveScroll: true })}
                            disabled={unreadCount === 0}
                            className="inline-flex min-h-10 items-center justify-center rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-[#1C2421] transition hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Mark all as read
                        </button>
                        {pagination.total > 0 && (
                            <button
                                type="button"
                                onClick={deleteAllNotifications}
                                disabled={deletingAllNotifications}
                                className="inline-flex min-h-10 items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Delete all
                            </button>
                        )}
                    </div>
                </header>

                <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm" aria-label="Notification list">
                    <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
                        <h2 className="text-sm font-semibold text-[#1C2421]">All updates</h2>
                        <div className="flex items-center gap-4">
                            <span className="text-xs text-stone-500">{unreadCount} unread</span>
                            {isSelectionMode && notifications.data.length > 0 && (
                                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-600">
                                    <input
                                        type="checkbox"
                                        checked={allOnPageSelected}
                                        onChange={togglePageSelection}
                                        aria-label="Select all notifications on this page"
                                        className="rounded-full border-stone-300 text-[#0E4735] focus:ring-[#0E4735]"
                                    />
                                    Select page
                                </label>
                            )}
                        </div>
                    </div>

                    {notifications.data.length ? (
                        <ul className="divide-y divide-stone-100">
                            {notifications.data.map((notification) => (
                                <li
                                    key={notification.id}
                                    className={`px-5 py-5 sm:px-6 ${notification.read_at ? 'bg-white' : 'bg-emerald-50/50'}`}
                                >
                                    <div className="flex items-start gap-3">
                                        {isSelectionMode && (
                                            <input
                                                type="checkbox"
                                                checked={selectedNotificationIds.includes(notification.id)}
                                                onChange={() => toggleNotificationSelection(notification.id)}
                                                aria-label={`Select ${notification.title}`}
                                                className="mt-1 h-4 w-4 shrink-0 rounded-full border-stone-300 text-[#0E4735] focus:ring-[#0E4735]"
                                            />
                                        )}
                                        <span
                                            className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                                notification.read_at ? 'bg-stone-200' : 'bg-emerald-700'
                                            }`}
                                            aria-label={notification.read_at ? 'Read' : 'Unread'}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                                                <h3 className="text-sm font-semibold text-[#1C2421]">{notification.title}</h3>
                                                <time className="text-xs text-stone-500">{notification.created_at}</time>
                                            </div>
                                            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-stone-600">{notification.message}</p>
                                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openNotification(notification)}
                                                    className="text-sm font-semibold text-[#0E4735] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                                >
                                                    Open update
                                                </button>
                                                {!notification.read_at && (
                                                    <button
                                                        type="button"
                                                        onClick={() => markAsRead(notification)}
                                                        className="text-sm font-medium text-stone-600 underline-offset-2 hover:text-[#1C2421] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                                    >
                                                        Mark as read
                                                    </button>
                                                )}
                                                {!isSelectionMode && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteConfirmation({ type: 'notification', notification })}
                                                        disabled={deletingNotificationId === notification.id}
                                                        aria-label={`Delete ${notification.title}`}
                                                        className="text-sm font-medium text-red-700 underline-offset-2 hover:text-red-800 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="px-6 py-16 text-center">
                            <h3 className="text-base font-semibold text-[#1C2421]">You’re all caught up</h3>
                            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
                                New organization updates will appear here.
                            </p>
                        </div>
                    )}
                </section>

                {pagination.last_page > 1 && (
                    <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Notification pages">
                        <p className="text-sm text-stone-600">
                            Showing {pagination.from}–{pagination.to} of {pagination.total}
                        </p>
                        <div className="flex items-center gap-2">
                            {pagination.previous_url ? (
                                <Link
                                    href={pagination.previous_url}
                                    onClick={() => {
                                        setSelectedNotificationIds([]);
                                        setIsSelectionMode(false);
                                    }}
                                    className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                                >
                                    Previous
                                </Link>
                            ) : (
                                <span className="rounded-full border border-stone-200 px-4 py-2 text-sm text-stone-400">Previous</span>
                            )}
                            <span className="px-2 text-sm tabular-nums text-stone-600">
                                {pagination.current_page} / {pagination.last_page}
                            </span>
                            {pagination.next_url ? (
                                <Link
                                    href={pagination.next_url}
                                    onClick={() => {
                                        setSelectedNotificationIds([]);
                                        setIsSelectionMode(false);
                                    }}
                                    className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                                >
                                    Next
                                </Link>
                            ) : (
                                <span className="rounded-full border border-stone-200 px-4 py-2 text-sm text-stone-400">Next</span>
                            )}
                        </div>
                    </nav>
                )}
            </main>

            <Modal
                show={deleteConfirmation !== null}
                onClose={() => {
                    if (!isDeleting) {
                        setDeleteConfirmation(null);
                    }
                }}
                closeable={!isDeleting}
                maxWidth="md"
            >
                {deleteConfirmation && (
                    <div className="p-6 sm:p-7">
                        <div className="flex items-start gap-4">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#0E4735]">
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    className="h-5 w-5"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3" />
                                </svg>
                            </span>
                            <div className="min-w-0 pt-0.5">
                                <DialogTitle className="text-lg font-semibold text-[#1C2421]">
                                    {deleteConfirmation.type === 'notification'
                                        ? 'Delete this notification?'
                                        : deleteConfirmation.type === 'all'
                                            ? 'Delete all notifications?'
                                            : `Delete ${deleteConfirmation.count} selected ${deleteConfirmation.count === 1 ? 'notification' : 'notifications'}?`}
                                </DialogTitle>
                                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                                    {deleteConfirmation.type === 'notification'
                                        ? <>“{deleteConfirmation.notification.title}” will be permanently removed.</>
                                        : deleteConfirmation.type === 'all'
                                            ? `All ${deleteConfirmation.count} notifications will be permanently removed.`
                                            : `${deleteConfirmation.count} selected ${deleteConfirmation.count === 1 ? 'notification' : 'notifications'} will be permanently removed.`}
                                    {' '}This action can’t be undone.
                                </p>
                            </div>
                        </div>

                        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setDeleteConfirmation(null)}
                                disabled={isDeleting}
                                className="inline-flex min-h-11 items-center justify-center rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#1C2421] transition hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={confirmDeletion}
                                disabled={isDeleting}
                                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0E4735] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a3829] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isDeleting && (
                                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4 animate-spin">
                                        <circle cx="10" cy="10" r="7" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2.5" />
                                        <path d="M17 10a7 7 0 0 0-7-7" stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" />
                                    </svg>
                                )}
                                {isDeleting
                                    ? 'Deleting…'
                                    : deleteConfirmation.type === 'notification'
                                        ? 'Delete notification'
                                        : deleteConfirmation.type === 'all'
                                            ? 'Delete all'
                                            : 'Delete selected'}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}
