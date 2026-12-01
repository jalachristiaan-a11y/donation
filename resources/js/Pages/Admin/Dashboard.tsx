import AppNavbar from '@/Components/AppNavbar';
import { PageProps } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface ActivityRow {
    id: number;
    type: string;
    title: string;
    detail: string;
    date: string;
    href: string;
}

interface ReportProps {
    timeframe: 'all' | 'year' | '30days';
    categoryId: number | null;
    summary: {
        activeDonors: number;
        totalDonors: number;
        donations: number;
        itemsReceived: number;
        itemsInStock: number;
        itemsDistributed: number;
        recipientsHelped: number;
        pendingInquiries: number;
        averageItemsPerDonation: number;
    };
    chart: { label: string; donations: number; distributions: number }[];
    lowStockCategories: { id: number; name: string; stock: number; threshold: number }[];
    topCategories: { id: number; name: string; donated: number; stock: number }[];
    categoryOptions: { id: number; name: string }[];
    recentActivity: ActivityRow[];
}

function formatNumber(value: number): string {
    return new Intl.NumberFormat().format(value);
}

function AnimatedMetricValue({ value, suffix = '' }: { value: number; suffix?: string }) {
    const [displayValue, setDisplayValue] = useState(0);

    useEffect(() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) {
            setDisplayValue(value);
            return;
        }

        let frame = 0;
        const duration = 700;
        const startedAt = performance.now();

        const animate = (now: number) => {
            const progress = Math.min((now - startedAt) / duration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            setDisplayValue(value * easedProgress);

            if (progress < 1) {
                frame = window.requestAnimationFrame(animate);
            }
        };

        frame = window.requestAnimationFrame(animate);
        return () => window.cancelAnimationFrame(frame);
    }, [value]);

    return <>{formatNumber(displayValue)}{suffix}</>;
}

function ActivityChart({ data }: { data: ReportProps['chart'] }) {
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
            <svg viewBox="0 0 600 205" className="h-[220px] w-full overflow-visible" role="img" aria-label="Monthly donations and distributions chart">
                {[0, 1, 2, 3].map((line) => {
                    const y = 34 + line * 42;
                    const value = Math.round(maximum * (1 - line / 3));
                    return (
                        <g key={line}>
                            <text x="0" y={y + 3} className="fill-slate-400" fontSize="10">{formatNumber(value)}</text>
                            <line x1="34" y1={y} x2="590" y2={y} stroke="#edf0f5" strokeDasharray={line === 3 ? '0' : '3 5'} />
                        </g>
                    );
                })}
                <path className="threadshare-dashboard-chart-line" d={pathFor(data.map((month) => month.donations))} fill="none" stroke="#0E4735" strokeWidth="3" strokeLinecap="round" />
                <path className="threadshare-dashboard-chart-line threadshare-dashboard-chart-line--delayed" d={pathFor(data.map((month) => month.distributions))} fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
                {data.map((month, index) => {
                    const x = data.length <= 1 ? 300 : 34 + (index * 532) / (data.length - 1);
                    return <text key={`${month.label}-${index}`} x={x} y="194" textAnchor="middle" className="fill-slate-400" fontSize="9">{month.label}</text>;
                })}
            </svg>
        </div>
    );
}

function MetricCard({
    label,
    value,
    suffix,
    detail,
    icon,
}: {
    label: string;
    value: number;
    suffix?: string;
    detail: string;
    icon: string;
}) {
    return (
        <article className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_3px_12px_rgba(27,39,57,0.035)] sm:p-5">
            <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-500" aria-hidden="true">{icon}</span>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-[#1C2421]" aria-label={`${formatNumber(value)}${suffix ?? ''}`}>
                <AnimatedMetricValue value={value} suffix={suffix} />
            </p>
            <p className="mt-1 text-[10px] text-slate-400">{detail}</p>
        </article>
    );
}

export default function AdminDashboard({ report }: { report: ReportProps }) {
    const { auth } = usePage<PageProps>().props;
    const [showFilters, setShowFilters] = useState(false);
    const [showDetails, setShowDetails] = useState(true);
    const userName = auth.user.name || 'Admin';
    const query = new URLSearchParams({
        timeframe: report.timeframe,
        ...(report.categoryId ? { category: String(report.categoryId) } : {}),
    });

    const updateFilter = (key: 'timeframe' | 'category', value: string) => {
        const next: Record<string, string> = {
            timeframe: report.timeframe,
            ...(report.categoryId ? { category: String(report.categoryId) } : {}),
            [key]: value,
        };
        if (!next.category) delete next.category;
        router.get('/admin/dashboard', next, { preserveState: true, preserveScroll: true, replace: true });
    };

    return (
        <div className="threadshare-theme threadshare-admin-theme threadshare-admin-dashboard min-h-screen font-sans">
            <Head title="Admin Dashboard - ThreadShare" />
            <AppNavbar active="home" />

            <main className="min-h-screen">
                <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6 lg:p-8">
                    <header className="threadshare-dashboard-enter flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-[#1C2421] sm:text-2xl">Welcome back, {userName.split(' ')[0]}!</h1>
                            <p className="mt-1 text-xs text-slate-500">Here’s your current donation intake and distribution overview.</p>
                        </div>
                        <a
                            href={`/admin/reports/download?${query.toString()}`}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm hover:bg-slate-50"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.75v11.5m0 0 4-4m-4 4-4-4M4.5 16v3.25A1.25 1.25 0 0 0 5.75 20.5h12.5a1.25 1.25 0 0 0 1.25-1.25V16" />
                            </svg>
                            Export report
                        </a>
                    </header>

                    {showFilters && (
                        <section aria-label="Dashboard filters" className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
                            <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
                                Time period
                                <select value={report.timeframe} onChange={(event) => updateFilter('timeframe', event.target.value)} className="h-10 rounded-lg border-slate-200 text-sm text-slate-800">
                                    <option value="all">All-time</option>
                                    <option value="year">This year</option>
                                    <option value="30days">Last 30 days</option>
                                </select>
                            </label>
                            <label className="flex flex-col gap-1 text-xs font-medium text-slate-500">
                                Clothing category
                                <select value={report.categoryId ?? ''} onChange={(event) => updateFilter('category', event.target.value)} className="h-10 rounded-lg border-slate-200 text-sm text-slate-800">
                                    <option value="">All categories</option>
                                    {report.categoryOptions.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                                </select>
                            </label>
                        </section>
                    )}

                    <section className="threadshare-dashboard-enter threadshare-dashboard-enter--1 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <MetricCard
                            label="Average donated bundle"
                            value={report.summary.averageItemsPerDonation}
                            suffix=" items"
                            detail={`${formatNumber(report.summary.donations)} donation batches recorded`}
                            icon="▣"
                        />
                        <MetricCard
                            label="Total inflow items"
                            value={report.summary.itemsReceived}
                            detail={`${formatNumber(report.summary.itemsInStock)} currently in stock`}
                            icon="▤"
                        />
                        <MetricCard
                            label="Recipients helped"
                            value={report.summary.recipientsHelped}
                            detail={`${formatNumber(report.summary.itemsDistributed)} items distributed`}
                            icon="◎"
                        />
                    </section>

                    <section className="threadshare-dashboard-enter threadshare-dashboard-enter--2 grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,.85fr)]">
                        <article className="threadshare-dashboard-card rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_3px_12px_rgba(27,39,57,0.035)] sm:p-5">
                            <div className="mb-1 flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-sm font-bold text-[#1C2421]">Donations over time</h2>
                                    <p className="mt-1 text-[10px] text-slate-400">Monthly donation intake and distributions</p>
                                </div>
                                <div className="flex items-center gap-3 text-[10px] text-slate-500">
                                    <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#0E4735]" />Intake</span>
                                    <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-amber-600" />Distributed</span>
                                    <button type="button" onClick={() => setShowFilters((visible) => !visible)} aria-label="Toggle chart filters" className="rounded-md px-1.5 py-1 text-base leading-none text-slate-400 hover:bg-slate-50">···</button>
                                </div>
                            </div>
                            <ActivityChart data={report.chart} />
                        </article>

                        <article className="threadshare-dashboard-card rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_3px_12px_rgba(27,39,57,0.035)] sm:p-5">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <h2 className="text-sm font-bold text-[#1C2421]">Top donated categories</h2>
                                    <p className="mt-1 text-[10px] text-slate-400">Clothing items by category</p>
                                </div>
                                <a href="/categories" className="shrink-0 text-[10px] font-semibold text-slate-400 hover:text-slate-700">See all items</a>
                            </div>
                            {report.topCategories.length ? (
                                <ul className="mt-4 divide-y divide-slate-100">
                                    {report.topCategories.map((category, index) => (
                                        <li key={category.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E9EDE8] text-sm font-bold text-[#0E4735]" aria-hidden="true">
                                                {category.name.charAt(0).toUpperCase()}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-[11px] font-semibold text-slate-800">{category.name}</span>
                                                <span className="mt-0.5 block text-[9px] text-slate-400">{formatNumber(category.donated)} items donated</span>
                                            </span>
                                            <span className={`shrink-0 rounded-full px-2 py-1 text-[8px] font-semibold ${category.stock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                                                {category.stock > 0 ? 'Available' : 'Out of stock'}
                                            </span>
                                            <span className="hidden w-16 text-right text-[9px] text-slate-400 sm:block">{formatNumber(category.stock)} in stock</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-4 rounded-lg bg-slate-50 p-4 text-xs text-slate-500">No donated items match this period.</p>
                            )}
                        </article>
                    </section>

                    <section className="threadshare-dashboard-enter threadshare-dashboard-enter--3 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_3px_12px_rgba(27,39,57,0.035)]">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
                            <div>
                                <h2 className="text-sm font-bold text-[#1C2421]">Latest donations &amp; outflow</h2>
                                <p className="mt-1 text-[10px] text-slate-400">Recent donations, distributions, and inquiry updates</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button type="button" aria-pressed={!showDetails} onClick={() => setShowDetails((visible) => !visible)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-medium text-slate-600 hover:bg-slate-50">
                                    Customize
                                </button>
                                <button type="button" onClick={() => setShowFilters((visible) => !visible)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-medium text-slate-600 hover:bg-slate-50">
                                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M4 5h16l-6.5 7.5v5L10.5 20v-7.5z" /></svg>
                                    Filter
                                </button>
                                <a href={`/admin/reports/download?${query.toString()}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-medium text-slate-600 hover:bg-slate-50">
                                    Export
                                </a>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[700px] text-left">
                                <thead className="bg-slate-50/70 text-[9px] font-medium text-slate-400">
                                    <tr>
                                        <th className="px-5 py-3">Activity</th>
                                        <th className="px-4 py-3">Donor / partner</th>
                                        <th className="px-4 py-3">Date</th>
                                        {showDetails && <th className="px-4 py-3">Details</th>}
                                        <th className="px-4 py-3">Type</th>
                                        <th className="px-5 py-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {report.recentActivity.map((activity) => (
                                        <tr key={`${activity.type}-${activity.id}`} className="text-[10px] text-slate-600">
                                            <td className="px-5 py-3.5 font-semibold text-slate-800">{activity.type}</td>
                                            <td className="px-4 py-3.5">{activity.title}</td>
                                            <td className="whitespace-nowrap px-4 py-3.5">{activity.date}</td>
                                            {showDetails && <td className="px-4 py-3.5">{activity.detail}</td>}
                                            <td className="px-4 py-3.5">
                                                <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${activity.type.includes('Distribution') ? 'bg-stone-100 text-stone-700' : activity.type.includes('Inquiry') ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-800'}`}>
                                                    {activity.type.replace(' recorded', '').replace(' received', '')}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-right"><a href={activity.href} className="font-semibold text-[#0E4735] hover:underline">View</a></td>
                                        </tr>
                                    ))}
                                    {!report.recentActivity.length && (
                                        <tr><td colSpan={showDetails ? 6 : 5} className="px-5 py-10 text-center text-xs text-slate-400">No recent activity found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {report.lowStockCategories.length > 0 && (
                        <aside className="threadshare-dashboard-enter threadshare-dashboard-enter--4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                            <strong>Inventory attention:</strong>
                            {report.lowStockCategories.map((category) => (
                                <a
                                    key={category.id}
                                    href={`/inventory?category_id=${category.id}&status=in_stock`}
                                    className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] underline-offset-2 hover:underline"
                                >
                                    {category.name} · {category.stock} of {category.threshold} alert limit
                                </a>
                            ))}
                        </aside>
                    )}
                </div>
            </main>
        </div>
    );
}
