import AppNavbar from '@/Components/AppNavbar';
import React, { useState } from 'react';
import { Head, useForm, Link, router } from '@inertiajs/react';
import axios from 'axios';

interface Donor {
    donor_id: number;
    first_name: string;
    last_name: string;
    phone?: string;
    email?: string;
    address?: string;
    is_active: boolean;
    donor_type?: 'Individual' | 'Recurring' | 'Corporate Lead' | string;
    batches_count?: number;
    garments_count?: number;
    last_donation?: string;
    batch_ref?: string;
    preferences?: string;
    avatar?: string;
}

interface Props {
    donors?: Donor[];
    activeDonorsCount?: number;
    monthlyBatchesCount?: number;
    [key: string]: any;
}

interface DonorHistoryItem {
    id: number;
    name: string;
    size: string | null;
    status: string;
    recipient_name: string | null;
    distribution_date: string | null;
}

interface DonorHistoryUpdate {
    label: string;
    message: string | null;
    created_at: string;
    photo_url: string | null;
    photo_permission_confirmed: boolean;
}

interface DonorHistoryDonation {
    id: number;
    tracking_code: string | null;
    tracking_status: string;
    status_label: string;
    next_status: string | null;
    can_advance: boolean;
    can_dispatch: boolean;
    item_count: number;
    distributed_item_count: number;
    distribution_percent: number;
    donation_date: string;
    items: DonorHistoryItem[];
    updates: DonorHistoryUpdate[];
}

interface DonorHistory {
    donations: DonorHistoryDonation[];
}

const donationStages = [
    { key: 'received', label: 'Received' },
    { key: 'processing_cleaned', label: 'Processing & cleaning' },
    { key: 'packaged', label: 'Packed for distribution' },
    { key: 'in_inventory', label: 'In inventory' },
    { key: 'dispatched', label: 'Dispatched' },
    { key: 'delivered', label: 'Delivery confirmed' },
];

function DonorStatusIcon({ isActive, updating }: { isActive: boolean; updating: boolean }) {
    if (updating) {
        return (
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-75" fill="currentColor" d="M12 3a9 9 0 0 1 9 9h-3a6 6 0 0 0-6-6V3Z" />
            </svg>
        );
    }

    return (
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="9" cy="5.5" r="4" />
            <path d="M2.5 20.5v-1.2A6.3 6.3 0 0 1 8.8 13h.8a6.2 6.2 0 0 1 4.1 1.5 6.7 6.7 0 0 0-1.2 3.8c0 .8.2 1.5.4 2.2H2.5Z" />
            {isActive ? (
                <>
                    <circle cx="18" cy="17.5" r="5.5" />
                    <path d="m16.1 15.6 3.8 3.8m0-3.8-3.8 3.8" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
                </>
            ) : (
                <>
                    <circle cx="18" cy="17.5" r="5.5" />
                    <path d="M18 14.8v5.4m-2.7-2.7h5.4" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
                </>
            )}
        </svg>
    );
}

export default function DonorsIndex({
    donors = [],
}: Props) {
    const [searchQuery, setSearchQuery] = useState('');
    const [showRegisterModal, setShowRegisterModal] = useState(false);
    const [sortBy, setSortBy] = useState<'recent' | 'batches'>('recent');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
    const [currentPage, setCurrentPage] = useState(1);
    const [updatingDonorId, setUpdatingDonorId] = useState<number | null>(null);
    const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null);
    const [donorHistory, setDonorHistory] = useState<DonorHistory | null>(null);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState<string | null>(null);
    const [progressingDonationId, setProgressingDonationId] = useState<number | null>(null);
    const [progressError, setProgressError] = useState<string | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        first_name: '',
        last_name: '',
        phone: '',
        email: '',
        address: '',
        donor_type: 'Individual',
    });

    const handleRegister = (e: React.FormEvent) => {
        e.preventDefault();
        post('/donors', {
            onSuccess: () => {
                reset();
                setShowRegisterModal(false);
            },
        });
    };

    const toggleDonorStatus = (donor: Donor) => {
        const nextIsActive = !donor.is_active;
        const action = nextIsActive ? 'reactivate' : 'deactivate';
        if (!window.confirm(`Are you sure you want to ${action} ${donor.first_name} ${donor.last_name}? Existing donation history will be kept.`)) {
            return;
        }

        setUpdatingDonorId(donor.donor_id);
        router.patch(`/donors/${donor.donor_id}/status`, { is_active: nextIsActive }, {
            preserveScroll: true,
            onFinish: () => setUpdatingDonorId(null),
        });
    };

    const loadDonorHistory = (donor: Donor) => {
        setSelectedDonor(donor);
        setDonorHistory(null);
        setHistoryError(null);
        setProgressError(null);
        setHistoryLoading(true);
        axios.get<DonorHistory>(`/donors/${donor.donor_id}/history`)
            .then(({ data: history }) => setDonorHistory(history))
            .catch(() => setHistoryError('Could not load this donor’s donation history. Please try again.'))
            .finally(() => setHistoryLoading(false));
    };

    const advanceDonation = (donation: DonorHistoryDonation) => {
        if (!donation.next_status || !selectedDonor) return;

        setProgressError(null);
        setProgressingDonationId(donation.id);
        router.post(`/donation-tracking/${donation.id}/updates`, {
            status: donation.next_status,
        }, {
            preserveScroll: true,
            onSuccess: () => loadDonorHistory(selectedDonor),
            onError: (errors) => setProgressError(errors.status ?? 'The donation process could not be updated. Please try again.'),
            onFinish: () => setProgressingDonationId(null),
        });
    };

    const safeDonors = Array.isArray(donors) ? donors : [];

    const filteredDonors = safeDonors.filter((d) => {
        const fullName = `${d.first_name || ''} ${d.last_name || ''}`.toLowerCase();
        const query = searchQuery.toLowerCase();
        return (
            fullName.includes(query) ||
            (d.email && d.email.toLowerCase().includes(query)) ||
            (d.phone && d.phone.includes(query)) ||
            (d.address && d.address.toLowerCase().includes(query))
        );
    });

    const sortedDonors = [...filteredDonors].sort((a, b) => {
        if (sortBy === 'batches') {
            return (b.batches_count || 0) - (a.batches_count || 0);
        }
        return b.donor_id - a.donor_id;
    });

    const pageSize = 4;
    const pageCount = Math.max(1, Math.ceil(sortedDonors.length / pageSize));
    const visibleDonors = sortedDonors.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const visibleBatchCount = visibleDonors.reduce((total, donor) => total + (donor.batches_count || 0), 0);
    const visibleGarmentCount = visibleDonors.reduce((total, donor) => total + (donor.garments_count || 0), 0);

    return (
        <div className="threadshare-theme threadshare-admin-theme min-h-screen font-sans">
            <Head title="ThreadShare - Donors" />
            <AppNavbar active="donors" />

            <main className="mx-auto w-full max-w-[1120px] space-y-6 p-6 sm:p-8 lg:p-10">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2421]">Donors</h1>
                        <p className="mt-1 text-sm text-slate-500">{safeDonors.length} registered donors</p>
                    </div>
                    <label className="relative hidden w-36 sm:block">
                        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m21 21-4.5-4.5m2-5.25a7.25 7.25 0 1 1-14.5 0 7.25 7.25 0 0 1 14.5 0Z" />
                            </svg>
                        </span>
                        <input
                            type="search"
                            aria-label="Search donors"
                            value={searchQuery}
                            onChange={(event) => {
                                setSearchQuery(event.target.value);
                                setCurrentPage(1);
                            }}
                            placeholder="Search"
                            className="h-10 w-full rounded-lg border-0 bg-white pl-9 pr-3 text-sm shadow-sm placeholder:text-slate-400"
                        />
                    </label>
                </div>

                <section aria-label="Donor overview" className="grid gap-5 rounded-[22px] bg-white px-5 py-5 shadow-[0_8px_28px_rgba(51,65,112,0.04)] sm:grid-cols-3 sm:px-7">
                    {[
                        {
                            label: 'Registered donors',
                            value: safeDonors.length,
                            detail: 'Registered in total',
                            icon: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0z" /><path d="M16 5.5a3 3 0 0 1 0 5.5m.5 3a5 5 0 0 1 4 5" /></>,
                        },
                        {
                            label: 'Batches shown',
                            value: visibleBatchCount,
                            detail: 'Across shown donors',
                            icon: <><circle cx="12" cy="7.5" r="3.25" /><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0z" /><path d="m15 15 2 2 3.5-3.5" /></>,
                        },
                        {
                            label: 'Garments shown',
                            value: visibleGarmentCount,
                            detail: 'Across shown donors',
                            icon: <><rect x="3.75" y="4.5" width="16.5" height="12" rx="1.8" /><path d="M8 20h8m-4-3.5V20" /></>,
                        },
                    ].map((stat, index) => (
                        <div key={stat.label} className={`flex items-center gap-3.5 ${index > 0 ? 'border-t border-slate-100 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0' : ''}`}>
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
                                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24" aria-hidden="true">{stat.icon}</svg>
                            </span>
                            <div>
                                <p className="text-xs text-slate-500">{stat.label}</p>
                                <p className="mt-1 text-2xl font-semibold leading-none text-slate-800">{stat.value}</p>
                                <p className="mt-1.5 text-xs text-slate-500">{stat.detail}</p>
                            </div>
                        </div>
                    ))}
                </section>

                <section className="rounded-[22px] bg-white p-5 shadow-[0_8px_28px_rgba(51,65,112,0.04)] sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-semibold text-slate-800">All Donors</h2>
                            <p className="mt-1 text-sm font-medium text-emerald-600">Donor list</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowRegisterModal(true)}
                            className="flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#0E4735] px-4 text-sm font-semibold text-white shadow-sm hover:bg-emerald-950"
                        >
                            <span aria-hidden="true">+</span>
                            Add donor
                        </button>
                    </div>

                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                        <label className="relative min-w-0 flex-1">
                            <span className="sr-only">Search donors by name, phone, email, or address</span>
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(event) => {
                                    setSearchQuery(event.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Search by name, phone, email, or address..."
                                className="h-11 w-full rounded-lg border-0 bg-[#f7f9fd] px-3 text-sm placeholder:text-slate-400"
                            />
                        </label>
                        <label className="relative">
                            <span className="sr-only">Sort donors</span>
                            <select
                                value={sortBy}
                                onChange={(event) => {
                                    setSortBy(event.target.value as 'recent' | 'batches');
                                    setCurrentPage(1);
                                }}
                                className="h-11 w-full min-w-36 appearance-none rounded-lg border-0 bg-[#f7f9fd] px-3 pr-8 text-sm text-slate-700 sm:w-40"
                            >
                                <option value="recent">Most Recent</option>
                                <option value="batches">Most Batches</option>
                            </select>
                            <svg className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="m7 10 5 5 5-5" /></svg>
                        </label>
                        <div role="group" aria-label="Donor view" className="flex h-10 w-fit items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                aria-label="Grid view"
                                aria-pressed={viewMode === 'grid'}
                                title="Grid view"
                                className={`flex h-8 w-9 items-center justify-center rounded-lg ${viewMode === 'grid' ? 'bg-[#e9edea] text-[#164b39]' : 'text-slate-500 hover:bg-slate-50'}`}
                            >
                                <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                    <rect x="1" y="1" width="6" height="6" rx="1" />
                                    <rect x="9" y="1" width="6" height="6" rx="1" />
                                    <rect x="1" y="9" width="6" height="6" rx="1" />
                                    <rect x="9" y="9" width="6" height="6" rx="1" />
                                </svg>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                aria-label="List view"
                                aria-pressed={viewMode === 'list'}
                                title="List view"
                                className={`flex h-8 w-9 items-center justify-center rounded-lg ${viewMode === 'list' ? 'bg-[#e9edea] text-[#164b39]' : 'text-slate-500 hover:bg-slate-50'}`}
                            >
                                <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                                    <rect x="1" y="2" width="2" height="2" rx=".5" />
                                    <rect x="5" y="2" width="10" height="2" rx=".5" />
                                    <rect x="1" y="7" width="2" height="2" rx=".5" />
                                    <rect x="5" y="7" width="10" height="2" rx=".5" />
                                    <rect x="1" y="12" width="2" height="2" rx=".5" />
                                    <rect x="5" y="12" width="10" height="2" rx=".5" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    <div className={`mt-4 ${viewMode === 'grid' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : 'space-y-2'}`}>
                        {visibleDonors.length > 0 ? visibleDonors.map((donor) => (
                            <article
                                key={donor.donor_id}
                                className={`${viewMode === 'grid' ? 'flex h-full flex-col gap-3 rounded-xl border border-[#e9edf6] p-4' : 'flex items-center justify-between gap-4 rounded-xl border border-[#e9edf6] px-4 py-3'} ${donor.is_active ? '' : 'opacity-70'}`}
                            >
                                {viewMode === 'list' ? (
                                    <>
                                        <p className="min-w-0 truncate text-base font-semibold text-slate-800">
                                        {donor.first_name} {donor.last_name}
                                        </p>
                                        <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => loadDonorHistory(donor)}
                                            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-[#0E4735] hover:bg-emerald-50"
                                        >
                                            View
                                        </button>
                                        <button
                                            type="button"
                                            disabled={updatingDonorId === donor.donor_id}
                                            onClick={() => toggleDonorStatus(donor)}
                                            aria-label={`${donor.is_active ? 'Deactivate' : 'Reactivate'} ${donor.first_name} ${donor.last_name}`}
                                            title={donor.is_active ? 'Deactivate donor' : 'Reactivate donor'}
                                            className={`flex h-10 w-10 items-center justify-center rounded-lg border disabled:cursor-wait disabled:opacity-50 ${donor.is_active ? 'border-slate-200 text-[#1C2421] hover:border-red-200 hover:bg-red-50 hover:text-red-600' : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                                        >
                                            <DonorStatusIcon isActive={donor.is_active} updating={updatingDonorId === donor.donor_id} />
                                        </button>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="flex min-w-0 items-center gap-2.5">
                                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-semibold text-emerald-600">
                                            {donor.first_name ? donor.first_name[0] : 'D'}{donor.last_name ? donor.last_name[0] : ''}
                                        </span>
                                        <div className="min-w-0">
                                            <button type="button" onClick={() => loadDonorHistory(donor)} className="block max-w-full truncate text-left text-base font-semibold text-slate-800 hover:text-[#0E4735]">
                                                {donor.first_name} {donor.last_name}
                                            </button>
                                            <p className="truncate text-xs text-slate-500">{donor.email || donor.phone || 'No contact details'}</p>
                                            <p className="mt-1 text-[11px] text-slate-500">ID: #{donor.donor_id}</p>
                                        </div>
                                        <span className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${donor.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                            {donor.is_active ? donor.donor_type || 'Individual' : 'Inactive'}
                                        </span>
                                        </div>

                                        <div className="space-y-1.5 rounded-lg bg-[#f7f9fd] px-3 py-2.5 text-xs">
                                        <div className="flex justify-between gap-3">
                                            <span className="shrink-0 text-slate-500">Batches Recorded:</span>
                                            <span className="text-right font-medium text-slate-700">{donor.batches_count || 0} {donor.batches_count === 1 ? 'batch' : 'batches'} ({donor.garments_count || 0} {donor.garments_count === 1 ? 'garment' : 'garments'})</span>
                                        </div>
                                        <div className="flex justify-between gap-3">
                                            <span className="shrink-0 text-slate-500">Last Donation:</span>
                                            <span className="text-right text-slate-700">{donor.last_donation || 'No donations yet'}</span>
                                        </div>
                                        {donor.address && (
                                            <div className="flex justify-between gap-3">
                                                <span className="shrink-0 text-slate-500">Address:</span>
                                                <span className="max-w-[65%] truncate text-right text-slate-700">{donor.address}</span>
                                            </div>
                                        )}
                                        </div>

                                        <div className="mt-auto flex flex-row flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                                        <button type="button" onClick={() => loadDonorHistory(donor)} className="text-left font-medium text-[#0E4735] hover:underline">View details &amp; process</button>
                                        <Link href="/inventory" className="font-medium text-[#0E4735] hover:underline">View Stock</Link>
                                        <button
                                            type="button"
                                            disabled={updatingDonorId === donor.donor_id}
                                            onClick={() => toggleDonorStatus(donor)}
                                            aria-label={updatingDonorId === donor.donor_id
                                                ? `Updating ${donor.first_name} ${donor.last_name}`
                                                : donor.is_active
                                                    ? `Deactivate ${donor.first_name} ${donor.last_name}`
                                                    : `Reactivate ${donor.first_name} ${donor.last_name}`}
                                            title={updatingDonorId === donor.donor_id ? 'Updating' : donor.is_active ? 'Deactivate donor' : 'Reactivate donor'}
                                            className={`flex h-9 w-9 items-center justify-center rounded-lg border disabled:cursor-wait disabled:opacity-50 ${donor.is_active ? 'border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600' : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                                        >
                                            <DonorStatusIcon isActive={donor.is_active} updating={updatingDonorId === donor.donor_id} />
                                        </button>
                                        </div>
                                    </>
                                )}
                            </article>
                        )) : (
                            <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center">
                                <p className="text-sm font-medium text-slate-500">
                                    {searchQuery ? `No donors match "${searchQuery}"` : 'No donors yet.'}
                                </p>
                                <button type="button" onClick={() => setShowRegisterModal(true)} className="mt-4 rounded-lg bg-[#0E4735] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-950">
                                    Add donor
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                        <span>Showing {sortedDonors.length ? (currentPage - 1) * pageSize + 1 : 0}?{Math.min(currentPage * pageSize, sortedDonors.length)} of {sortedDonors.length} visible records</span>
                        {pageCount > 1 && (
                            <div className="flex items-center gap-2">
                                <button type="button" disabled={currentPage === 1} onClick={() => setCurrentPage((page) => page - 1)} className="rounded-md border border-slate-200 px-2.5 py-1.5 disabled:opacity-40">Previous</button>
                                <span>Page {currentPage} of {pageCount}</span>
                                <button type="button" disabled={currentPage === pageCount} onClick={() => setCurrentPage((page) => page + 1)} className="rounded-md border border-slate-200 px-2.5 py-1.5 disabled:opacity-40">Next</button>
                            </div>
                        )}
                    </div>
                </section>
            </main>

            {selectedDonor && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
                    onClick={() => setSelectedDonor(null)}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="donor-history-title"
                        className="max-h-[90vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <header className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Donor history</p>
                                <h2 id="donor-history-title" className="mt-1 text-xl font-bold text-[#1C2421]">
                                    {selectedDonor.first_name} {selectedDonor.last_name}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedDonor(null)}
                                aria-label="Close donor history"
                                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                            >
                                ✕
                            </button>
                        </header>
                        <dl className="grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="text-xs font-medium text-slate-500">Email</dt>
                                <dd className="mt-1 text-[#1C2421]">{selectedDonor.email || 'Not recorded'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-medium text-slate-500">Phone</dt>
                                <dd className="mt-1 text-[#1C2421]">{selectedDonor.phone || 'Not recorded'}</dd>
                            </div>
                            <div className="sm:col-span-2">
                                <dt className="text-xs font-medium text-slate-500">Address</dt>
                                <dd className="mt-1 text-[#1C2421]">{selectedDonor.address || 'Not recorded'}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-medium text-slate-500">Donation batches</dt>
                                <dd className="mt-1 text-[#1C2421]">{selectedDonor.batches_count ?? 0}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-medium text-slate-500">Items donated</dt>
                                <dd className="mt-1 text-[#1C2421]">{selectedDonor.garments_count ?? 0}</dd>
                            </div>
                        </dl>

                        {historyLoading && <p role="status" className="text-sm text-slate-600">Loading donation history…</p>}
                        {historyError && (
                            <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
                                <p>{historyError}</p>
                                <button
                                    type="button"
                                    onClick={() => loadDonorHistory(selectedDonor)}
                                    className="mt-2 font-semibold underline"
                                >
                                    Try again
                                </button>
                            </div>
                        )}
                        {donorHistory && donorHistory.donations.length === 0 && (
                            <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">No donation batches have been recorded for this donor.</p>
                        )}
                        {donorHistory?.donations.map((donation) => (
                            <article key={donation.id} className="overflow-hidden rounded-2xl border border-slate-200">
                                <header className="flex flex-wrap items-start justify-between gap-3 bg-slate-50 p-4">
                                    <div>
                                        <p className="font-mono text-sm font-bold text-[#1C2421]">
                                            {donation.tracking_code || `Batch #${donation.id}`}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-600">Received {donation.donation_date}</p>
                                    </div>
                                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                                        {donation.status_label}
                                    </span>
                                </header>
                                <section className="border-b border-slate-100 p-4 sm:p-5">
                                    <div className="flex flex-wrap items-end justify-between gap-2">
                                        <div>
                                            <h3 className="text-sm font-bold text-[#1C2421]">Donation process</h3>
                                            <p className="mt-1 text-xs text-slate-600">
                                                Current step: <span className="font-semibold text-amber-800">{donation.status_label}</span>
                                            </p>
                                        </div>
                                        {donation.tracking_code && (
                                            <p className="font-mono text-xs text-slate-500">Track: {donation.tracking_code}</p>
                                        )}
                                    </div>
                                    <div className="mt-4">
                                        <div className="flex items-center justify-between gap-3 text-xs">
                                            <span className="font-semibold text-slate-700">Items handed out</span>
                                            <span className="text-slate-600">
                                                {donation.distributed_item_count} of {donation.item_count} · {donation.distribution_percent}%
                                            </span>
                                        </div>
                                        <div
                                            role="progressbar"
                                            aria-label="Items handed out"
                                            aria-valuemin={0}
                                            aria-valuemax={donation.item_count}
                                            aria-valuenow={donation.distributed_item_count}
                                            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                                        >
                                            <div className="h-full rounded-full bg-emerald-700" style={{ width: `${donation.distribution_percent}%` }} />
                                        </div>
                                    </div>
                                    <ol className="mt-4 space-y-0">
                                        {donationStages.map((stage, index) => {
                                            const currentIndex = donationStages.findIndex((entry) => entry.key === donation.tracking_status);
                                            const isComplete = index <= currentIndex;
                                            const isNext = stage.key === donation.next_status;
                                            const cannotDispatch = isNext && stage.key === 'dispatched' && !donation.can_dispatch;
                                            const isBusy = progressingDonationId === donation.id;

                                            return (
                                                <li key={stage.key} className="relative flex gap-3 pb-3 last:pb-0">
                                                    {index < donationStages.length - 1 && (
                                                        <span className={`absolute left-[10px] top-5 h-full w-0.5 ${
                                                            index < currentIndex ? 'bg-emerald-600' : 'bg-slate-200'
                                                        }`} />
                                                    )}
                                                    <span className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold ${
                                                        isComplete
                                                            ? 'border-emerald-600 bg-emerald-600 text-white'
                                                            : isNext
                                                                ? 'border-amber-500 bg-white text-amber-800'
                                                                : 'border-slate-300 bg-white text-transparent'
                                                    }`}>
                                                        {isComplete ? '✓' : index + 1}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <button
                                                            type="button"
                                                            disabled={!isNext || isBusy || cannotDispatch}
                                                            onClick={() => advanceDonation(donation)}
                                                            className={`text-left text-sm ${
                                                                isNext && !cannotDispatch
                                                                    ? 'font-bold text-amber-800 hover:underline disabled:opacity-60'
                                                                    : isComplete
                                                                        ? 'font-semibold text-[#1C2421]'
                                                                        : 'text-slate-400'
                                                            }`}
                                                        >
                                                            {stage.label}{isNext ? ' · click to advance' : ''}
                                                        </button>
                                                        {cannotDispatch && (
                                                            <p className="mt-1 text-xs text-amber-800">
                                                                Distribute every item in this donation before moving to dispatch.
                                                            </p>
                                                        )}
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                    {progressError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-800">{progressError}</p>}
                                    {donation.next_status && (
                                        <button
                                            type="button"
                                            disabled={progressingDonationId === donation.id || (donation.next_status === 'dispatched' && !donation.can_dispatch)}
                                            onClick={() => advanceDonation(donation)}
                                            className="mt-4 rounded-full bg-[#0E4735] px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {progressingDonationId === donation.id
                                                ? 'Updating process…'
                                                : `Advance to ${donationStages.find((stage) => stage.key === donation.next_status)?.label ?? 'next step'}`}
                                        </button>
                                    )}
                                    {!donation.can_advance && (
                                        <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">
                                            This donation has been delivered.
                                        </p>
                                    )}
                                </section>
                                <ul className="divide-y divide-slate-100 px-4">
                                    {donation.items.map((item) => (
                                        <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                            <span className="font-medium text-[#1C2421]">
                                                {item.name}{item.size ? ` · Size ${item.size}` : ''}
                                            </span>
                                            <span className="text-xs text-slate-600">
                                                {item.status}
                                                {item.recipient_name ? ` · ${item.recipient_name}` : ''}
                                                {item.distribution_date ? ` · ${item.distribution_date}` : ''}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                {donation.updates.length > 0 && (
                                    <ol className="space-y-3 border-t border-slate-100 bg-slate-50 p-4">
                                        {donation.updates.map((update, index) => (
                                            <li key={`${donation.id}-update-${index}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                                                {update.photo_url && (
                                                    <img
                                                        src={update.photo_url}
                                                        alt={`Donation update: ${update.label}`}
                                                        className="max-h-72 w-full bg-slate-950 object-contain"
                                                        loading="lazy"
                                                    />
                                                )}
                                                <div className="p-3">
                                                    <div className="flex flex-wrap justify-between gap-2 text-xs">
                                                        <span className="font-semibold text-[#1C2421]">{update.label}</span>
                                                        <span className="text-slate-500">{update.created_at}</span>
                                                    </div>
                                                    {update.message && <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700">{update.message}</p>}
                                                    {update.photo_url && !update.photo_permission_confirmed && (
                                                        <p className="mt-2 text-xs text-amber-800">Internal photo — sharing permission not recorded</p>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </article>
                        ))}
                    </section>
                </div>
            )}

            {/* REGISTER MODAL */}
            {showRegisterModal && (
                <div 
                    className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
                    onClick={() => setShowRegisterModal(false)}
                >
                    <div 
                        className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md space-y-4 shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-lg font-bold text-[#1C2421]">Register New Donor</h3>
                                <p className="text-xs text-slate-500">Enter the donor's contact details.</p>
                            </div>
                            <button 
                                onClick={() => setShowRegisterModal(false)} 
                                className="text-slate-400 hover:text-slate-600 p-1 rounded-full"
                            >
                                ✕
                            </button>
                        </div>
                        
                        <form onSubmit={handleRegister} className="space-y-3.5">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-semibold text-slate-600">First Name *</label>
                                    <input 
                                        type="text" 
                                        value={data.first_name} 
                                        onChange={e => setData('first_name', e.target.value)}
                                        required
                                        placeholder="Jane"
                                        className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                    />
                                    {errors.first_name && <span className="text-red-500 text-xs">{errors.first_name}</span>}
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-slate-600">Last Name *</label>
                                    <input 
                                        type="text" 
                                        value={data.last_name} 
                                        onChange={e => setData('last_name', e.target.value)}
                                        required
                                        placeholder="Doe"
                                        className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                    />
                                    {errors.last_name && <span className="text-red-500 text-xs">{errors.last_name}</span>}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-semibold text-slate-600">Phone Number</label>
                                    <input 
                                        type="text" 
                                        value={data.phone} 
                                        onChange={e => setData('phone', e.target.value)}
                                        placeholder="09170000000"
                                        className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-slate-600">Email Address</label>
                                    <input 
                                        type="email" 
                                        value={data.email} 
                                        onChange={e => setData('email', e.target.value)}
                                        placeholder="jane.doe@example.com"
                                        className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                    />
                                    {errors.email && <span className="text-red-500 text-xs">{errors.email}</span>}
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-600">Address / Location</label>
                                <input 
                                    type="text" 
                                    value={data.address} 
                                    onChange={e => setData('address', e.target.value)}
                                    placeholder="e.g. Tetuan, Zamboanga City"
                                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                />
                            </div>

                            <div className="flex space-x-2 pt-3">
                                <button 
                                    type="button" 
                                    onClick={() => setShowRegisterModal(false)}
                                    className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold text-sm hover:bg-slate-200 transition"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={processing}
                                    className="flex-1 bg-[#0E4735] text-white py-3 rounded-xl font-semibold text-sm hover:bg-emerald-950 transition shadow-sm disabled:opacity-50"
                                >
                                    {processing ? 'Saving...' : 'Save to Database'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

                    </div>
    );
}
