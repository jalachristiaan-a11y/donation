import AppNavbar from '@/Components/AppNavbar';
import { Head, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface LowStockCategory {
    id: number;
    name: string;
    stock: number;
    threshold: number;
}

interface ActivityMonth {
    label: string;
    donations: number;
    distributions: number;
}

interface DashboardSummary {
    donations: number;
    itemsInStock: number;
    itemsDistributed: number;
    recipientsHelped: number;
    pendingInquiries: number;
}

function formatNumber(value: number): string {
    return new Intl.NumberFormat().format(value);
}

function AnimatedValue({ value }: { value: number }) {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setDisplayValue(value);
            return;
        }

        const startedAt = performance.now();
        let frame = 0;
        const animate = (now: number) => {
            const progress = Math.min((now - startedAt) / 650, 1);
            setDisplayValue(Math.round(value * (1 - Math.pow(1 - progress, 3))));
            if (progress < 1) frame = window.requestAnimationFrame(animate);
        };

        frame = window.requestAnimationFrame(animate);
        return () => window.cancelAnimationFrame(frame);
    }, [value]);

    return <>{formatNumber(displayValue)}</>;
}

function ActivityChart({ data }: { data: ActivityMonth[] }) {
    const maximum = Math.max(1, ...data.flatMap((month) => [month.donations, month.distributions]));
    const pointsFor = (values: number[]) => values.map((value, index) => ({
        x: data.length <= 1 ? 300 : 34 + (index * 532) / (data.length - 1),
        y: 158 - (value / maximum) * 124,
    }));
    const pathFor = (values: number[]) => {
        const points = pointsFor(values);
        if (!points.length) return '';
        return points.reduce((path, point, index) => {
            if (index === 0) return `M ${point.x} ${point.y}`;
            const previous = points[index - 1];
            const middle = (previous.x + point.x) / 2;
            return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
        }, '');
    };

    return (
        <div className="min-w-0">
            <svg viewBox="0 0 600 205" className="h-[220px] w-full overflow-visible" role="img" aria-label="Monthly donations and distributions over the past year">
                {[0, 1, 2, 3].map((line) => {
                    const y = 34 + line * 42;
                    return (
                        <g key={line}>
                            <text x="0" y={y + 3} className="fill-slate-400" fontSize="10">
                                {formatNumber(Math.round(maximum * (1 - line / 3)))}
                            </text>
                            <line x1="34" y1={y} x2="590" y2={y} stroke="#edf0f5" strokeDasharray={line === 3 ? '0' : '3 5'} />
                        </g>
                    );
                })}
                <path className="threadshare-dashboard-chart-line" d={pathFor(data.map((month) => month.donations))} fill="none" stroke="#0E4735" strokeWidth="3" strokeLinecap="round" />
                <path className="threadshare-dashboard-chart-line threadshare-dashboard-chart-line--delayed" d={pathFor(data.map((month) => month.distributions))} fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
                {data.map((month, index) => {
                    const x = data.length <= 1 ? 300 : 34 + (index * 532) / (data.length - 1);
                    return (
                        <text key={`${month.label}-${index}`} x={x} y="194" textAnchor="middle" className="fill-slate-400" fontSize="9">
                            {month.label}
                        </text>
                    );
                })}
            </svg>
        </div>
    );
}

export default function Dashboard({
    lowStockCategories = [],
    summary = { donations: 0, itemsInStock: 0, itemsDistributed: 0, recipientsHelped: 0, pendingInquiries: 0 },
    activityChart = [],
}: {
    lowStockCategories?: LowStockCategory[];
    summary?: DashboardSummary;
    activityChart?: ActivityMonth[];
}) {
    return (
        <div className="threadshare-theme threadshare-admin-theme threadshare-admin-dashboard min-h-screen font-sans">
            <Head title="Staff Dashboard - ThreadShare" />
            <AppNavbar active="home" />

            <main className="mx-auto w-full max-w-[1120px]">
                <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                    <header className="threadshare-dashboard-enter flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-[#1C2421] sm:text-2xl">Staff dashboard</h1>
                            <p className="mt-1 text-xs text-slate-500">A live snapshot of donations, inventory, and distributions.</p>
                        </div>
                    </header>

                    <section className="threadshare-dashboard-enter threadshare-dashboard-enter--1 grid gap-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-4" aria-label="Donation and distribution overview">
                        <article className="threadshare-dashboard-card min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_3px_12px_rgba(27,39,57,0.035)] sm:p-5">
                            <div className="mb-1 flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-sm font-bold text-[#1C2421]">Donation flow</h2>
                                    <p className="mt-1 text-[10px] text-slate-400">Monthly donations received and items distributed · last 12 months</p>
                                </div>
                                <div className="flex items-center gap-3 text-[10px] text-slate-500">
                                    <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#0E4735]" />Donations</span>
                                    <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-amber-600" />Distributed</span>
                                </div>
                            </div>
                            <ActivityChart data={activityChart} />
                        </article>
                        <div className="col-span-2 grid min-w-0 grid-cols-2 grid-rows-2 gap-3 lg:col-span-1 lg:gap-4">
                            {[
                                { label: 'Donation batches', value: summary.donations, href: '/donors', detail: 'Recorded in the system' },
                                { label: 'Items in stock', value: summary.itemsInStock, href: '/inventory', detail: 'Available to distribute' },
                                { label: 'Items distributed', value: summary.itemsDistributed, href: '/distribute', detail: 'Across all distributions' },
                                { label: 'Recipients helped', value: summary.recipientsHelped, href: '/recipients', detail: `${formatNumber(summary.pendingInquiries)} pending inquiries` },
                            ].map((metric) => (
                                <Link
                                    key={metric.label}
                                    href={metric.href}
                                    className="threadshare-dashboard-card flex min-h-28 flex-col justify-center rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_3px_12px_rgba(27,39,57,0.035)] sm:min-h-32 sm:p-4"
                                >
                                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{metric.label}</span>
                                    <span className="mt-3 block text-2xl font-bold tracking-tight text-[#1C2421]" aria-label={`${formatNumber(metric.value)} ${metric.label}`}>
                                        <AnimatedValue value={metric.value} />
                                    </span>
                                    <span className="mt-1 block text-[10px] text-slate-400">{metric.detail}</span>
                                </Link>
                            ))}
                        </div>
                    </section>

                    <section className="threadshare-dashboard-enter threadshare-dashboard-enter--2">
                        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_12px_rgba(27,39,57,0.035)]">
                            <h2 className="text-sm font-bold text-[#1C2421]">Needs attention</h2>
                            <p className="mt-1 text-[10px] text-slate-400">Items that may need a follow-up</p>
                            <Link href="/donation-inquiries" className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 transition hover:bg-amber-100">
                                <span>
                                    <span className="block text-xs font-semibold text-amber-950">Pending inquiries</span>
                                    <span className="mt-1 block text-[10px] text-amber-800">Review donation requests</span>
                                </span>
                                <span className="text-lg font-bold tabular-nums text-amber-950">{formatNumber(summary.pendingInquiries)}</span>
                            </Link>
                            <Link href="/categories" className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-[#f2f5f2] px-4 py-3 transition hover:bg-[#e9ede8]">
                                <span>
                                    <span className="block text-xs font-semibold text-[#1C2421]">Low stock categories</span>
                                    <span className="mt-1 block text-[10px] text-slate-500">Check availability and thresholds</span>
                                </span>
                                <span className="text-xs font-semibold text-[#0E4735]">Review</span>
                            </Link>
                        </article>
                    </section>

                    {lowStockCategories.length > 0 && (
                        <section aria-labelledby="low-stock-heading" className="threadshare-dashboard-enter threadshare-dashboard-enter--3 rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm sm:p-6">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 id="low-stock-heading" className="text-lg font-semibold text-amber-950">Low stock alerts</h2>
                                    <p className="mt-1 text-sm text-amber-900">These categories are at or below their alert limits.</p>
                                </div>
                                <Link href="/categories" className="text-sm font-semibold text-[#0E4735] underline underline-offset-2">
                                    Manage alert limits
                                </Link>
                            </div>
                            <ul className="mt-4 divide-y divide-amber-200">
                                {lowStockCategories.map((category) => (
                                    <li key={category.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div>
                                            <p className="font-semibold text-amber-950">{category.name}</p>
                                            <p className="text-sm text-amber-900">
                                                {category.stock} available · alert limit {category.threshold}
                                            </p>
                                        </div>
                                        <Link
                                            href={`/inventory?category_id=${category.id}&status=in_stock`}
                                            className="rounded-lg border border-amber-800/30 bg-white px-3 py-2 text-sm font-semibold text-[#0E4735] hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                        >
                                            View stock
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    <section className="threadshare-dashboard-enter threadshare-dashboard-enter--4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Staff workspace shortcuts">
                        <Link
                            href="/inventory"
                            className="group block rounded-xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-[#0E4735] hover:shadow-md"
                        >
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0E4735] text-white shrink-0">
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                </div>
                                <div>
                                    <h4 className="text-base font-bold text-[#1C2421] group-hover:text-[#0E4735]">
                                        Inventory →
                                    </h4>
                                    <p className="mt-1 text-sm text-gray-500">
                                        View and add donated clothing.
                                    </p>
                                </div>
                            </div>
                        </Link>

                        <Link
                            href="/donors"
                            className="group block rounded-xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-[#0E4735] hover:shadow-md"
                        >
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0E4735] text-white shrink-0">
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                                    </svg>
                                </div>
                                <div>
                                    <h4 className="text-base font-bold text-[#1C2421] group-hover:text-[#0E4735]">
                                        Donors →
                                    </h4>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Save donor contact details and donation history.
                                    </p>
                                </div>
                            </div>
                        </Link>

                        <Link
                            href="/distribute"
                            className="group block rounded-xl border border-stone-200 bg-white p-6 shadow-sm transition hover:border-[#0E4735] hover:shadow-md sm:col-span-2 lg:col-span-1"
                        >
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0E4735] text-white shrink-0">
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                                    </svg>
                                </div>
                                <div>
                                    <h4 className="text-base font-bold text-[#1C2421] group-hover:text-[#0E4735]">
                                        Distribution →
                                    </h4>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Record clothing given to recipients.
                                    </p>
                                </div>
                            </div>
                        </Link>
                    </section>

                    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                        <h3 className="text-xl font-semibold">How the donation process works</h3>
                        <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                { title: 'Add a donor', detail: 'Save the person or group giving the clothes.', href: '/donors' },
                                { title: 'Receive clothing', detail: 'Choose the donor, item type, size, and quantity.', href: '/inventory' },
                                { title: 'Add a recipient', detail: 'Register the family or organization receiving items.', href: '/recipients' },
                                { title: 'Record a handout', detail: 'Select the recipient and exact items leaving stock.', href: '/distribute' },
                            ].map((step, index) => (
                                <li key={step.title} className="flex gap-3">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E9EDE8] text-sm font-semibold text-[#0E4735]">
                                        {index + 1}
                                    </span>
                                    <div>
                                        <Link href={step.href} className="font-semibold text-[#1C2421] hover:text-[#0E4735]">
                                            {step.title}
                                        </Link>
                                        <p className="mt-1 text-sm text-gray-500">{step.detail}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <p className="mt-5 border-t border-stone-100 pt-4 text-sm text-gray-500">
                            Add or change clothing categories whenever you need them from the Categories page.
                        </p>
                    </section>
                </div>
            </main>
        </div>
    );
}
