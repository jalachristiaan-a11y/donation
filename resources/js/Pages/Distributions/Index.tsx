import AppNavbar from '@/Components/AppNavbar';
import ClothingItemPhoto from '@/Components/ClothingItemPhoto';
import React, { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';

interface AvailableItem {
    id: number;
    label: string;
    category_id: number | null;
    category: string;
    size: string | null;
    target: string | null;
    condition: string | null;
}

interface Distribution {
    distribution_id: number;
    distribution_date: string;
    total: number;
    recipient_name?: string;
    recipient_type?: string;
    contact_person?: string;
    status?: 'En Route' | 'Completed' | 'Pending' | string;
    items_summary?: string;
    destination_tag?: string;
    delivery_method?: string;
    time_formatted?: string;
    notes?: string;
    icon_type?: 'transit' | 'shelter' | 'youth' | string;
}

interface Props {
    distributions?: Distribution[];
    recipients?: { id: number; name: string }[];
    availableItems?: AvailableItem[];
    availableCategories?: { id: number | null; name: string }[];
    emergencyAppeals?: { id: number; name: string; location: string }[];
    totalHandedOut?: number;
    preselectedItemIds?: string[];
    focusedDonationId?: number | null;
    [key: string]: any;
}

export default function DistributionIndex({
    distributions = [],
    recipients = [],
    availableItems = [],
    availableCategories = [],
    emergencyAppeals = [],
    totalHandedOut = 0,
    preselectedItemIds = [],
    focusedDonationId = null,
}: Props) {
    const [activeTab, setActiveTab] = useState('All');
    const [showModal, setShowModal] = useState(preselectedItemIds.length > 0 || focusedDonationId !== null);
    const [showClothingPicker, setShowClothingPicker] = useState(false);
    const [draftItemIds, setDraftItemIds] = useState<string[]>(preselectedItemIds);
    const [itemCategory, setItemCategory] = useState<number | 'uncategorized' | null>(null);
    const [itemSearch, setItemSearch] = useState('');

    const { data, setData, post, processing, reset, errors } = useForm({
        recipient_id: '',
        emergency_appeal_id: '',
        distribution_date: new Date().toISOString().split('T')[0],
        item_ids: preselectedItemIds,
        notes: '',
    });

    const handleRecordHandout = (e: React.FormEvent) => {
        e.preventDefault();
        post('/distribute', {
            onSuccess: () => {
                reset();
                setShowModal(false);
            },
        });
    };

    const visibleItems = availableItems.filter((item) => {
        const categoryMatches = itemCategory === null
            || (itemCategory === 'uncategorized' ? item.category_id === null : item.category_id === itemCategory);
        const query = itemSearch.trim().toLowerCase();
        const searchMatches = !query || [
            item.label,
            item.category,
            item.size ?? '',
            item.target ?? '',
            item.condition ?? '',
            String(item.id),
        ].some((value) => value.toLowerCase().includes(query));

        return categoryMatches && searchMatches;
    });
    const selectedItems = availableItems.filter((item) =>
        data.item_ids.includes(String(item.id)),
    );

    const openClothingPicker = () => {
        setDraftItemIds(data.item_ids);
        setShowClothingPicker(true);
    };

    const toggleDraftItem = (itemId: string) => {
        setDraftItemIds((currentIds) =>
            currentIds.includes(itemId)
                ? currentIds.filter((id) => id !== itemId)
                : currentIds.length < 100
                  ? [...currentIds, itemId]
                  : currentIds,
        );
    };

    const confirmClothingSelection = () => {
        setData('item_ids', draftItemIds);
        setShowClothingPicker(false);
    };

    const safeDistributions: Distribution[] = Array.isArray(distributions) ? distributions : [];

    // Filter distributions based on active tab
    const filteredDistributions = safeDistributions.filter((d) => {
        if (activeTab === 'Today') {
            const todayStr = new Date().toISOString().split('T')[0];
            return d.distribution_date === todayStr;
        }
        if (activeTab === 'Shelters') {
            return d.recipient_type === 'Shelter';
        }
        return true;
    });

    // Dynamic metrics
    const totalGarmentsHandedOut = totalHandedOut > 0 
        ? totalHandedOut 
        : safeDistributions.reduce((acc, curr) => acc + (Number(curr.total) || 1), 0);

    const targetMonthlyGoal = 100;
    const progressPercent = Math.min(100, Math.round((totalGarmentsHandedOut / targetMonthlyGoal) * 100));

    return (
        <div className="threadshare-theme min-h-screen pb-28 font-sans">
            <Head title="ThreadShare - Distribution" />

            {/* HEADER (Responsive with centered container on laptop) */}
            <AppNavbar active="distribute" />

            {/* MAIN CONTENT */}
            <main className="max-w-md md:max-w-3xl lg:max-w-5xl xl:max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
                <div className="px-1">
                    <h1 className="text-2xl font-semibold">Distributions</h1>
                    <p className="mt-1 text-sm text-slate-600">{totalGarmentsHandedOut} garments handed out</p>
                </div>
                
                {/* TOP METRICS SECTION */}
                <div className="hidden">
                    {/* MONTHLY SUMMARY CARD */}
                    <div className="lg:col-span-1 bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-between">
                        <div className="flex items-center space-x-3.5">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-lg border border-emerald-100">
                                <svg className="w-6 h-6 text-[#0E4735]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                            <div>
                                <div className="text-2xl sm:text-3xl font-black text-[#1C2421] leading-tight">
                                    {totalGarmentsHandedOut} <span className="text-xs font-normal text-emerald-800 font-semibold">garments</span>
                                </div>
                                <div className="text-xs text-slate-500 font-medium mt-0.5">
                                    Total Distributed
                                </div>
                            </div>
                        </div>

                        {/* Progress Circle Ring */}
                        <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                <path 
                                    className="text-slate-100" 
                                    strokeWidth="3.5" 
                                    stroke="currentColor" 
                                    fill="none" 
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" 
                                />
                                <path 
                                    className="text-[#0E4735]" 
                                    strokeDasharray={`${progressPercent}, 100`} 
                                    strokeWidth="3.5" 
                                    strokeLinecap="round" 
                                    stroke="currentColor" 
                                    fill="none" 
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" 
                                />
                            </svg>
                            <span className="absolute text-xs font-black text-[#1C2421]">{progressPercent}%</span>
                        </div>
                    </div>

                    {/* STAT CARD 1: Recorded Outreaches */}
                    <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-between">
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold tracking-wider uppercase text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md inline-block">
                                Community Outreaches
                            </span>
                            <div className="text-2xl font-black text-[#1C2421]">{safeDistributions.length} Handouts</div>
                            <p className="text-xs text-slate-500">Live distribution entries recorded in DB</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-800 flex items-center justify-center text-lg">
                        </div>
                    </div>

                    {/* STAT CARD 2: Partner Shelters */}
                    <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center justify-between md:col-span-2 lg:col-span-1">
                        <div className="space-y-1">
                            <span className="text-[10px] font-bold tracking-wider uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md inline-block">
                                Recipients & Shelters
                            </span>
                            <div className="text-2xl font-black text-[#1C2421]">Recipient Network</div>
                            <p className="text-xs text-slate-500">Clothing distributed to people and shelters</p>
                        </div>
                        <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-800 flex items-center justify-center text-lg">
                        </div>
                    </div>
                </div>

                {/* RECORD HANDOUT BUTTON */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                    <button 
                        onClick={() => setShowModal(true)}
                        disabled={recipients.length === 0 || availableItems.length === 0}
                        className="flex-1 bg-[#0E4735] hover:bg-emerald-950 text-white py-3.5 px-6 rounded-2xl font-semibold text-sm shadow-sm flex items-center justify-center space-x-2 transition disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Record handout</span>
                    </button>
                    <Link
                        href="/inventory"
                        className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 py-3.5 px-6 rounded-2xl font-semibold text-sm shadow-sm flex items-center justify-center space-x-2 transition shrink-0"
                    >
                        <span>Check Stock to Distribute</span>
                        <span>→</span>
                    </Link>
                </div>
                {(recipients.length === 0 || availableItems.length === 0) && (
                    <p className="text-sm text-slate-600">
                        {recipients.length === 0 && (
                            <>Add a <Link href="/recipients" className="font-semibold text-[#0E4735] underline">recipient</Link> before recording a handout. </>
                        )}
                        {availableItems.length === 0 && (
                            <>No clothing is ready for handout yet. Advance a donation to <strong>In inventory</strong> in <Link href="/donation-tracking" className="font-semibold text-[#0E4735] underline">Donation journeys</Link> first.</>
                        )}
                    </p>
                )}

                {/* FILTER TABS */}
                <div className="flex space-x-2 overflow-x-auto pb-1 text-xs no-scrollbar">
                    {['All', 'Today', 'Shelters'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2.5 rounded-xl font-bold whitespace-nowrap transition shadow-sm ${
                                activeTab === tab
                                    ? 'bg-[#0E4735] text-white' 
                                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* SECTION HEADER */}
                <div className="flex justify-between items-center pt-1 px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Handout history
                    </span>
                    <span className="text-xs text-slate-500">{filteredDistributions.length} records</span>
                </div>

                {/* ACTIVITY STREAM CARDS */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredDistributions.length > 0 ? (
                        filteredDistributions.map((item) => (
                            <div 
                                key={item.distribution_id} 
                                className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-3.5 hover:shadow-md transition"
                            >
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center space-x-3.5">
                                        <div className="w-10 h-10 rounded-xl bg-[#E9EDE8] text-[#0E4735] font-bold flex items-center justify-center text-lg">
                                            {item.recipient_name?.charAt(0).toUpperCase() || 'R'}
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-[#1C2421] text-base leading-snug">
                                                {item.recipient_name || 'Recipient'}
                                            </h4>
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                {item.contact_person && `${item.contact_person} · `}{item.time_formatted || item.distribution_date}
                                            </p>
                                        </div>
                                    </div>
                                    {item.status && (
                                        <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full capitalize shrink-0 bg-[#E9EDE8] text-[#0E4735]">
                                            {item.status}
                                        </span>
                                    )}
                                </div>

                                <div className="bg-slate-50 p-3.5 rounded-xl text-xs space-y-2 border border-slate-100">
                                    <div className="flex items-center justify-between flex-wrap gap-1">
                                        <span className="text-slate-700 font-semibold flex items-center space-x-1.5">
                                            <span>{item.total} {item.total === 1 ? 'garment' : 'garments'} handed out</span>
                                        </span>
                                    </div>
                                    {item.items_summary && (
                                        <p className="text-slate-600 text-[11px] leading-relaxed">{item.items_summary}</p>
                                    )}
                                </div>

                            </div>
                        ))
                    ) : (
                        <div className="lg:col-span-2 bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                            <p className="text-sm font-semibold text-slate-500">No distributions recorded yet.</p>
                            <button
                                onClick={() => setShowModal(true)}
                                className="mt-4 bg-[#0E4735] text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-950 transition"
                            >
                                + Record First Handout
                            </button>
                        </div>
                    )}
                </div>

            </main>

            {/* RECORD HANDOUT MODAL */}
            {showModal && (
                <div 
                    className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
                    onClick={() => setShowModal(false)}
                >
                    <div 
                        className="flex h-[92vh] max-h-[56rem] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="mb-4 flex shrink-0 items-center justify-between border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-lg font-bold text-[#1C2421]">Record a handout</h3>
                                <p className="text-xs text-slate-500">Choose a recipient and available clothing.</p>
                            </div>
                            <button 
                                onClick={() => setShowModal(false)} 
                                className="text-slate-400 hover:text-slate-600 p-1 rounded-full"
                            >
                                ✕
                            </button>
                        </div>
                        
                        <form onSubmit={handleRecordHandout} className="flex min-h-0 flex-1 flex-col">
                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="distribution-recipient" className="text-sm font-medium text-slate-700">Recipient *</label>
                                        <select
                                            id="distribution-recipient"
                                            value={data.recipient_id}
                                            onChange={e => setData('recipient_id', e.target.value)}
                                            required
                                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E4735]"
                                        >
                                            <option value="">Choose a recipient</option>
                                            {recipients.map(recipient => (
                                                <option key={recipient.id} value={recipient.id}>{recipient.name}</option>
                                            ))}
                                        </select>
                                        {errors.recipient_id && <span className="text-xs text-red-500">{errors.recipient_id}</span>}
                                    </div>
                                    <div>
                                        <label htmlFor="distribution-date" className="text-sm font-medium text-slate-700">Handout date *</label>
                                        <input
                                            id="distribution-date"
                                            type="date"
                                            value={data.distribution_date}
                                            onChange={e => setData('distribution_date', e.target.value)}
                                            required
                                            className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E4735]"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label htmlFor="distribution-emergency-appeal" className="text-sm font-medium text-slate-700">Related emergency appeal (optional)</label>
                                        <select
                                            id="distribution-emergency-appeal"
                                            value={data.emergency_appeal_id}
                                            onChange={(event) => setData('emergency_appeal_id', event.target.value)}
                                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E4735]"
                                        >
                                            <option value="">Not linked to an emergency appeal</option>
                                            {emergencyAppeals.map((appeal) => (
                                                <option key={appeal.id} value={appeal.id}>{appeal.name} — {appeal.location}</option>
                                            ))}
                                        </select>
                                        <p className="mt-1 text-xs text-slate-500">Link this handout to show delivered clothing on the appeal card.</p>
                                    </div>
                                </div>

                                <section aria-labelledby="available-clothing-heading">
                                    <div className="mb-2 flex items-center justify-between gap-3">
                                        <div>
                                            <h4 id="available-clothing-heading" className="text-sm font-semibold text-slate-800">Available clothing</h4>
                                            <p className="mt-0.5 text-xs text-slate-500">Browse in-stock items and choose what to hand out.</p>
                                        </div>
                                        {focusedDonationId && (
                                            <p className="mb-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                                                Showing available items from donation #{focusedDonationId}. Only inventory-ready items can be handed out.
                                            </p>
                                        )}
                                        <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#0E4735]">
                                            {data.item_ids.length} selected
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={openClothingPicker}
                                        aria-haspopup="dialog"
                                        className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/30 focus:outline-none focus:ring-2 focus:ring-[#0E4735]"
                                    >
                                        {selectedItems[0] ? (
                                            <ClothingItemPhoto category={selectedItems[0].category} className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                                        ) : (
                                            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#E9EDE8] text-[#0E4735]">
                                                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9ZM4.5 7.8 12 12l7.5-4.2M12 12v8.5" />
                                                </svg>
                                            </span>
                                        )}
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-sm font-semibold text-slate-800">
                                                {data.item_ids.length > 0 ? 'Change clothing selection' : 'Browse available clothing'}
                                            </span>
                                            <span className="mt-1 block truncate text-xs text-slate-500">
                                                {selectedItems.length > 0
                                                    ? selectedItems.slice(0, 2).map((item) => `#${item.id} ${item.category}`).join(' · ')
                                                        + (selectedItems.length > 2 ? ` · +${selectedItems.length - 2} more` : '')
                                                    : `${availableItems.length} in-stock ${availableItems.length === 1 ? 'item' : 'items'} to choose from`}
                                            </span>
                                        </span>
                                        <svg className="h-5 w-5 shrink-0 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9 5 7 7-7 7" />
                                        </svg>
                                    </button>
                                    {errors.item_ids && <p className="mt-1 text-xs text-red-600">{errors.item_ids}</p>}
                                </section>

                                <div>
                                    <label htmlFor="distribution-notes" className="text-sm font-medium text-slate-700">Notes</label>
                                    <textarea
                                        id="distribution-notes"
                                        value={data.notes}
                                        onChange={e => setData('notes', e.target.value)}
                                        placeholder="Optional details"
                                        rows={2}
                                        className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E4735]"
                                    />
                                </div>
                            </div>

                            <div className="mt-3 flex shrink-0 gap-2 border-t border-slate-100 pt-3">
                                <button 
                                    type="button" 
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold text-sm hover:bg-slate-200 transition"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={processing || recipients.length === 0 || data.item_ids.length === 0}
                                    className="flex-1 bg-[#0E4735] text-white py-3 rounded-xl font-semibold text-sm hover:bg-emerald-950 transition shadow-sm disabled:opacity-50"
                                >
                                    {processing ? 'Saving...' : 'Save handout'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showClothingPicker && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-0 backdrop-blur-sm sm:p-4"
                    onClick={() => setShowClothingPicker(false)}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="clothing-picker-heading"
                        className="flex h-[100dvh] max-h-[58rem] w-full max-w-5xl flex-col overflow-hidden bg-white shadow-2xl sm:h-[92vh] sm:rounded-3xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <header className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-7">
                            <div>
                                <h2 id="clothing-picker-heading" className="text-lg font-bold text-[#1C2421] sm:text-xl">Choose clothing</h2>
                                <p className="mt-0.5 text-xs text-slate-500">Tap any item to add or remove it from this handout.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowClothingPicker(false)}
                                aria-label="Close clothing picker"
                                className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0E4735]"
                            >
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m6 6 12 12M18 6 6 18" />
                                </svg>
                            </button>
                        </header>

                        <div className="shrink-0 space-y-3 border-b border-slate-100 px-4 py-4 sm:px-7">
                            <label className="sr-only" htmlFor="distribution-item-search">Search available clothing</label>
                            <div className="relative">
                                <svg className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m21 21-4.3-4.3M10.8 18a7.2 7.2 0 1 1 0-14.4 7.2 7.2 0 0 1 0 14.4Z" />
                                </svg>
                                <input
                                    id="distribution-item-search"
                                    type="search"
                                    value={itemSearch}
                                    onChange={(event) => setItemSearch(event.target.value)}
                                    placeholder="Search by item, category, size, or number..."
                                    className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm focus:border-[#0E4735] focus:outline-none focus:ring-2 focus:ring-[#0E4735]/15"
                                />
                            </div>
                            <div aria-label="Filter clothing by category" className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                                <button
                                    type="button"
                                    aria-pressed={itemCategory === null}
                                    onClick={() => setItemCategory(null)}
                                    className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${itemCategory === null ? 'border-[#0E4735] bg-[#0E4735] text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                                >
                                    All <span className="ml-1">{availableItems.length}</span>
                                </button>
                                {availableCategories.map((category) => {
                                    const categoryCount = availableItems.filter((item) => item.category_id === category.id).length;
                                    const categoryValue = category.id === null ? 'uncategorized' : category.id;
                                    return (
                                        <button
                                            key={category.id ?? category.name}
                                            type="button"
                                            aria-pressed={itemCategory === categoryValue}
                                            onClick={() => setItemCategory(categoryValue)}
                                            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${itemCategory === categoryValue ? 'border-[#0E4735] bg-[#0E4735] text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                                        >
                                            {category.name} <span className="ml-1">{categoryCount}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7">
                            {visibleItems.length > 0 ? (
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                                    {visibleItems.map((item) => {
                                        const itemId = String(item.id);
                                        const isSelected = draftItemIds.includes(itemId);
                                        const isAtLimit = !isSelected && draftItemIds.length >= 100;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                aria-pressed={isSelected}
                                                aria-label={`${isSelected ? 'Remove' : 'Select'} ${item.label}, item ${item.id}`}
                                                disabled={isAtLimit}
                                                onClick={() => toggleDraftItem(itemId)}
                                                className={`group relative overflow-hidden rounded-2xl border text-left transition focus:outline-none focus:ring-2 focus:ring-[#0E4735] disabled:cursor-not-allowed disabled:opacity-50 ${isSelected ? 'border-[#0E4735] bg-emerald-50/50 ring-1 ring-[#0E4735]' : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'}`}
                                            >
                                                <div className="relative">
                                                    <ClothingItemPhoto
                                                        name={item.label}
                                                        category={item.category}
                                                        className="h-36 w-full object-cover sm:h-44"
                                                    />
                                                    <span className={`absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full border bg-white/95 shadow-sm ${isSelected ? 'border-[#0E4735] bg-[#0E4735] text-white' : 'border-slate-300 text-transparent'}`}>
                                                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="m5 12 4 4L19 6" />
                                                        </svg>
                                                    </span>
                                                </div>
                                                <span className="block p-3">
                                                    <span className="block truncate text-sm font-semibold text-slate-800">{item.label.split(' · ')[0]}</span>
                                                    <span className="mt-1 block text-xs leading-relaxed text-slate-500">
                                                        {[
                                                            `Item #${item.id}`,
                                                            item.size && `Size ${item.size}`,
                                                            item.target,
                                                            item.condition,
                                                        ].filter(Boolean).join(' · ')}
                                                    </span>
                                                    <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${isSelected ? 'bg-[#0E4735] text-white' : 'bg-slate-100 text-slate-600'}`}>
                                                        {isSelected ? 'Selected' : 'Add to handout'}
                                                    </span>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex min-h-48 flex-col items-center justify-center text-center">
                                    <p className="text-sm font-semibold text-slate-700">
                                        {availableItems.length === 0
                                            ? 'No handout-ready clothing is available. Move a donation to In inventory in Donation journeys first.'
                                            : 'No items match this search or category.'}
                                    </p>
                                    {availableItems.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setItemSearch('');
                                                setItemCategory(null);
                                            }}
                                            className="mt-2 text-sm font-semibold text-[#0E4735] hover:underline"
                                        >
                                            Clear filters
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        <footer className="flex shrink-0 flex-col gap-3 border-t border-slate-100 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                            <div className="flex items-center justify-between gap-4 text-sm">
                                <span className="font-semibold text-slate-700">{draftItemIds.length} of 100 items selected</span>
                                {draftItemIds.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setDraftItemIds([])}
                                        className="text-xs font-semibold text-[#0E4735] hover:underline"
                                    >
                                        Clear selection
                                    </button>
                                )}
                            </div>
                            <div className="flex gap-2 sm:min-w-64">
                                <button
                                    type="button"
                                    onClick={() => setShowClothingPicker(false)}
                                    className="flex-1 rounded-xl bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmClothingSelection}
                                    className="flex-1 rounded-xl bg-[#0E4735] px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-950"
                                >
                                    Done ({draftItemIds.length})
                                </button>
                            </div>
                        </footer>
                    </section>
                </div>
            )}

           
        </div>
    );
}
