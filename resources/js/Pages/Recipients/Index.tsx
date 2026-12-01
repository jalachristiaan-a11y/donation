import AppNavbar from '@/Components/AppNavbar';
import React, { useState } from 'react';
import { Head, useForm, Link, router } from '@inertiajs/react';

interface Recipient {
    recipient_id: number;
    recipient_type: 'Shelter' | 'Family' | string;
    organization_name?: string;
    contact_person?: string;
    phone?: string;
    address?: string;
    status?: string;
    needs?: string[];
    family_members?: { name: string; size: string }[];
    garments_logged?: number;
    case_worker?: string;
    donor_visibility_consented: boolean;
}

interface Props {
    recipients?: Recipient[];
    [key: string]: any;
}

export default function RecipientsIndex({ recipients = [] }: Props) {
    const [filterTab, setFilterTab] = useState<'All' | 'Shelter' | 'Family'>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [updatingRecipientId, setUpdatingRecipientId] = useState<number | null>(null);

    const { data, setData, post, processing, reset, errors } = useForm({
        recipient_type: 'Family',
        organization_name: '',
        contact_person: '',
        phone: '',
        address: '',
        donor_visibility_consented: false,
    });

    const handleRegister = (e: React.FormEvent) => {
        e.preventDefault();
        post('/recipients', {
            onSuccess: () => {
                reset();
                setShowModal(false);
            },
        });
    };

    const updateDonorVisibility = (recipient: Recipient, consented: boolean) => {
        setUpdatingRecipientId(recipient.recipient_id);
        router.patch(`/recipients/${recipient.recipient_id}/donor-visibility`, {
            donor_visibility_consented: consented,
        }, {
            preserveScroll: true,
            onFinish: () => setUpdatingRecipientId(null),
        });
    };

    const safeRecipients: Recipient[] = Array.isArray(recipients) ? recipients : [];

    const filteredRecipients = safeRecipients.filter((r) => {
        // Tab filtering
        if (filterTab === 'Shelter' && r.recipient_type !== 'Shelter') return false;
        if (filterTab === 'Family' && r.recipient_type !== 'Family') return false;

        // Search query
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            (r.organization_name && r.organization_name.toLowerCase().includes(q)) ||
            (r.contact_person && r.contact_person.toLowerCase().includes(q)) ||
            (r.phone && r.phone.includes(q)) ||
            (r.address && r.address.toLowerCase().includes(q))
        );
    });

    const shelterCount = safeRecipients.filter(r => r.recipient_type === 'Shelter').length;
    const familyCount = safeRecipients.filter(r => r.recipient_type === 'Family').length;

    return (
        <div className="threadshare-theme min-h-screen pb-28 md:pb-16 font-sans">
            <Head title="ThreadShare - Recipients" />

            {/* HEADER */}
            <AppNavbar active="recipients" />

            <main className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
                <div className="px-1">
                    <h1 className="text-2xl font-semibold">Recipients</h1>
                    <p className="mt-1 text-sm text-slate-600">{safeRecipients.length} registered recipients</p>
                </div>
                
                {/* TOP BAR / SEARCH & ADD BUTTON */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="relative flex-1">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </span>
                        <input 
                            type="text" 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search recipients..." 
                            className="w-full bg-white pl-11 pr-10 py-3.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E4735] shadow-xs"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowModal(true)}
                        className="w-full md:w-auto md:shrink-0 bg-[#0E4735] hover:bg-emerald-950 text-white py-3.5 px-5 rounded-2xl font-semibold text-sm shadow-sm flex items-center justify-center space-x-2 transition"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <span>Add Recipient</span>
                    </button>
                </div>

                {/* FILTER TABS */}
                <div className="flex space-x-2 overflow-x-auto pb-1 text-xs">
                    {[
                        { label: 'All', key: 'All' as const, count: safeRecipients.length },
                        { label: 'Shelters', key: 'Shelter' as const, count: shelterCount },
                        { label: 'Families', key: 'Family' as const, count: familyCount },
                    ].map((tab) => {
                        const isActive = filterTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                onClick={() => setFilterTab(tab.key)}
                                className={`px-4 py-2.5 rounded-xl font-semibold whitespace-nowrap transition flex items-center space-x-1.5 ${
                                    isActive
                                        ? 'bg-[#0E4735] text-white shadow-sm' 
                                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                                    isActive
                                        ? 'bg-emerald-800 text-white' 
                                        : 'bg-slate-100 text-slate-600'
                                }`}>{tab.count}</span>
                            </button>
                        );
                    })}
                </div>

                {/* RECIPIENTS CARDS LIST */}
                <div className="space-y-4">
                    {filteredRecipients.length > 0 ? (
                        filteredRecipients.map((recipient) => {
                            const isShelter = recipient.recipient_type === 'Shelter';

                            if (isShelter) {
                                return (
                                    <div key={recipient.recipient_id} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4 hover:shadow-md transition">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center space-x-3.5">
                                                <div className="w-12 h-12 rounded-2xl bg-[#E9EDE8] text-[#0E4735] font-semibold flex items-center justify-center text-sm">
                                                    S
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-[#1C2421] text-base md:text-lg">{recipient.organization_name}</h3>
                                                    <p className="text-xs text-slate-500 mt-0.5">
                                                        {recipient.contact_person}
                                                        {recipient.address ? ` · ${recipient.address}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <label className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                                            <input
                                                type="checkbox"
                                                checked={recipient.donor_visibility_consented}
                                                disabled={updatingRecipientId === recipient.recipient_id}
                                                onChange={(event) => updateDonorVisibility(recipient, event.target.checked)}
                                                className="mt-0.5 rounded border-slate-300 text-[#0E4735] focus:ring-[#0E4735]"
                                            />
                                            <span>The shelter has agreed that its name may be shown to donors when items are delivered.</span>
                                        </label>

                                        <div className="flex justify-between items-center pt-1 text-sm text-slate-600">
                                            <span>{recipient.garments_logged || 0} garments</span>
                                            <Link 
                                                href="/distribute" 
                                                className="text-[#0E4735] font-bold hover:underline flex items-center space-x-1"
                                            >
                                                <span>Record handout</span>
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            }

                            // Individual & Family Card
                            return (
                                <div key={recipient.recipient_id} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4 hover:shadow-md transition">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center space-x-3.5">
                                            <div className="w-12 h-12 rounded-2xl bg-[#E9EDE8] text-[#0E4735] font-semibold flex items-center justify-center text-sm">
                                                F
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-[#1C2421] text-base md:text-lg mt-0.5">{recipient.organization_name}</h3>
                                                <p className="text-xs text-slate-500">
                                                    {recipient.address}
                                                    {recipient.phone ? ` · ${recipient.phone}` : ''}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <label className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={recipient.donor_visibility_consented}
                                            disabled={updatingRecipientId === recipient.recipient_id}
                                            onChange={(event) => updateDonorVisibility(recipient, event.target.checked)}
                                            className="mt-0.5 rounded border-slate-300 text-[#0E4735] focus:ring-[#0E4735]"
                                        />
                                        <span>The recipient has agreed that their name may be shown to donors when items are delivered.</span>
                                    </label>

                                    {recipient.contact_person && (
                                        <p className="text-sm text-slate-600">Contact: {recipient.contact_person}</p>
                                    )}

                                    <div className="flex justify-between items-center pt-2 text-sm border-t border-slate-100">
                                        <span className="text-slate-500">{recipient.garments_logged || 0} garments</span>
                                        <Link 
                                            href="/distribute"
                                            className="bg-[#0E4735] hover:bg-emerald-950 text-white px-4 py-2 rounded-xl font-semibold text-xs flex items-center space-x-1.5 transition shadow-xs"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                            <span>Record handout</span>
                                        </Link>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">
                            <p className="text-sm font-semibold text-slate-500">
                                {searchQuery ? `No recipients match "${searchQuery}"` : 'No recipients registered yet.'}
                            </p>
                            <button
                                onClick={() => setShowModal(true)}
                                className="mt-4 bg-[#0E4735] text-white px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-950 transition"
                            >
                                + Add First Recipient
                            </button>
                        </div>
                    )}
                </div>

            </main>

            {/* ADD RECIPIENT MODAL */}
            {showModal && (
                <div 
                    className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
                    onClick={() => setShowModal(false)}
                >
                    <div 
                        className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md space-y-4 shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-lg font-bold text-[#1C2421]">Add New Recipient</h3>
                                <p className="text-xs text-slate-500">Add a shelter or family to your list.</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1">✕</button>
                        </div>
                        
                        <form onSubmit={handleRegister} className="space-y-3.5">
                            <div>
                                <label className="text-xs font-semibold text-slate-600">Recipient Type</label>
                                <select 
                                    value={data.recipient_type} 
                                    onChange={e => setData('recipient_type', e.target.value as any)}
                                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none bg-white"
                                >
                                    <option value="Family">Individual & Family</option>
                                    <option value="Shelter">Partner Shelter / Organization</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-600">Organization / Family Name *</label>
                                <input 
                                    type="text" 
                                    value={data.organization_name} 
                                    onChange={e => setData('organization_name', e.target.value)}
                                    placeholder="e.g., Hope Harbor Family Shelter or Rivera Family" 
                                    required
                                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                />
                                {errors.organization_name && <span className="text-red-500 text-xs">{errors.organization_name}</span>}
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-600">Contact Person / Representative</label>
                                <input 
                                    type="text" 
                                    value={data.contact_person} 
                                    onChange={e => setData('contact_person', e.target.value)}
                                    placeholder="e.g., Chloe Rivera or Elena Gomez" 
                                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                />
                            </div>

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
                                <label className="text-xs font-semibold text-slate-600">Address / Location</label>
                                <input 
                                    type="text" 
                                    value={data.address} 
                                    onChange={e => setData('address', e.target.value)}
                                    placeholder="Downtown Care District" 
                                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                />
                            </div>

                            <label className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={data.donor_visibility_consented}
                                    onChange={(event) => setData('donor_visibility_consented', event.target.checked)}
                                    className="mt-0.5 rounded border-slate-300 text-[#0E4735] focus:ring-[#0E4735]"
                                />
                                <span>I confirm this recipient has agreed that their name may be shown to donors when items are delivered.</span>
                            </label>

                            <div className="flex space-x-2 pt-3">
                                <button 
                                    type="button" 
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold text-sm hover:bg-slate-200 transition"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={processing}
                                    className="flex-1 bg-[#0E4735] text-white py-3 rounded-xl font-semibold text-sm hover:bg-emerald-950 transition shadow-sm disabled:opacity-50"
                                >
                                    {processing ? 'Saving...' : 'Save Recipient'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}
