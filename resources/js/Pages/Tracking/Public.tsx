import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { FormEvent } from 'react';
import ViewAsBanner from '@/Components/ViewAsBanner';

interface TimelineUpdate {
    status: string;
    label: string;
    message: string | null;
    created_at: string;
    photo_url: string | null;
}

interface TrackedDonation {
    tracking_code: string;
    tracking_status: string;
    received_at: string;
    item_count: number;
    distributed_item_count: number;
    distribution_percent: number;
    emergency_appeal_title: string | null;
    timeline: TimelineUpdate[];
}

interface Props {
    donation: TrackedDonation | null;
    searched: boolean;
}

const stages = [
    { key: 'received', label: 'Received' },
    { key: 'processing_cleaned', label: 'Processing & cleaning' },
    { key: 'packaged', label: 'Packed for distribution' },
    { key: 'in_inventory', label: 'In inventory' },
    { key: 'dispatched', label: 'Dispatched to a community partner' },
    { key: 'delivered', label: 'Delivery confirmed' },
];

export default function PublicTracking({ donation, searched }: Props) {
    const { data, setData, post, processing, errors } = useForm({ tracking_code: '' });
    const viewAs = usePage().props.viewAs;

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/track', { preserveScroll: true });
    };

    const currentStageIndex = donation
        ? stages.findIndex((stage) => stage.key === donation.tracking_status)
        : -1;

    return (
        <div className="threadshare-theme min-h-screen bg-[#F7F7FA] px-4 py-8 sm:py-14">
            <Head title="Track your donation - ThreadShare" />
            {viewAs?.active && <ViewAsBanner role={viewAs.role} />}
            <header className="mx-auto flex max-w-3xl items-center justify-between">
                <Link href="/" className="text-lg font-bold tracking-tight text-[#1C2421]">ThreadShare</Link>
                <nav className="flex items-center gap-4">
                    <Link href="/login" className="text-sm font-semibold text-slate-600 hover:text-[#1C2421]">Donor sign in</Link>
                    <Link href="/" className="text-sm font-semibold text-slate-600 hover:text-[#1C2421]">Home</Link>
                </nav>
            </header>

            <main className="mx-auto mt-10 max-w-2xl">
                <div className="text-center">
                    <span className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Donation journey</span>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#1C2421] sm:text-4xl">Track your donation</h1>
                    <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600">
                        Enter the private tracking code on your donation receipt to see its latest journey update.
                    </p>
                </div>

                <form onSubmit={submit} className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex sm:items-start sm:gap-3 sm:p-5">
                    <div className="min-w-0 flex-1">
                        <label htmlFor="tracking-code" className="mb-1.5 block text-sm font-semibold text-slate-800">Tracking code</label>
                        <input
                            id="tracking-code"
                            value={data.tracking_code}
                            onChange={(event) => setData('tracking_code', event.target.value.toUpperCase())}
                            placeholder="e.g. TS-ABCD-EFGH"
                            autoComplete="off"
                            maxLength={20}
                            required
                            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm uppercase tracking-wide"
                        />
                        {errors.tracking_code && <p className="mt-1 text-xs text-red-700">{errors.tracking_code}</p>}
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="mt-3 w-full rounded-full bg-[#0E4735] px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-950 disabled:opacity-60 sm:mt-7 sm:w-auto"
                    >
                        {processing ? 'Checking…' : 'Track'}
                    </button>
                </form>

                {searched && !donation && (
                    <div role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                        We couldn’t find a donation with that code. Check it and try again, or contact the donation team.
                    </div>
                )}

                {donation && (
                    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tracking code</p>
                                <p className="mt-1 font-mono text-lg font-bold tracking-wide text-[#1C2421]">{donation.tracking_code}</p>
                            </div>
                            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                                {stages[currentStageIndex]?.label ?? 'Journey in progress'}
                            </span>
                        </div>

                        <div className="mt-6">
                            <p className="text-sm font-semibold text-[#1C2421]">
                                {donation.item_count} {donation.item_count === 1 ? 'garment' : 'garments'} in this donation
                            </p>
                            <div className="mt-4" aria-label="Distribution progress">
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
                            </div>
                            {donation.emergency_appeal_title && (
                                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950">
                                    Donated for: <span className="font-semibold">{donation.emergency_appeal_title}</span>
                                </p>
                            )}
                            <ol className="mt-5 space-y-0">
                                {stages.map((stage, index) => {
                                    const completed = index <= currentStageIndex;
                                    const update = donation.timeline.find((entry) => entry.status === stage.key);
                                    return (
                                        <li key={stage.key} className="relative flex gap-4 pb-6 last:pb-0">
                                            {index < stages.length - 1 && (
                                                <span className={`absolute left-[11px] top-6 h-[calc(100%-1rem)] w-0.5 ${index < currentStageIndex ? 'bg-emerald-600' : 'bg-slate-200'}`} />
                                            )}
                                            <span className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                                                completed ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white text-transparent'
                                            }`}>
                                                {completed && <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.415l-7.25 7.25a1 1 0 01-1.415 0l-3.25-3.25A1 1 0 015.204 9.29l2.543 2.543 6.543-6.543a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className={`text-sm font-semibold ${completed ? 'text-[#1C2421]' : 'text-slate-400'}`}>{stage.label}</p>
                                                {update && (
                                                    <>
                                                        <p className="mt-1 text-xs text-slate-500">{update.created_at}</p>
                                                        {update.message && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{update.message}</p>}
                                                        {update.photo_url && (
                                                            <img
                                                                src={update.photo_url}
                                                                alt={`Donation update: ${stage.label}`}
                                                                className="mt-3 max-h-64 w-full rounded-xl object-cover"
                                                                loading="lazy"
                                                            />
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        </div>
                        <p className="mt-6 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                            To protect recipient privacy, this page does not show names, faces, or exact locations. Donations may be grouped with other items.
                        </p>
                    </section>
                )}

                <p className="mt-6 text-center text-xs text-slate-500">
                    Keep your tracking code private. Need help? <Link href="/#donation-inquiry" className="font-semibold text-[#0E4735] hover:underline">Contact us</Link>.
                </p>
            </main>
        </div>
    );
}
