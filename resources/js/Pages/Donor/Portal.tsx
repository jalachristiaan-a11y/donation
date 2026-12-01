import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { FormEvent, useEffect, useState } from 'react';
import LogoMark from '@/Components/LogoMark';
import LogoutConfirmationButton from '@/Components/LogoutConfirmationButton';
import ViewAsBanner from '@/Components/ViewAsBanner';

interface TrackingUpdate {
    status: string;
    label: string;
    message: string | null;
    created_at: string;
    photo_url: string | null;
}

interface DonatedItem {
    id: number;
    name: string;
    size: string | null;
    status_label: string;
    recipient_name: string | null;
    distribution_date: string | null;
}

interface Donation {
    id: number;
    tracking_code: string | null;
    tracking_status: string;
    status_label: string;
    item_count: number;
    distributed_item_count: number;
    distribution_percent: number;
    donation_date: string;
    items: DonatedItem[];
    updates: TrackingUpdate[];
}

interface DonationInquiry {
    id: number;
    items_description: string;
    estimated_quantity: number | null;
    delivery_preference: 'drop_off' | 'pick_up' | 'not_sure';
    donation_intent: 'system' | 'specific_recipient';
    recipient_name: string | null;
    recipient_details: string | null;
    emergency_appeal_title?: string | null;
    status: string;
    created_at: string;
}

interface CommunityNeed {
    id: number;
    title: string;
    public_location: string;
    summary: string;
    clothing_needs: string;
    target_items: number | null;
    image_url: string | null;
    donated_items: number;
}

interface SelectedAppeal {
    id: number;
    title: string;
    clothing_needs: string;
}

interface Props {
    activeSection: 'donate' | 'journey' | 'items' | 'needs';
    donations: Donation[];
    inquiries: DonationInquiry[];
    communityNeeds: CommunityNeed[];
    selectedAppeal: SelectedAppeal | null;
    appealUnavailable: boolean;
}

const donationStages = [
    { key: 'received', label: 'Received' },
    { key: 'processing_cleaned', label: 'Processing & cleaning' },
    { key: 'packaged', label: 'Packed for distribution' },
    { key: 'in_inventory', label: 'In inventory' },
    { key: 'dispatched', label: 'Dispatched to a community partner' },
    { key: 'delivered', label: 'Delivery confirmed' },
];

const deliveryLabels: Record<DonationInquiry['delivery_preference'], string> = {
    drop_off: 'Drop-off',
    pick_up: 'Pick-up',
    not_sure: 'Not sure yet',
};

const navigation = [
    { label: 'Donate', href: '/my-donations', id: 'donate', icon: 'donate' },
    { label: 'Community Needs', href: '/my-donations/needs', id: 'needs', icon: 'needs' },
    { label: 'Journey Progress', href: '/my-donations/journey', id: 'journey', icon: 'journey' },
    { label: 'Donate Items', href: '/my-donations/items', id: 'items', icon: 'items' },
];

function NavigationIcon({ name }: { name: string }) {
    const shared = {
        className: 'h-5 w-5 shrink-0',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
        viewBox: '0 0 24 24',
        'aria-hidden': true as const,
    };

    if (name === 'journey') {
        return <svg {...shared}><path d="M4 19.5h16M6.5 16v-4m5 4V7m5 9v-6" /><path d="m5.5 9 5-4 4 3 4-4" /></svg>;
    }

    if (name === 'items') {
        return <svg {...shared}><path d="m12 3 8.25 4.5v9L12 21l-8.25-4.5v-9z" /><path d="m3.75 7.5 8.25 4.5 8.25-4.5M12 12v9" /></svg>;
    }

    if (name === 'needs') {
        return <svg {...shared}><path d="M12 21s-7.5-4.35-7.5-10.1a4.1 4.1 0 0 1 7.5-2.2 4.1 4.1 0 0 1 7.5 2.2C19.5 16.65 12 21 12 21Z" /><path d="M8.5 12h7" /></svg>;
    }

    return <svg {...shared}><path d="M12 20.25s-7.5-4.35-7.5-10.1a4.1 4.1 0 0 1 7.5-2.2 4.1 4.1 0 0 1 7.5 2.2c0 5.75-7.5 10.1-7.5 10.1Z" /><path d="M8.5 12h7m-3.5-3.5V15.5" /></svg>;
}

function SectionHeading({ section }: { section: Props['activeSection'] }) {
    const content = {
        donate: ['Welcome to your donor account', 'Learn how your donations make a difference and follow the next steps.'],
        needs: ['Community Needs', 'Browse verified clothing requests and choose a need your donation can support.'],
        journey: ['Journey Progress', 'Follow updates as your recorded donations are prepared and delivered.'],
        items: ['Donate Items', 'Tell us what you would like to give and review items already recorded for you.'],
    }[section];

    return (
        <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800">Donor account</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#1C2421]">{content[0]}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{content[1]}</p>
        </div>
    );
}

function InquiryForm({ inquiries, selectedAppeal }: { inquiries: DonationInquiry[]; selectedAppeal: SelectedAppeal | null }) {
    const [inquirySubmitted, setInquirySubmitted] = useState(false);
    const [selectedIntent, setSelectedIntent] = useState<'system' | 'specific_recipient' | null>(
        selectedAppeal ? 'specific_recipient' : null,
    );
    const inquiryForm = useForm({
        donation_intent: selectedAppeal ? 'specific_recipient' : 'system',
        emergency_appeal_id: selectedAppeal?.id ?? null,
        recipient_name: selectedAppeal?.title ?? '',
        recipient_details: '',
        items_description: selectedAppeal?.clothing_needs ?? '',
        estimated_quantity: '',
        delivery_preference: 'not_sure',
    });
    const linkedAppeal = selectedAppeal && inquiryForm.data.emergency_appeal_id === selectedAppeal.id
        ? selectedAppeal
        : null;

    const submitInquiry = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setInquirySubmitted(false);
        inquiryForm.post('/my-donation-inquiries', {
            preserveScroll: true,
            onSuccess: () => {
                inquiryForm.reset();
                inquiryForm.setData('emergency_appeal_id', null);
                if (selectedAppeal) {
                    inquiryForm.setData('items_description', '');
                    inquiryForm.setData('recipient_name', '');
                    inquiryForm.setData('recipient_details', '');
                }
                setSelectedIntent(null);
                setInquirySubmitted(true);
            },
        });
    };

    return (
        <>
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Plan a donation</p>
                    <h2 className="mt-1 text-xl font-bold text-[#1C2421]">Tell us what you would like to donate</h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        Send our team a quick note and we’ll help arrange the next steps. This form is a first step, not a confirmed donation; we’ll record suitable clothes for the community after we receive and check them.
                    </p>
                </div>

                {inquirySubmitted && (
                    <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                        Your inquiry was sent. The donation team will review it and contact you.
                    </p>
                )}

                {!selectedIntent ? (
                    <div className="mt-5">
                        <h3 className="text-base font-semibold text-slate-800">How would you like to help?</h3>
                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            {[
                                {
                                    value: 'specific_recipient' as const,
                                    title: 'I’d like to help someone I know',
                                    description: 'Tell us a little about them. Our team will review your request and let you know if a direct donation can be arranged.',
                                },
                                {
                                    value: 'system' as const,
                                    title: 'I’d like to give where it’s needed most',
                                    description: 'Our team will decide where your clothes can help most after we receive and check them.',
                                },
                            ].map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => {
                                        inquiryForm.setData('donation_intent', option.value);
                                        setSelectedIntent(option.value);
                                    }}
                                    className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-slate-900 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                                >
                                    <span className="block text-base font-bold text-[#1C2421]">{option.title}</span>
                                    <span className="mt-2 block text-sm leading-relaxed text-slate-600">{option.description}</span>
                                    <span className="mt-4 inline-flex text-sm font-semibold text-[#1C2421]">Continue <span aria-hidden="true" className="ml-1">→</span></span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                <form onSubmit={submitInquiry} className="mt-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                        <div>
                            <p className="text-sm font-semibold text-slate-800">
                                {selectedIntent === 'specific_recipient'
                                    ? linkedAppeal ? 'Community need selected' : 'I’d like to help someone I know'
                                    : 'I’d like to give where it’s needed most'}
                            </p>
                            {!linkedAppeal && (
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    {selectedIntent === 'specific_recipient'
                                        ? 'Our team will review your request and let you know if a direct donation can be arranged.'
                                        : 'Our team will decide where your clothes can help most after we receive and check them.'}
                                </p>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                inquiryForm.setData('emergency_appeal_id', null);
                                inquiryForm.setData('items_description', '');
                                inquiryForm.setData('recipient_name', '');
                                inquiryForm.setData('recipient_details', '');
                                setSelectedIntent(null);
                            }}
                            className="text-sm font-semibold text-slate-700 underline underline-offset-2 hover:text-black"
                        >
                            Change option
                        </button>
                    </div>

                    {selectedIntent === 'specific_recipient' && linkedAppeal && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-sm font-semibold text-slate-800">Supporting {linkedAppeal.title}</p>
                            <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                We’ll include the community need’s location and details with your inquiry.
                            </p>
                        </div>
                    )}

                    {selectedIntent === 'specific_recipient' && !linkedAppeal && (
                        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="donor-recipient-name" className="mb-1.5 block text-sm font-semibold text-slate-800">
                                    Person or family’s name (if you know it)
                                </label>
                                <input
                                    id="donor-recipient-name"
                                    value={inquiryForm.data.recipient_name}
                                    onChange={(event) => inquiryForm.setData('recipient_name', event.target.value)}
                                    maxLength={150}
                                    placeholder="Name, if known"
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                                />
                                {inquiryForm.errors.recipient_name && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.recipient_name}</p>}
                            </div>
                            <div>
                                <label htmlFor="donor-recipient-details" className="mb-1.5 block text-sm font-semibold text-slate-800">
                                    How could clothing help them? *
                                </label>
                                <textarea
                                    id="donor-recipient-details"
                                    value={inquiryForm.data.recipient_details}
                                    onChange={(event) => inquiryForm.setData('recipient_details', event.target.value)}
                                    rows={2}
                                    maxLength={2000}
                                    required
                                    placeholder="For example, they may need clothes after an emergency"
                                    className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                                />
                                {inquiryForm.errors.recipient_details && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.recipient_details}</p>}
                            </div>
                            <p className="text-xs leading-relaxed text-slate-600 sm:col-span-2">
                                Our team will review your request and let you know if we can arrange a direct donation.
                            </p>
                        </div>
                    )}

                    <div>
                        <label htmlFor="donor-inquiry-items" className="mb-1.5 block text-sm font-semibold text-slate-800">
                            What would you like to donate? *
                        </label>
                        <textarea
                            id="donor-inquiry-items"
                            value={inquiryForm.data.items_description}
                            onChange={(event) => inquiryForm.setData('items_description', event.target.value)}
                            rows={3}
                            maxLength={2000}
                            required
                            placeholder="For example: gently used children's shirts and jackets"
                            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                        />
                        {inquiryForm.errors.items_description && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.items_description}</p>}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="donor-inquiry-quantity" className="mb-1.5 block text-sm font-semibold text-slate-800">
                                About how many items?
                            </label>
                            <input
                                id="donor-inquiry-quantity"
                                type="number"
                                min="1"
                                max="5000"
                                value={inquiryForm.data.estimated_quantity}
                                onChange={(event) => inquiryForm.setData('estimated_quantity', event.target.value)}
                                placeholder="e.g., 10"
                                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
                            />
                            <p className="mt-1 text-xs text-slate-500">A rough estimate is fine. You can leave this blank if you’re not sure.</p>
                            {inquiryForm.errors.estimated_quantity && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.estimated_quantity}</p>}
                        </div>
                        <div>
                            <label htmlFor="donor-inquiry-delivery" className="mb-1.5 block text-sm font-semibold text-slate-800">
                                Handoff preference *
                            </label>
                            <select
                                id="donor-inquiry-delivery"
                                value={inquiryForm.data.delivery_preference}
                                onChange={(event) => inquiryForm.setData('delivery_preference', event.target.value)}
                                required
                                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm"
                            >
                                <option value="not_sure">Not sure yet</option>
                                <option value="drop_off">Drop-off</option>
                                <option value="pick_up">Pick-up</option>
                            </select>
                            {inquiryForm.errors.delivery_preference && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.delivery_preference}</p>}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={inquiryForm.processing}
                        className="rounded-full bg-[#0E4735] px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {inquiryForm.processing ? 'Sending…' : 'Send donation inquiry'}
                    </button>
                </form>
                )}

            </section>

            {inquiries.length > 0 && (
                <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                    <h2 className="text-xl font-bold text-[#1C2421]">Your previous inquiries</h2>
                    <p className="mt-1 text-sm text-slate-600">Check the details and current status of donation inquiries you’ve sent.</p>
                    <ul className="mt-4 space-y-3">
                        {inquiries.map((inquiry) => (
                            <li key={inquiry.id} className="rounded-xl bg-slate-50 p-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <p className="whitespace-pre-line text-sm font-medium text-[#1C2421]">{inquiry.items_description}</p>
                                        <p className="mt-1 text-xs font-medium text-slate-700">
                                            {inquiry.donation_intent === 'specific_recipient'
                                                ? `For: ${inquiry.recipient_name || 'a specific recipient'}`
                                                : 'Where it’s needed most'}
                                        </p>
                                        {inquiry.emergency_appeal_title && (
                                            <p className="mt-1 text-xs font-semibold text-amber-900">Emergency appeal: {inquiry.emergency_appeal_title}</p>
                                        )}
                                        {inquiry.recipient_details && (
                                            <p className="mt-1 whitespace-pre-line text-xs text-slate-600">{inquiry.recipient_details}</p>
                                        )}
                                        <p className="mt-1 text-xs text-slate-600">
                                            {inquiry.estimated_quantity ? `About ${inquiry.estimated_quantity} items · ` : ''}
                                            {deliveryLabels[inquiry.delivery_preference]} · {inquiry.created_at}
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">{inquiry.status}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}

function DonationItems({ donations }: { donations: Donation[] }) {
    const items = donations.flatMap((donation) => donation.items.map((item) => ({
        ...item,
        donationDate: donation.donation_date,
        trackingCode: donation.tracking_code,
    })));

    return (
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-xl font-bold text-[#1C2421]">Items recorded for your donations</h2>
            <p className="mt-1 text-sm text-slate-600">Items appear here after the donation team receives and records them.</p>
            {items.length ? (
                <ul className="mt-5 space-y-3">
                    {items.map((item) => (
                        <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                            <div>
                                <p className="text-sm font-semibold text-[#1C2421]">
                                    {item.name}{item.size ? ` · Size ${item.size}` : ''}
                                </p>
                                <p className="mt-1 text-xs text-slate-600">
                                    {item.status_label} · Received {item.donationDate}
                                    {item.distribution_date ? ` · ${item.distribution_date}` : ''}
                                    {item.status_label === 'Distributed' && (
                                        item.recipient_name
                                            ? ` · Distributed to ${item.recipient_name}`
                                            : ' · Distributed to a community partner'
                                    )}
                                </p>
                                {item.trackingCode && <p className="mt-1 font-mono text-xs text-slate-500">{item.trackingCode}</p>}
                            </div>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                item.status_label === 'Distributed'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-50 text-amber-800'
                            }`}>
                                {item.status_label}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    No items have been recorded yet. Send a donation inquiry above, then the team will add your items after receiving them.
                </p>
            )}
        </section>
    );
}

function JourneyProgress({ donations }: { donations: Donation[] }) {
    if (!donations.length) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <h2 className="text-lg font-semibold text-[#1C2421]">No donations are linked yet</h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
                    When the donation team records a donation using this donor profile, its journey will show up here. You can also use a tracking code to follow a donation without signing in.
                </p>
                <Link href="/my-donations/items" className="mt-5 inline-flex rounded-full bg-[#0E4735] px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950">
                    Plan a donation
                </Link>
                <Link href="/track" className="ml-3 mt-5 inline-flex rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                    Track with a code
                </Link>
            </div>
        );
    }

    return (
        <>
            <div className="mb-5 flex justify-end">
                <Link href="/track" className="text-sm font-semibold text-[#0E4735] hover:underline">Track with a code instead</Link>
            </div>
            <div className="space-y-5">
                {donations.map((donation) => {
                    const currentIndex = donationStages.findIndex((entry) => entry.key === donation.tracking_status);

                    return (
                        <article key={donation.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                            <div className="p-5 sm:p-7">
                                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tracking code</p>
                                        <p className="mt-1 font-mono text-lg font-bold tracking-wide text-[#1C2421]">
                                            {donation.tracking_code ?? 'Tracking code not available'}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {donation.item_count} {donation.item_count === 1 ? 'garment' : 'garments'} · Received {donation.donation_date}
                                        </p>
                                    </div>
                                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                                        donation.tracking_status === 'delivered'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-amber-50 text-amber-800'
                                    }`}>
                                        {donation.status_label}
                                    </span>
                                </header>

                                <section className="mt-4" aria-label="Distribution progress">
                                    <div className="flex items-center justify-between gap-3 text-xs">
                                        <span className="font-semibold text-slate-700">Items distributed</span>
                                        <span className="text-slate-600">
                                            {donation.distributed_item_count} of {donation.item_count} · {donation.distribution_percent}%
                                        </span>
                                    </div>
                                    <div
                                        role="progressbar"
                                        aria-label="Items distributed"
                                        aria-valuemin={0}
                                        aria-valuemax={donation.item_count}
                                        aria-valuenow={donation.distributed_item_count}
                                        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                                    >
                                        <div
                                            className="h-full rounded-full bg-emerald-700 transition-[width]"
                                            style={{ width: `${donation.distribution_percent}%` }}
                                        />
                                    </div>
                                </section>

                                <section className="mt-5" aria-label="Donation journey progress">
                                    <h2 className="text-sm font-bold text-[#1C2421]">Journey progress</h2>
                                    <ol className="mt-4 space-y-0">
                                        {donationStages.map((stage, index) => {
                                            const isComplete = index <= currentIndex;
                                            const update = donation.updates.find((entry) => entry.status === stage.key);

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
                                                            : 'border-slate-300 bg-white text-transparent'
                                                    }`}>
                                                        {isComplete ? '✓' : ''}
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className={`text-sm ${
                                                            index === currentIndex
                                                                ? 'font-bold text-emerald-800'
                                                                : isComplete
                                                                    ? 'font-medium text-slate-800'
                                                                    : 'text-slate-400'
                                                        }`}>
                                                            {stage.label}{index === currentIndex ? ' · Current' : ''}
                                                        </p>
                                                        {update && <p className="mt-0.5 text-xs text-slate-500">{update.created_at}</p>}
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                    <p className="mt-3 text-xs text-slate-500">This tracker checks for updates automatically every 30 seconds.</p>
                                </section>
                            </div>

                            {donation.updates.length ? (
                                <ol className="space-y-4 border-t border-slate-100 bg-slate-50 p-4 sm:p-6">
                                    {donation.updates.map((update, index) => (
                                        <li key={`${donation.id}-${index}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                            {update.photo_url && (
                                                <img
                                                    src={update.photo_url}
                                                    alt={`Approved donation photo: ${update.label}`}
                                                    className="max-h-[65vh] w-full bg-slate-950 object-contain"
                                                    loading="lazy"
                                                />
                                            )}
                                            <div className="p-4 sm:p-5">
                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <p className="text-base font-bold text-[#1C2421]">{update.label}</p>
                                                    <p className="text-xs text-slate-500">{update.created_at}</p>
                                                </div>
                                                {update.message && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{update.message}</p>}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            ) : (
                                <p className="border-t border-slate-100 p-5 text-sm text-slate-600">
                                    Your donation has been received. Updates and approved photos will appear here as it moves through the process.
                                </p>
                            )}
                        </article>
                    );
                })}
            </div>
            <p className="mt-6 text-center text-xs text-slate-500">
                Photos and updates are shared without recipient names or identifying details.
            </p>
        </>
    );
}

function CommunityNeeds({ needs }: { needs: CommunityNeed[] }) {
    if (!needs.length) {
        return (
            <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <h2 className="text-lg font-semibold text-[#1C2421]">No open clothing requests right now</h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
                    Our team will add verified community needs here. You can still send a general donation inquiry in the meantime.
                </p>
                <Link href="/my-donations/items" className="mt-5 inline-flex rounded-full bg-[#0E4735] px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950">
                    Plan a general donation
                </Link>
            </section>
        );
    }

    return (
        <div className="space-y-4">
            {needs.map((need) => {
                const progress = need.target_items
                    ? Math.min(100, Math.round(need.donated_items / need.target_items * 100))
                    : null;

                return (
                    <article key={need.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        {need.image_url && (
                            <img src={need.image_url} alt="" className="max-h-64 w-full object-cover" loading="lazy" />
                        )}
                        <div className="p-5 sm:p-7">
                            <h2 className="text-xl font-bold text-[#1C2421]">{need.title}</h2>
                            <p className="mt-1 text-sm font-medium text-slate-600">{need.public_location}</p>
                            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">{need.summary}</p>
                            <div className="mt-5 rounded-xl bg-[#F6F8F5] p-4">
                                <h3 className="text-sm font-semibold text-[#1C2421]">Clothing needed</h3>
                                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{need.clothing_needs}</p>
                            </div>
                            {progress !== null && (
                                <section className="mt-5" aria-label={`Donation progress for ${need.title}`}>
                                    <div className="flex items-center justify-between gap-3 text-xs">
                                        <span className="font-semibold text-slate-700">Items received</span>
                                        <span className="text-slate-600">{need.donated_items} of {need.target_items}</span>
                                    </div>
                                    <div
                                        role="progressbar"
                                        aria-label={`Items received for ${need.title}`}
                                        aria-valuemin={0}
                                        aria-valuemax={need.target_items ?? undefined}
                                        aria-valuenow={need.donated_items}
                                        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                                    >
                                        <div className="h-full rounded-full bg-emerald-700" style={{ width: `${progress}%` }} />
                                    </div>
                                </section>
                            )}
                            <Link
                                href={`/my-donations/items?appeal=${need.id}`}
                                className="mt-5 inline-flex rounded-full bg-[#0E4735] px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                            >
                                Donate toward this need
                            </Link>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}

export default function DonorPortal({ activeSection, donations, inquiries, communityNeeds, selectedAppeal, appealUnavailable }: Props) {
    const user = usePage().props.auth.user;
    const viewAs = usePage().props.viewAs;
    const [collapsed, setCollapsed] = useState(() => (
        typeof window !== 'undefined'
        && window.localStorage.getItem('threadshare-donor-sidebar-collapsed') === 'true'
    ));
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        window.localStorage.setItem('threadshare-donor-sidebar-collapsed', String(collapsed));
    }, [collapsed]);

    useEffect(() => {
        const refreshTimer = window.setInterval(() => {
            router.reload({ only: ['donations', 'inquiries'] });
        }, 30000);

        return () => window.clearInterval(refreshTimer);
    }, []);

    return (
        <div className="threadshare-theme threadshare-donor-theme min-h-screen bg-[#F7F7FA]">
            <Head title={`${activeSection === 'donate' ? 'Donate' : activeSection === 'journey' ? 'Journey Progress' : activeSection === 'needs' ? 'Community Needs' : 'Donate Items'} - ThreadShare`} />
            {viewAs?.active && <ViewAsBanner role={viewAs.role} />}

            <aside className={`threadshare-admin-sidebar ${collapsed ? 'threadshare-admin-sidebar--collapsed' : ''}`}>
                <div className={`relative flex h-[72px] items-center ${collapsed ? 'justify-center px-0' : 'justify-between px-4'}`}>
                    {collapsed ? (
                        <button
                            type="button"
                            onClick={() => setCollapsed(false)}
                            aria-label="Expand menu"
                            title="Expand menu"
                            className="threadshare-sidebar-toggle h-10 w-10"
                        >
                            <svg className="h-6 w-6 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                    ) : (
                        <>
                            <Link href="/my-donations" className="flex min-w-0 items-center gap-2.5" aria-label="ThreadShare donor home">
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

                <nav aria-label="Donor menu" className="mt-2 flex flex-1 flex-col gap-1 px-3">
                    {navigation.map((link) => {
                        const selected = activeSection === link.id;

                        return (
                            <Link
                                key={link.id}
                                href={link.href}
                                aria-current={selected ? 'page' : undefined}
                                title={collapsed ? link.label : undefined}
                                className={`threadshare-sidebar-link ${selected ? 'threadshare-sidebar-link--active' : ''} ${collapsed ? 'justify-center px-0' : ''}`}
                            >
                                <NavigationIcon name={link.icon} />
                                {!collapsed && <span className="truncate">{link.label}</span>}
                                {!collapsed && selected && <span className="ml-auto text-sm leading-none" aria-hidden="true">›</span>}
                            </Link>
                        );
                    })}
                </nav>

                <div className={`mt-auto border-t border-slate-100 p-3 ${collapsed ? 'flex justify-center' : ''}`}>
                    <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E4735] text-sm font-semibold text-white">
                            {user.name?.charAt(0).toUpperCase() || 'D'}
                        </span>
                        {!collapsed && (
                            <>
                                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#1C2421]">{user.name}</span>
                                {!viewAs?.active && <LogoutConfirmationButton className="text-xs font-medium text-slate-500 hover:text-red-600">Log out</LogoutConfirmationButton>}
                            </>
                        )}
                    </div>
                    {collapsed && !viewAs?.active && (
                        <LogoutConfirmationButton className="mt-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600" >
                            <span className="sr-only">Log out</span>
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
                            </svg>
                        </LogoutConfirmationButton>
                    )}
                </div>
            </aside>

            <header className="threadshare-admin-mobile-header">
                <Link href="/my-donations" className="flex items-center gap-2 font-semibold text-[#1C2421]">
                    <LogoMark className="h-7 w-7" />
                    <span>ThreadShare</span>
                </Link>
            </header>

            {mobileMenuOpen && (
                <nav aria-label="Account menu" className="threadshare-mobile-more-menu">
                    <p className="px-3 py-2 text-sm font-semibold text-slate-700">{user.name}</p>
                    {!viewAs?.active && (
                        <LogoutConfirmationButton className="block w-full rounded-lg px-3 py-3 text-left text-sm text-red-600 hover:bg-red-50">
                            Log out
                        </LogoutConfirmationButton>
                    )}
                </nav>
            )}

            <nav className="threadshare-mobile-bottom-nav" aria-label="Primary navigation">
                {navigation.map((link) => {
                    const selected = activeSection === link.id;
                    const label = link.id === 'journey' ? 'Journey' : link.id === 'items' ? 'Items' : link.id === 'needs' ? 'Needs' : link.label;

                    return (
                        <Link
                            key={link.id}
                            href={link.href}
                            aria-current={selected ? 'page' : undefined}
                            className={`threadshare-mobile-bottom-nav__item ${selected ? 'threadshare-mobile-bottom-nav__item--active' : ''}`}
                        >
                            <NavigationIcon name={link.icon} />
                            <span>{label}</span>
                        </Link>
                    );
                })}
                <button
                    type="button"
                    onClick={() => setMobileMenuOpen((open) => !open)}
                    aria-label={mobileMenuOpen ? 'Close account menu' : 'Open account menu'}
                    aria-expanded={mobileMenuOpen}
                    className={`threadshare-mobile-bottom-nav__item ${mobileMenuOpen ? 'threadshare-mobile-bottom-nav__item--active' : ''}`}
                >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <circle cx="5" cy="12" r="1" />
                        <circle cx="12" cy="12" r="1" />
                        <circle cx="19" cy="12" r="1" />
                    </svg>
                    <span>More</span>
                </button>
            </nav>

            <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
                <SectionHeading section={activeSection} />

                {activeSection === 'donate' && (
                    <div className="space-y-7">
                        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Give clothing a second life</p>
                            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#1C2421]">Every donation helps someone feel cared for.</h2>
                            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                                Share clean, gently used clothing with people and communities who need it. Start by telling our team what you have; they’ll help coordinate the handoff.
                            </p>
                            <Link href="/my-donations/items" className="mt-6 inline-flex rounded-full bg-[#0E4735] px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-950">
                                Start a donation
                            </Link>
                        </section>

                        <section className="grid gap-4 sm:grid-cols-3" aria-label="Donation steps">
                            {[
                                ['1', 'Tell us what you have', 'Send a short inquiry with the clothing and an estimate of the quantity.'],
                                ['2', 'Coordinate the handoff', 'Our team will follow up about drop-off or pick-up arrangements.'],
                                ['3', 'Follow the journey', 'Once received, see progress updates and approved photos in your account.'],
                            ].map(([number, title, description]) => (
                                <article key={number} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E9EDE8] text-sm font-bold text-[#0E4735]">{number}</span>
                                    <h2 className="mt-4 text-base font-bold text-[#1C2421]">{title}</h2>
                                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                                </article>
                            ))}
                        </section>

                        <div className="flex flex-wrap gap-3">
                            <Link href="/my-donations/items" className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                                Donate Items
                            </Link>
                            <Link href="/my-donations/journey" className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                                View Journey Progress
                            </Link>
                        </div>
                    </div>
                )}

                {activeSection === 'journey' && <JourneyProgress donations={donations} />}

                {activeSection === 'needs' && <CommunityNeeds needs={communityNeeds} />}

                {activeSection === 'items' && (
                    <>
                        {appealUnavailable && (
                            <p role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                                That community request is no longer open. You can browse current needs or send a general donation inquiry.
                                <Link href="/my-donations/needs" className="ml-1 font-semibold underline underline-offset-2">Browse community needs</Link>
                            </p>
                        )}
                        {viewAs?.active ? (
                            <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                                This is a read-only preview. Donation inquiries and account changes are disabled.
                            </p>
                        ) : (
                            <InquiryForm inquiries={inquiries} selectedAppeal={selectedAppeal} />
                        )}
                        <DonationItems donations={donations} />
                    </>
                )}
            </main>
        </div>
    );
}
