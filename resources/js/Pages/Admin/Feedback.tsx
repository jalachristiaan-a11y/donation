import AppNavbar from '@/Components/AppNavbar';
import InputError from '@/Components/InputError';
import { PageProps } from '@/types';
import { Head, useForm, usePage } from '@inertiajs/react';
import { FormEvent } from 'react';

interface FeedbackEntry {
    id: number;
    distribution: string;
    distributionDate: string | null;
    rating: number;
    comments: string;
    recordedBy: string;
    createdAt: string;
}

interface DistributionOption {
    id: number;
    label: string;
}

interface Props {
    feedback: FeedbackEntry[];
    distributions: DistributionOption[];
}

export default function AdminFeedback({ feedback, distributions }: Props) {
    const { flash } = usePage<PageProps<{ flash?: { status?: string } }>>().props;
    const { data, setData, post, processing, errors, reset } = useForm({
        distribution_id: '',
        rating: 5,
        comments: '',
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/admin/feedback', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <div className="threadshare-theme threadshare-admin-theme min-h-screen font-sans">
            <Head title="Feedback - ThreadShare" />
            <AppNavbar active="feedback" />

            <main className="mx-auto w-full max-w-[1280px] space-y-5 p-5 sm:p-7 lg:p-9">
                <header className="border-b border-slate-200 pb-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0E4735]">ThreadShare · Admin</p>
                    <h1 className="mt-1 text-xl font-semibold text-[#1C2421]">Distribution feedback</h1>
                    <p className="mt-1 text-sm text-slate-500">Record and review recipient feedback about clothing distributions.</p>
                </header>

                {flash?.status && (
                    <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash.status}
                    </p>
                )}

                <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,.7fr)]">
                    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-base font-semibold text-[#1C2421]">Feedback received</h2>
                                <p className="mt-1 text-xs text-slate-500">{feedback.length} {feedback.length === 1 ? 'response' : 'responses'}</p>
                            </div>
                        </div>

                        {feedback.length ? (
                            <ul className="mt-4 divide-y divide-slate-100">
                                {feedback.map((entry) => (
                                    <li key={entry.id} className="py-4 first:pt-1">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-semibold text-slate-800">{entry.distribution}</p>
                                                <p className="mt-1 text-[10px] text-slate-400">
                                                    Distribution date: {entry.distributionDate || 'Not available'} · Recorded by {entry.recordedBy}
                                                </p>
                                            </div>
                                            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700" aria-label={`${entry.rating} out of 5 stars`}>
                                                {'★'.repeat(entry.rating)}{'☆'.repeat(5 - entry.rating)}
                                            </span>
                                        </div>
                                        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{entry.comments}</p>
                                        <p className="mt-2 text-[10px] text-slate-400">Recorded {entry.createdAt}</p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                                <p className="text-sm font-medium text-slate-700">No distribution feedback yet</p>
                                <p className="mt-1 text-xs text-slate-500">Record feedback from a recipient after a distribution using the form.</p>
                            </div>
                        )}
                    </section>

                    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                        <div>
                            <h2 className="text-base font-semibold text-[#1C2421]">Record feedback</h2>
                            <p className="mt-1 text-xs leading-relaxed text-slate-500">Capture feedback shared by the recipient or partner after receiving clothing.</p>
                        </div>

                        <label htmlFor="feedback-distribution" className="block text-xs font-medium text-slate-700">
                            Distribution
                            <select
                                id="feedback-distribution"
                                value={data.distribution_id}
                                onChange={(event) => setData('distribution_id', event.target.value)}
                                required
                                className="mt-1.5 block w-full rounded-lg border-slate-200 text-sm shadow-sm focus:border-[#0E4735] focus:ring-[#0E4735]"
                            >
                                <option value="">Select a distribution</option>
                                {distributions.map((distribution) => (
                                    <option key={distribution.id} value={distribution.id}>{distribution.label}</option>
                                ))}
                            </select>
                            <InputError message={errors.distribution_id} className="mt-1" />
                        </label>

                        <fieldset>
                            <legend className="text-xs font-medium text-slate-700">Recipient rating</legend>
                            <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Recipient rating">
                                {[1, 2, 3, 4, 5].map((rating) => (
                                    <button
                                        key={rating}
                                        type="button"
                                        role="radio"
                                        aria-checked={data.rating === rating}
                                        aria-label={`${rating} ${rating === 1 ? 'star' : 'stars'}`}
                                        onClick={() => setData('rating', rating)}
                                        className={`rounded-md px-1 text-2xl leading-none ${data.rating >= rating ? 'text-amber-400' : 'text-slate-300'}`}
                                    >
                                        ★
                                    </button>
                                ))}
                            </div>
                            <InputError message={errors.rating} className="mt-1" />
                        </fieldset>

                        <label htmlFor="feedback-comments" className="block text-xs font-medium text-slate-700">
                            Comments
                            <textarea
                                id="feedback-comments"
                                value={data.comments}
                                onChange={(event) => setData('comments', event.target.value)}
                                rows={5}
                                maxLength={2000}
                                required
                                placeholder="What did the recipient share about the clothing or handoff?"
                                className="mt-1.5 block w-full rounded-lg border-slate-200 text-sm shadow-sm focus:border-[#0E4735] focus:ring-[#0E4735]"
                            />
                            <InputError message={errors.comments} className="mt-1" />
                        </label>

                        <button
                            type="submit"
                            disabled={processing || distributions.length === 0}
                            className="w-full rounded-lg bg-[#0E4735] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {processing ? 'Saving…' : 'Save feedback'}
                        </button>
                        {!distributions.length && <p className="text-xs text-slate-500">Feedback can be recorded after a distribution has been added.</p>}
                    </form>
                </div>
            </main>
        </div>
    );
}
