import AppNavbar from '@/Components/AppNavbar';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

interface DonationInquiry {
    id: number;
    donor_id: number | null;
    donor_name: string;
    is_anonymous: boolean;
    email?: string | null;
    phone?: string | null;
    items_description: string;
    estimated_quantity?: number | null;
    delivery_preference: 'drop_off' | 'pick_up' | 'not_sure';
    donation_intent: 'system' | 'specific_recipient';
    recipient_name: string | null;
    recipient_details: string | null;
    emergency_appeal_id: number | null;
    emergency_appeal_title: string | null;
    status: 'Pending' | 'Contacted' | 'Accepted' | 'Declined' | 'Received';
    created_at: string;
}

interface Props {
    inquiries: DonationInquiry[];
}

const progressStatuses: DonationInquiry['status'][] = ['Pending', 'Contacted', 'Accepted', 'Received'];

const deliveryLabels: Record<DonationInquiry['delivery_preference'], string> = {
    drop_off: 'Drop-off',
    pick_up: 'Pick-up',
    not_sure: 'Not sure yet',
};

export default function DonationInquiriesIndex({ inquiries }: Props) {
    const [updatingId, setUpdatingId] = useState<number | null>(null);
    const [creatingDonorId, setCreatingDonorId] = useState<number | null>(null);
    const [donorCreationErrors, setDonorCreationErrors] = useState<Record<number, string>>({});
    const [statusErrors, setStatusErrors] = useState<Record<number, string>>({});

    const updateStatus = (inquiry: DonationInquiry, status: DonationInquiry['status']) => {
        setStatusErrors((errors) => {
            const nextErrors = { ...errors };
            delete nextErrors[inquiry.id];
            return nextErrors;
        });

        setUpdatingId(inquiry.id);
        router.patch(`/donation-inquiries/${inquiry.id}`, { status }, {
            preserveScroll: true,
            onError: (errors) => {
                setStatusErrors((currentErrors) => ({
                    ...currentErrors,
                    [inquiry.id]: errors.status ?? 'Could not update this inquiry status.',
                }));
            },
            onFinish: () => setUpdatingId(null),
        });
    };

    const createDonor = (inquiry: DonationInquiry) => {
        setCreatingDonorId(inquiry.id);
        setDonorCreationErrors((errors) => {
            const nextErrors = { ...errors };
            delete nextErrors[inquiry.id];
            return nextErrors;
        });
        router.post(`/donation-inquiries/${inquiry.id}/donor`, {}, {
            preserveScroll: true,
            onError: (errors) => {
                setDonorCreationErrors((currentErrors) => ({
                    ...currentErrors,
                    [inquiry.id]: errors.donor_name ?? errors.donor_contact ?? 'Could not create or link this donor.',
                }));
            },
            onFinish: () => setCreatingDonorId(null),
        });
    };

    return (
        <div className="threadshare-theme min-h-screen pb-16">
            <Head title="Donation inquiries - ThreadShare" />
            <AppNavbar active="inquiries" />

            <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
                <header>
                    <h1 className="text-3xl font-bold text-[#1C2421]">Donation inquiries</h1>
                    <p className="mt-2 text-sm text-stone-600">
                        Move each inquiry forward through its progress. Inquiries do not add items to inventory.
                    </p>
                </header>

                {inquiries.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
                        <h2 className="font-semibold text-[#1C2421]">No inquiries yet</h2>
                        <p className="mt-2 text-sm text-stone-600">
                            New requests submitted from the public landing page will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {inquiries.map((inquiry) => {
                            const currentStep = progressStatuses.indexOf(inquiry.status);
                            const isTerminal = inquiry.status === 'Received' || inquiry.status === 'Declined';

                            return (
                                <article key={inquiry.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="text-lg font-semibold text-[#1C2421]">{inquiry.donor_name}</h2>
                                                {inquiry.is_anonymous && (
                                                    <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
                                                        Anonymous
                                                    </span>
                                                )}
                                                {inquiry.emergency_appeal_title && (
                                                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
                                                        Appeal: {inquiry.emergency_appeal_title}
                                                    </span>
                                                )}
                                                {inquiry.donor_id && (
                                                    <Link
                                                        href="/donors"
                                                        className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                                                    >
                                                        Donor linked
                                                    </Link>
                                                )}
                                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                    inquiry.status === 'Declined'
                                                        ? 'bg-red-50 text-red-800'
                                                        : inquiry.status === 'Received'
                                                            ? 'bg-emerald-50 text-emerald-800'
                                                            : 'bg-amber-50 text-amber-900'
                                                }`}>
                                                    {inquiry.status}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-xs text-stone-500">Received {inquiry.created_at}</p>
                                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-700">
                                                {inquiry.is_anonymous && (inquiry.email || inquiry.phone) && (
                                                    <span className="basis-full text-xs font-medium text-stone-500">
                                                        Private contact supplied for donation coordination:
                                                    </span>
                                                )}
                                                {inquiry.email && (
                                                    <a className="underline underline-offset-2 hover:text-[#0E4735]" href={`mailto:${inquiry.email}`}>
                                                        {inquiry.email}
                                                    </a>
                                                )}
                                                {inquiry.phone && (
                                                    <a className="underline underline-offset-2 hover:text-[#0E4735]" href={`tel:${inquiry.phone}`}>
                                                        {inquiry.phone}
                                                    </a>
                                                )}
                                            </div>
                                        </div>

                                        {inquiry.status === 'Accepted' && !inquiry.is_anonymous && !inquiry.donor_id && (
                                            <div className="mt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => createDonor(inquiry)}
                                                    disabled={creatingDonorId === inquiry.id || (!inquiry.email && !inquiry.phone)}
                                                    className="rounded-full bg-[#0E4735] px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {creatingDonorId === inquiry.id ? 'Creating…' : 'Create donor'}
                                                </button>
                                                {!inquiry.email && !inquiry.phone && (
                                                    <p className="mt-1.5 text-xs text-stone-500">This inquiry needs a phone number or email before it can be linked to a donor.</p>
                                                )}
                                                {inquiry.status === 'Accepted' && (
                                                    <Link
                                                        href={`/inventory?appeal_inquiry_id=${inquiry.id}`}
                                                        className="inline-flex items-center rounded-full bg-[#0E4735] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950"
                                                    >
                                                        Record received clothing
                                                    </Link>
                                                )}
                                                {donorCreationErrors[inquiry.id] && (
                                                    <p role="alert" className="mt-1.5 text-xs text-red-700">{donorCreationErrors[inquiry.id]}</p>
                                                )}
                                            </div>
                                        )}

                                    </div>

                                    <section className="mt-5 border-t border-stone-100 pt-4" aria-label="Inquiry progress">
                                        {inquiry.status === 'Declined' ? (
                                            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                                                <p className="text-sm font-semibold text-red-800">Inquiry declined</p>
                                                <p className="mt-1 text-xs text-red-700">This inquiry is closed.</p>
                                            </div>
                                        ) : (
                                            <>
                                                <ol className="grid grid-cols-4 gap-2" aria-label={`Current status: ${inquiry.status}`}>
                                                    {progressStatuses.map((status, index) => {
                                                        const completed = index <= currentStep;
                                                        const current = status === inquiry.status;

                                                        return (
                                                            <li key={status} className="min-w-0">
                                                                <div className={`h-1.5 rounded-full ${completed ? 'bg-emerald-700' : 'bg-stone-200'}`} />
                                                                <p className={`mt-2 text-[11px] leading-tight sm:text-xs ${
                                                                    current ? 'font-bold text-emerald-800' : completed ? 'font-medium text-stone-700' : 'text-stone-400'
                                                                }`}>
                                                                    {status}
                                                                    {current && <span className="sr-only">, current status</span>}
                                                                </p>
                                                            </li>
                                                        );
                                                    })}
                                                </ol>
                                                {!isTerminal && (
                                                    <div className="mt-4 flex flex-wrap items-center gap-3">
                                                        {currentStep < progressStatuses.length - 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => updateStatus(inquiry, progressStatuses[currentStep + 1])}
                                                                disabled={updatingId === inquiry.id}
                                                                className="rounded-xl bg-[#0E4735] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                {updatingId === inquiry.id
                                                                    ? 'Updating…'
                                                                    : `Mark as ${progressStatuses[currentStep + 1]}`}
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (window.confirm('Decline this inquiry? This will close it and cannot be undone.')) {
                                                                    updateStatus(inquiry, 'Declined');
                                                                }
                                                            }}
                                                            disabled={updatingId === inquiry.id}
                                                            className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            Decline inquiry
                                                        </button>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                        {statusErrors[inquiry.id] && (
                                            <p role="alert" className="mt-2 text-sm text-red-700">{statusErrors[inquiry.id]}</p>
                                        )}
                                    </section>

                                    <div className="mt-4 grid gap-3 border-t border-stone-100 pt-4 text-sm sm:grid-cols-2">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Donation preference</p>
                                            <p className="mt-1 font-medium text-stone-800">
                                                {inquiry.donation_intent === 'specific_recipient'
                                                    ? `For ${inquiry.recipient_name}`
                                                    : 'Let the team decide where it goes'}
                                            </p>
                                            {inquiry.recipient_details && (
                                                <p className="mt-1 whitespace-pre-line text-stone-700">{inquiry.recipient_details}</p>
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Clothing offered</p>
                                            <p className="mt-1 whitespace-pre-line text-stone-700">{inquiry.items_description}</p>
                                        </div>
                                        <div className="space-y-3">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Estimated quantity</p>
                                                <p className="mt-1 text-stone-700">{inquiry.estimated_quantity ?? 'Not provided'}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Handoff preference</p>
                                                <p className="mt-1 text-stone-700">{deliveryLabels[inquiry.delivery_preference]}</p>
                                            </div>
                                        </div>
                                    </div>
                                    {inquiry.status !== 'Received' && inquiry.status !== 'Declined' && (
                                        <p className="mt-4 rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600">
                                            Mark as Received only after the clothing is physically received; then record it in Inventory.
                                        </p>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
}
