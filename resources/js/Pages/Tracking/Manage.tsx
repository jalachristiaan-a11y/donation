import AppNavbar from '@/Components/AppNavbar';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent, useEffect, useState } from 'react';

interface TrackingUpdate {
    status: string;
    label: string;
    message: string | null;
    created_at: string;
    photo_url: string | null;
}

interface Donation {
    id: number;
    tracking_code: string;
    tracking_status: string;
    status_label: string;
    item_count: number;
    distributed_item_count: number;
    distribution_percent: number;
    donation_date: string;
    can_dispatch: boolean;
    emergency_appeal_title?: string | null;
    updates: TrackingUpdate[];
}

interface Props {
    donations: Donation[];
    statuses: Record<string, string>;
}

function DonationCard({ donation, statuses }: { donation: Donation; statuses: Record<string, string> }) {
    const [messageCopied, setMessageCopied] = useState(false);
    const [copyError, setCopyError] = useState(false);
    const statusKeys = Object.keys(statuses);
    const currentIndex = statusKeys.indexOf(donation.tracking_status);
    const nextStatus = statusKeys[currentIndex + 1];
    const { data, setData, post, processing, errors, reset } = useForm<{
        status: string;
        message: string;
        photo: File | null;
        photo_permission_confirmed: boolean;
    }>({
        status: nextStatus ?? '',
        message: '',
        photo: null,
        photo_permission_confirmed: false,
    });

    useEffect(() => {
        setData('status', statusKeys[currentIndex + 1] ?? '');
    }, [donation.tracking_status, currentIndex, setData]);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post(`/donation-tracking/${donation.id}/updates`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset('message', 'photo', 'photo_permission_confirmed'),
        });
    };

    const copyDonorMessage = async () => {
        try {
            await navigator.clipboard.writeText(
                `Thank you for your donation! Track its journey at ${window.location.origin}/track using code ${donation.tracking_code}.`,
            );
            setMessageCopied(true);
            setCopyError(false);
        } catch {
            setMessageCopied(false);
            setCopyError(true);
        }
    };

    return (
        <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="font-mono text-lg font-bold tracking-wide text-[#1C2421]">{donation.tracking_code}</p>
                    <p className="mt-1 text-xs text-slate-500">
                        {donation.item_count} {donation.item_count === 1 ? 'item' : 'items'} · Received {donation.donation_date}
                    </p>
                    {donation.emergency_appeal_title && (
                        <p className="mt-1 text-xs font-semibold text-amber-900">For emergency appeal: {donation.emergency_appeal_title}</p>
                    )}
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">{donation.status_label}</span>
            </header>

            <section className="mt-4" aria-label="Distribution progress">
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
                    className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100"
                >
                    <div className="h-full rounded-full bg-emerald-700 transition-[width]" style={{ width: `${donation.distribution_percent}%` }} />
                </div>
            </section>

            <div className="mt-4 flex flex-wrap gap-2">
                <a
                    href="/track"
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-50"
                >
                    Preview public tracker
                </a>
                <button
                    type="button"
                    onClick={copyDonorMessage}
                    className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-stone-50"
                >
                    {messageCopied ? 'Message copied' : 'Copy donor message'}
                </button>
            </div>
            {copyError && <p role="alert" className="mt-2 text-xs text-red-700">Could not copy automatically. Copy the tracking code above instead.</p>}

            <ol className="mt-5 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {Object.entries(statuses).map(([key, label], index) => (
                    <li key={key} className={`rounded-xl px-3 py-2 text-xs ${
                        index <= currentIndex ? 'bg-emerald-50 font-semibold text-emerald-800' : 'bg-stone-50 text-stone-500'
                    }`}>
                        {index + 1}. {label}
                    </li>
                ))}
            </ol>

            {nextStatus ? (
                <form onSubmit={submit} className="mt-5 space-y-3 border-t border-stone-100 pt-4">
                    <p className="text-sm font-semibold text-[#1C2421]">Post next journey update</p>
                    {donation.tracking_status === 'in_inventory' && donation.distributed_item_count < donation.item_count && (
                        <Link
                            href={`/distribute?donation_id=${donation.id}`}
                            className="inline-flex rounded-full bg-[#0E4735] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-950"
                        >
                            Distribute items from this donation
                        </Link>
                    )}
                    <div>
                        <label htmlFor={`message-${donation.id}`} className="mb-1 block text-xs font-medium text-slate-700">Optional public note</label>
                        <textarea
                            id={`message-${donation.id}`}
                            value={data.message}
                            onChange={(event) => setData('message', event.target.value)}
                            rows={2}
                            maxLength={500}
                            placeholder="A short donor-facing update. Do not include private recipient details."
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                        {errors.message && <p className="mt-1 text-xs text-red-700">{errors.message}</p>}
                    </div>
                    <div>
                        <label htmlFor={`photo-${donation.id}`} className="mb-1 block text-xs font-medium text-slate-700">Optional photo</label>
                        <input
                            id={`photo-${donation.id}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(event) => setData('photo', event.target.files?.[0] ?? null)}
                            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-stone-100 file:px-4 file:py-2 file:text-xs file:font-semibold"
                        />
                        <p className="mt-1 text-xs text-slate-500">Use photos of clothing only. Do not include faces, addresses, or identifying recipient details. Maximum 5 MB.</p>
                        {errors.photo && <p className="mt-1 text-xs text-red-700">{errors.photo}</p>}
                        {data.photo && (
                            <label className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={data.photo_permission_confirmed}
                                    onChange={(event) => setData('photo_permission_confirmed', event.target.checked)}
                                    className="mt-0.5 rounded border-stone-300 text-[#0E4735] focus:ring-[#0E4735]"
                                />
                                <span>I have permission from the recipient or partner organization to share this photo with donors, and it does not identify a recipient.</span>
                            </label>
                        )}
                        {errors.photo_permission_confirmed && <p className="mt-1 text-xs text-red-700">{errors.photo_permission_confirmed}</p>}
                    </div>
                    {errors.status && <p className="text-xs text-red-700">{errors.status}</p>}
                    {nextStatus === 'dispatched' && !donation.can_dispatch && (
                        <p className="text-xs text-amber-800">
                            The donation will be marked dispatched automatically after every item has a handout record.
                        </p>
                    )}
                    <button
                        type="submit"
                        disabled={processing || (nextStatus === 'dispatched' && !donation.can_dispatch)}
                        className="rounded-full bg-[#0E4735] px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {processing ? 'Saving…' : `Update to ${statuses[nextStatus]}`}
                    </button>
                </form>
            ) : (
                <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-900">This donation journey is complete.</p>
            )}

            {donation.updates.length > 0 && (
                <div className="mt-5 border-t border-stone-100 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Updates posted</p>
                    <ul className="mt-2 space-y-2">
                        {donation.updates.map((update, index) => (
                            <li key={`${update.status}-${index}`} className="text-xs text-stone-600">
                                <span className="font-semibold text-slate-800">{update.label}</span> · {update.created_at}
                                {update.message && <p className="mt-1">{update.message}</p>}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </article>
    );
}

export default function ManageDonationTracking({ donations, statuses }: Props) {
    return (
        <div className="threadshare-theme min-h-screen pb-16">
            <Head title="Donation journeys - ThreadShare" />
            <AppNavbar active="tracking" />
            <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
                <header>
                    <h1 className="text-3xl font-bold text-[#1C2421]">Donation journeys</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
                        Share verified progress with donors. Notes and photos on this page are public to anyone with the tracking code; never include private recipient information.
                    </p>
                </header>
                {donations.length ? (
                    <div className="space-y-4">
                        {donations.map((donation) => <DonationCard key={donation.id} donation={donation} statuses={statuses} />)}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-600">
                        No donations to track yet. New tracking codes will appear here when clothing is received through Inventory.
                    </div>
                )}
            </main>
        </div>
    );
}
