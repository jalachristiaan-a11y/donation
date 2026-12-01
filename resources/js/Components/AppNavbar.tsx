import React, { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import LogoMark from '@/Components/LogoMark';
import LogoutConfirmationButton from '@/Components/LogoutConfirmationButton';
import ViewAsBanner from '@/Components/ViewAsBanner';

interface NavbarProps {
    active?: 'home' | 'staff' | 'view-as' | 'feedback' | 'inventory' | 'donors' | 'distribute' | 'recipients' | 'categories' | 'organization-settings' | 'emergency-appeals' | 'inquiries' | 'tracking' | 'notifications';
    variant?: 'light' | 'transparent';
    landingPage?: boolean;
}

interface NotificationCenterProps {
    unreadCount: number;
}

interface AdminNavigationProps {
    active?: NavbarProps['active'];
    user?: { name: string; email: string; role?: string };
    notificationCenter?: NotificationCenterProps | null;
    viewAs?: { active: boolean; role: string } | null;
}

type NavigationGroup = 'Overview' | 'Operations' | 'People' | 'Management';

type NavigationLink = {
    label: string;
    href: string;
    id: string;
    icon: string;
    group: NavigationGroup;
};

const adminLinks: NavigationLink[] = [
    { label: 'Dashboard', href: '/dashboard', id: 'home', icon: 'home', group: 'Overview' },
    { label: 'Inventory', href: '/inventory', id: 'inventory', icon: 'inventory', group: 'Operations' },
    { label: 'Donors', href: '/donors', id: 'donors', icon: 'donors', group: 'People' },
    { label: 'Distribute', href: '/distribute', id: 'distribute', icon: 'distribute', group: 'Operations' },
    { label: 'Recipients', href: '/recipients', id: 'recipients', icon: 'recipients', group: 'People' },
    { label: 'Categories', href: '/categories', id: 'categories', icon: 'categories', group: 'Management' },
    { label: 'Emergency Appeals', href: '/emergency-appeals', id: 'emergency-appeals', icon: 'appeals', group: 'Operations' },
    { label: 'Inquiries', href: '/donation-inquiries', id: 'inquiries', icon: 'inquiries', group: 'Operations' },
];

const administratorLinks: NavigationLink[] = [
    { label: 'Dashboard', href: '/admin/dashboard', id: 'home', icon: 'home', group: 'Overview' },
    { label: 'Staff', href: '/admin/staff', id: 'staff', icon: 'staff', group: 'People' },
    { label: 'View as account', href: '/admin/view-as', id: 'view-as', icon: 'staff', group: 'People' },
    { label: 'Inventory', href: '/inventory', id: 'inventory', icon: 'inventory', group: 'Operations' },
    { label: 'Emergency Appeals', href: '/emergency-appeals', id: 'emergency-appeals', icon: 'appeals', group: 'Operations' },
    { label: 'Donors', href: '/donors', id: 'donors', icon: 'donors', group: 'People' },
    { label: 'Distributions', href: '/distribute', id: 'distribute', icon: 'distribute', group: 'Operations' },
    { label: 'Shipments', href: '/donation-tracking', id: 'tracking', icon: 'shipments', group: 'Operations' },
    { label: 'Organization Settings', href: '/admin/organization-settings', id: 'organization-settings', icon: 'categories', group: 'Management' },
    { label: 'Feedback', href: '/admin/feedback', id: 'feedback', icon: 'feedback', group: 'Management' },
];

const navigationGroupOrder: NavigationGroup[] = ['Overview', 'Operations', 'People', 'Management'];

function AdminNavigationIcon({ name, className = '' }: { name: string; className?: string }) {
    const shared = {
        className: `h-5 w-5 shrink-0 ${className}`,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
        viewBox: '0 0 24 24',
        'aria-hidden': true as const,
    };

    switch (name) {
        case 'home':
            return <svg {...shared}><path d="M3.75 10.5 12 3.75l8.25 6.75v8.25a1.5 1.5 0 0 1-1.5 1.5h-13.5a1.5 1.5 0 0 1-1.5-1.5z" /><path d="M9 20.25v-6h6v6" /></svg>;
        case 'staff':
            return <svg {...shared}><circle cx="9" cy="8" r="3" /><path d="M3.75 19.5a5.25 5.25 0 0 1 10.5 0M16 5.5a3 3 0 0 1 0 5.8m1 2.2a5 5 0 0 1 3.25 4.7" /></svg>;
        case 'shipments':
            return <svg {...shared}><path d="M3.75 6.75h10.5v10.5H3.75zM14.25 10.5h3.5l2.5 3v3.75h-6" /><circle cx="7.5" cy="18.75" r="1.5" /><circle cx="17.25" cy="18.75" r="1.5" /></svg>;
        case 'feedback':
            return <svg {...shared}><path d="M4 5.25h16v11.25H9l-5 3z" /><path d="m12 8 .9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 10.1l2-.3z" /></svg>;
        case 'appeals':
            return <svg {...shared}><path d="M12 21c4.2-2.4 6.75-5.3 6.75-9.15a6.75 6.75 0 0 0-3.3-5.82c.1 2.26-.9 3.64-2.02 4.42.1-3.22-1.8-5.84-5.26-7.7.5 3.07-.14 4.74-1.4 6.4A7.22 7.22 0 0 0 5.25 13c0 3.6 2.44 6.14 6.75 8Z" /><path d="M12 17.25c1.7-.98 2.7-2.06 2.7-3.56 0-1.05-.58-1.9-1.5-2.42-.08 1.07-.62 1.72-1.2 2.08-.08-1.36-.9-2.35-2.4-2.98.14 1.38-.12 2.1-.7 2.82-.46.58-.7 1.14-.7 1.82 0 1.34 1.4 2.24 3.8 2.24Z" /></svg>;
        case 'reports':
            return <svg {...shared}><path d="M4 19.5h16M6.5 16v-4m5 4V7m5 9v-6" /><path d="m5.5 9 5-4 4 3 4-4" /></svg>;
        case 'inventory':
            return <svg {...shared}><path d="m12 3 8.25 4.5v9L12 21l-8.25-4.5v-9z" /><path d="m3.75 7.5 8.25 4.5 8.25-4.5M12 12v9" /></svg>;
        case 'donors':
            return <svg {...shared}><circle cx="12" cy="8" r="3.25" /><path d="M5.25 20a6.75 6.75 0 0 1 13.5 0z" /><path d="M18 5.2a3.1 3.1 0 0 1 0 5.6M19.2 14a5.4 5.4 0 0 1 2.3 4.5" /></svg>;
        case 'distribute':
            return <svg {...shared}><rect x="3.75" y="5.25" width="16.5" height="13.5" rx="3" /><path d="M8 12h8m-3-3 3 3-3 3M7 3.75v1.5m10-1.5v1.5" /></svg>;
        case 'recipients':
            return <svg {...shared}><path d="M4.5 19.5V6.75A2.25 2.25 0 0 1 6.75 4.5h10.5a2.25 2.25 0 0 1 2.25 2.25V19.5l-3.75-2.25H8.25z" /><circle cx="12" cy="10" r="2" /><path d="M8.5 15a4.25 4.25 0 0 1 7 0" /></svg>;
        case 'categories':
            return <svg {...shared}><path d="m12 3 2.2 2.1 3-.1.8 2.9 2.4 1.8-1.1 2.8 1.1 2.8-2.4 1.8-.8 2.9-3-.1L12 22l-2.2-2.1-3 .1-.8-2.9-2.4-1.8 1.1-2.8-1.1-2.8L6 7.9l.8-2.9 3 .1z" /><path d="m9 15 6-6m-5.5.5h.01m5 5h.01" /></svg>;
        default:
            return <svg {...shared}><path d="M4 5.25h16v11.25H9l-5 3z" /><path d="M10 9a2 2 0 1 1 3.3 1.5c-.8.6-1.3.9-1.3 1.75m0 2.25h.01" /></svg>;
    }
}

function AdminNavigation({ active, user, notificationCenter, viewAs }: AdminNavigationProps) {
    const [collapsed, setCollapsed] = useState(() => {
        if (typeof window === 'undefined') return false;
        return window.localStorage.getItem('threadshare-admin-sidebar-collapsed') === 'true';
    });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);

    useEffect(() => {
        window.localStorage.setItem('threadshare-admin-sidebar-collapsed', String(collapsed));
    }, [collapsed]);

    const userInitial = user?.name?.charAt(0).toUpperCase() || 'A';
    const navigationLinks = user?.role === 'admin' ? administratorLinks : adminLinks;
    const navigationGroups = navigationGroupOrder
        .map((label) => ({
            label,
            links: navigationLinks.filter((link) => link.group === label),
        }))
        .filter((group) => group.links.length > 0);
    const menuLabel = user?.role === 'admin' ? 'Admin menu' : 'Staff menu';
    const homeHref = user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';
    const mobilePrimaryIds = ['home', 'inventory', 'distribute'];
    const mobilePrimaryLinks = [
        { ...navigationLinks.find((link) => link.id === 'home')!, label: 'Dashboard' },
        { ...navigationLinks.find((link) => link.id === 'inventory')!, label: 'Inventory' },
        { ...navigationLinks.find((link) => link.id === 'distribute')!, label: 'Distribute' },
    ];
    const mobileMoreIsActive = !mobilePrimaryIds.includes(active || '');

    return (
        <>
            {viewAs?.active && <ViewAsBanner role={viewAs.role} />}
            <aside className={`threadshare-admin-sidebar ${collapsed ? 'threadshare-admin-sidebar--collapsed' : ''}`}>
                <div className={`relative flex h-[72px] items-center ${collapsed ? 'justify-center px-0' : 'justify-between px-4'}`}>
                    {collapsed ? (
                        <button
                            type="button"
                            onClick={() => setCollapsed(false)}
                            aria-label="Expand menu"
                            title="Expand menu"
                            className="threadshare-sidebar-toggle threadshare-sidebar-toggle--expanded"
                        >
                            <svg className="h-6 w-6 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                    ) : (
                        <>
                            <Link href={homeHref} className="flex min-w-0 items-center gap-2.5" aria-label="ThreadShare home">
                                <LogoMark className="h-7 w-7 shrink-0" />
                                <span className="truncate text-base font-bold tracking-tight text-[#1C2421]">ThreadShare</span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => setCollapsed(true)}
                                aria-label="Minimize menu"
                                title="Minimize menu"
                                className="threadshare-sidebar-toggle"
                            >
                                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m14 6-6 6 6 6" />
                                </svg>
                            </button>
                        </>
                    )}
                </div>

                <nav aria-label={menuLabel} className="mt-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3">
                    {notificationCenter && (
                        <NotificationLink
                            center={notificationCenter}
                            active={active === 'notifications'}
                            collapsed={collapsed}
                            sidebar
                        />
                    )}
                    {navigationGroups.map((group) => (
                        <div
                            key={group.label}
                            className={`flex flex-col gap-1 ${group.label === 'Management' && !collapsed ? 'mt-2 border-t border-slate-100 pt-3' : ''}`}
                        >
                            {!collapsed && <p className="threadshare-sidebar-group-label">{group.label}</p>}
                            {group.links.map((link) => {
                                const selected = active === link.id
                                    || (user?.role !== 'admin' && link.id === 'inquiries' && active === 'tracking');
                                return (
                                    <Link
                                        key={link.id}
                                        href={link.href}
                                        aria-current={selected ? 'page' : undefined}
                                        title={collapsed ? link.label : undefined}
                                        className={`threadshare-sidebar-link ${selected ? 'threadshare-sidebar-link--active' : ''} ${collapsed ? 'justify-center px-0' : ''}`}
                                    >
                                        <AdminNavigationIcon name={link.icon} />
                                        {!collapsed && <span className="truncate">{link.label}</span>}
                                        {!collapsed && selected && <span className="ml-auto text-sm leading-none" aria-hidden="true">›</span>}
                                    </Link>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className={`relative mt-auto border-t border-slate-100 p-3 ${collapsed ? 'flex justify-center' : ''}`}>
                    <button
                        type="button"
                        onClick={() => setUserMenuOpen((open) => !open)}
                        aria-expanded={userMenuOpen}
                        aria-label={collapsed ? `Account menu for ${user?.name || 'Admin'}` : undefined}
                        title={collapsed ? user?.name || 'Admin' : undefined}
                        className={`flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-slate-50 ${collapsed ? 'justify-center' : ''}`}
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E4735] text-sm font-semibold text-white">{userInitial}</span>
                        {!collapsed && (
                            <>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-xs font-semibold text-[#1C2421]">{user?.name || 'Admin'}</span>
                                    <span className="block truncate text-[10px] text-slate-500">{user?.role === 'admin' ? 'Administrator' : 'Staff'}</span>
                                </span>
                                <svg className="h-4 w-4 shrink-0 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="m7 10 5 5 5-5" />
                                </svg>
                            </>
                        )}
                    </button>
                    {userMenuOpen && (
                        <div className={`absolute bottom-full z-50 mb-2 w-52 rounded-xl border border-slate-100 bg-white p-2 shadow-xl ${collapsed ? 'left-16' : 'left-3'}`}>
                            <p className="truncate px-3 py-2 text-xs font-semibold text-slate-800">{user?.email || user?.name || 'Administrator'}</p>
                            {!viewAs?.active && (
                                <>
                                    <Link href="/profile" onClick={() => setUserMenuOpen(false)} className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">Profile</Link>
                                    <Link href="/donation-tracking" onClick={() => setUserMenuOpen(false)} className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">Donation journeys</Link>
                                    <LogoutConfirmationButton className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50">Log out</LogoutConfirmationButton>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </aside>

            <header className="threadshare-admin-mobile-header">
                <Link href={homeHref} className="flex items-center gap-2 font-semibold text-[#1C2421]">
                    <LogoMark className="h-7 w-7" />
                    <span>ThreadShare</span>
                </Link>
                {notificationCenter && (
                    <NotificationLink center={notificationCenter} active={active === 'notifications'} />
                )}
            </header>

            {mobileMenuOpen && (
                <nav aria-label={menuLabel} className="threadshare-mobile-more-menu">
                    {notificationCenter && (
                        <NotificationLink
                            center={notificationCenter}
                            active={active === 'notifications'}
                            sidebar
                        />
                    )}
                    {navigationGroups.map((group) => (
                        <div
                            key={group.label}
                            className={`${group.label === 'Management' ? 'mt-2 border-t border-slate-100 pt-3' : 'mt-2'}`}
                        >
                            <p className="threadshare-sidebar-group-label">{group.label}</p>
                            {group.links
                                .filter((link) => !mobilePrimaryIds.includes(link.id))
                                .map((link) => (
                                    <Link
                                        key={link.id}
                                        href={link.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        aria-current={active === link.id ? 'page' : undefined}
                                        className={`threadshare-sidebar-link ${active === link.id ? 'threadshare-sidebar-link--active' : ''}`}
                                    >
                                        <AdminNavigationIcon name={link.icon} />
                                        <span>{link.label}</span>
                                    </Link>
                                ))}
                        </div>
                    ))}
                    <div className="mt-2 border-t border-slate-100 pt-2">
                        {!viewAs?.active && (
                            <>
                                <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="block rounded-lg px-3 py-3 text-sm text-slate-700 hover:bg-slate-50">Profile</Link>
                                <Link href="/donation-tracking" onClick={() => setMobileMenuOpen(false)} className="block rounded-lg px-3 py-3 text-sm text-slate-700 hover:bg-slate-50">Donation journeys</Link>
                                <LogoutConfirmationButton className="block w-full rounded-lg px-3 py-3 text-left text-sm text-red-600 hover:bg-red-50">Log out</LogoutConfirmationButton>
                            </>
                        )}
                    </div>
                </nav>
            )}

            <nav className="threadshare-mobile-bottom-nav" aria-label="Primary navigation">
                {mobilePrimaryLinks.map((link) => {
                    const selected = active === link.id;

                    return (
                        <Link
                            key={link.id}
                            href={link.href}
                            aria-current={selected ? 'page' : undefined}
                            className={`threadshare-mobile-bottom-nav__item ${selected ? 'threadshare-mobile-bottom-nav__item--active' : ''}`}
                        >
                            <AdminNavigationIcon name={link.icon} />
                            <span>{link.label}</span>
                        </Link>
                    );
                })}
                <button
                    type="button"
                    onClick={() => setMobileMenuOpen((open) => !open)}
                    aria-label={mobileMenuOpen ? 'Close more navigation' : 'Open more navigation'}
                    aria-expanded={mobileMenuOpen}
                    className={`threadshare-mobile-bottom-nav__item ${mobileMoreIsActive || mobileMenuOpen ? 'threadshare-mobile-bottom-nav__item--active' : ''}`}
                >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <circle cx="5" cy="12" r="1" />
                        <circle cx="12" cy="12" r="1" />
                        <circle cx="19" cy="12" r="1" />
                    </svg>
                    <span>More</span>
                </button>
            </nav>
        </>
    );
}

function NotificationLink({
    center,
    sidebar = false,
    collapsed = false,
    active = false,
}: {
    center: NotificationCenterProps;
    sidebar?: boolean;
    collapsed?: boolean;
    active?: boolean;
}) {
    return (
        <Link
            href="/notifications"
            aria-current={active ? 'page' : undefined}
            aria-label={`Notifications${center.unreadCount ? `, ${center.unreadCount} unread` : ''}`}
            title={collapsed ? 'Notifications' : undefined}
            className={sidebar
                ? `threadshare-sidebar-link relative w-full ${active ? 'threadshare-sidebar-link--active' : ''} ${collapsed ? 'justify-center px-0' : ''}`
                : `relative flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-slate-700 shadow-sm hover:bg-stone-50 ${active ? 'border-emerald-200 text-[#0E4735]' : ''}`}
        >
            <svg className={sidebar ? 'h-5 w-5 shrink-0' : 'h-5 w-5'} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 18.75a2.25 2.25 0 0 1-4.5 0m9-2.25H5.25c1.04-1.11 1.5-2.57 1.5-4.5v-1.125a5.25 5.25 0 0 1 10.5 0V12c0 1.93.46 3.39 1.5 4.5z" />
            </svg>
            {sidebar && !collapsed && <span className="truncate">Notifications</span>}
            {center.unreadCount > 0 && (
                <span className={`absolute flex min-w-5 items-center justify-center rounded-full bg-[#0E4735] px-1 text-[10px] font-bold text-white ${sidebar ? (collapsed ? 'right-1 top-1 h-4' : 'right-2 top-1 h-4') : '-right-1 -top-1 h-5'}`}>
                    {center.unreadCount > 9 ? '9+' : center.unreadCount}
                </span>
            )}
        </Link>
    );
}

export default function AppNavbar({
    active,
    variant = 'light',
    landingPage = false,
}: NavbarProps) {
    const pageProps = usePage()?.props as any;
    const user = pageProps?.auth?.user as { name: string; email: string; role?: string } | undefined;
    const notificationCenter = pageProps?.notificationCenter as NotificationCenterProps | null | undefined;
    const viewAs = pageProps?.viewAs as { active: boolean; role: string } | null | undefined;
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [landingActive, setLandingActive] = useState(() => {
        if (typeof window === 'undefined') return active;
        const hash = window.location.hash.slice(1);
        return hash || active;
    });

    useEffect(() => {
        if (!landingPage) return;

        const updateActiveLink = () => {
            setLandingActive(window.location.hash.slice(1) || 'home');
        };

        window.addEventListener('hashchange', updateActiveLink);
        return () => window.removeEventListener('hashchange', updateActiveLink);
    }, [landingPage]);

    const navLinks = landingPage
        ? [
              { label: 'Home', href: '/#home', id: 'home' },
              { label: 'Get involved', href: '/#programs', id: 'programs' },
              { label: 'About', href: '/#about', id: 'about' },
              { label: 'How it works', href: '/#how-it-works', id: 'how-it-works' },
              { label: 'FAQ', href: '/#faqs', id: 'faqs' },
          ]
        : [
        { label: 'Home', href: '/', id: 'home' },
        { label: 'Inventory', href: '/inventory', id: 'inventory' },
        { label: 'Donors', href: '/donors', id: 'donors' },
        { label: 'Distribute', href: '/distribute', id: 'distribute' },
        { label: 'Recipients', href: '/recipients', id: 'recipients' },
        { label: 'Categories', href: '/categories', id: 'categories' },
        { label: 'Inquiries', href: '/donation-inquiries', id: 'inquiries' },
          ];

    const handleLandingNavigation = (
        event: React.MouseEvent,
        id: string,
    ) => {
        if (!landingPage) return;

        event.preventDefault();
        setLandingActive(id);
        window.history.replaceState(
            window.history.state,
            '',
            `${window.location.pathname}${window.location.search}#${id}`,
        );
        document.getElementById(id)?.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            block: 'start',
        });
    };

    const isTransparent = variant === 'transparent';

    if (!landingPage) {
        return <AdminNavigation active={active} user={user} notificationCenter={notificationCenter} viewAs={viewAs} />;
    }

    return (
        <>
        {viewAs?.active && <ViewAsBanner role={viewAs.role} />}
        <header
            className="sticky top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4"
        >
            <div className={`mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 rounded-full border px-4 shadow-[0_8px_28px_rgba(27,39,57,0.08)] backdrop-blur-xl backdrop-saturate-150 transition-colors duration-200 sm:px-6 lg:h-[72px] lg:px-7 ${
                isTransparent
                    ? 'border-white/70 bg-white/60'
                    : 'border-white/85 bg-white/75'
            }`}>
                {/* Brand */}
                <Link href="/" className="group flex shrink-0 items-center gap-2">
                    <LogoMark className="h-9 w-9 shadow-sm transition-transform group-hover:scale-105 sm:h-10 sm:w-10" />
                    <span className="whitespace-nowrap font-sans text-xl font-bold tracking-tight text-[#1C2421] sm:text-2xl">
                        ThreadShare
                    </span>
                </Link>

                <nav className="hidden shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium text-slate-600 lg:flex xl:gap-4">
                    {navLinks.map((link) => {
                        const isActive = (landingPage ? landingActive : active) === link.id;
                        return (
                            <Link
                                key={link.id}
                                href={link.href}
                                onClick={(event) => handleLandingNavigation(event, link.id)}
                                className={`group relative rounded-full px-2.5 py-2 transition-[color,background-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:scale-105 hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4735]/30 motion-reduce:transform-none motion-reduce:transition-none ${
                                    isActive
                                        ? 'text-[#1C2421] font-bold'
                                        : 'hover:text-[#1C2421]'
                                }`}
                            >
                                {link.label}
                                <span
                                    className={`absolute bottom-0 left-2.5 right-2.5 h-0.5 origin-center rounded-full bg-[#0E4735] transition-transform duration-200 motion-reduce:transition-none ${
                                        isActive
                                            ? 'scale-x-100'
                                            : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
                                    }`}
                                />
                            </Link>
                        );
                    })}
                </nav>

                <div className="hidden shrink-0 items-center gap-3 lg:flex">
                    {landingPage ? (
                        <Link
                            href={user ? '/donors' : '/login'}
                            className="rounded-full bg-[#0E4735] px-5 py-3 text-xs font-semibold tracking-wide text-white shadow-sm transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none hover:bg-emerald-950 hover:shadow"
                        >
                            {user ? 'Manage donations' : 'Log in'}
                        </Link>
                    ) : user ? (
                        <>
                            <div className="relative">
                                <button
                                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                                    className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-3 pr-2 text-xs font-semibold text-slate-700 shadow-xs hover:border-slate-300 transition"
                                >
                                    <span className="max-w-[120px] truncate">{user.name}</span>
                                    <div className="w-7 h-7 rounded-full bg-[#0E4735] text-white flex items-center justify-center font-bold text-xs">
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                </button>

                                {userMenuOpen && (
                                    <div 
                                        className="absolute right-0 mt-2 w-48 rounded-2xl bg-white p-2 shadow-xl border border-slate-100 z-50 animate-in fade-in zoom-in-95 duration-100"
                                        onClick={() => setUserMenuOpen(false)}
                                    >
                                        <div className="px-3 py-2 border-b border-slate-100 text-xs">
                                            <p className="font-bold text-[#1C2421]">{user.name}</p>
                                            <p className="text-slate-400 truncate">{user.email}</p>
                                        </div>
                                        <Link
                                            href="/donation-tracking"
                                            className="mt-1 block rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-50"
                                        >
                                            Donation journeys
                                        </Link>
                                        <LogoutConfirmationButton
                                            className="w-full text-left mt-1 block px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition"
                                        >
                                            Log out
                                        </LogoutConfirmationButton>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <Link
                            href="/inventory"
                            className="bg-[#0E4735] hover:bg-emerald-950 text-white px-5 py-2.5 rounded-full text-xs font-semibold tracking-wide transition shadow-sm hover:shadow"
                        >
                            Get early access
                        </Link>
                    )}
                </div>

                <div className="flex items-center gap-2 lg:hidden">
                    <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="rounded-full border border-stone-200/80 bg-white/70 p-2.5 text-slate-700 transition hover:bg-white focus:outline-none"
                        aria-label="Toggle Navigation"
                        aria-expanded={mobileMenuOpen}
                    >
                        {mobileMenuOpen ? (
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        ) : (
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            {mobileMenuOpen && (
                <div className="mx-3 mb-3 rounded-2xl border border-white/85 bg-white/80 px-6 py-4 shadow-[0_8px_28px_rgba(27,39,57,0.08)] backdrop-blur-xl animate-in slide-in-from-top duration-200 sm:mx-5 lg:hidden">
                    <div className="flex flex-col space-y-3">
                        {navLinks.map((link) => {
                            const isActive = (landingPage ? landingActive : active) === link.id;
                            return (
                                <Link
                                    key={link.id}
                                    href={link.href}
                                    onClick={(event) => {
                                        handleLandingNavigation(event, link.id);
                                        setMobileMenuOpen(false);
                                    }}
                                    className={`py-2 text-sm font-semibold transition ${
                                        isActive ? 'text-[#1C2421] font-bold' : 'text-slate-600 hover:text-[#1C2421]'
                                    }`}
                                >
                                    {link.label}
                                </Link>
                            );
                        })}

                        <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
                            {landingPage ? (
                                <Link
                                    href={user ? '/donors' : '/login'}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="w-full rounded-full bg-[#0E4735] py-3 text-center text-xs font-bold text-white shadow-sm"
                                >
                                    {user ? 'Manage donations' : 'Log in'}
                                </Link>
                            ) : user ? (
                                <>
                                    <Link
                                        href="/donation-tracking"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="w-full rounded-full bg-stone-100 py-2.5 text-center text-xs font-semibold text-slate-700"
                                    >
                                        Donation journeys
                                    </Link>
                                    {!viewAs?.active && (
                                        <LogoutConfirmationButton
                                            className="w-full text-center py-2.5 rounded-full bg-slate-100 text-xs font-bold text-red-600 hover:bg-red-50"
                                        >
                                            Log out ({user.name})
                                        </LogoutConfirmationButton>
                                    )}
                                </>
                            ) : (
                                <Link
                                    href="/inventory"
                                    className="w-full text-center py-3 rounded-full bg-[#0E4735] text-white text-xs font-bold shadow-sm"
                                >
                                    Get early access
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </header>
        </>
    );
}
