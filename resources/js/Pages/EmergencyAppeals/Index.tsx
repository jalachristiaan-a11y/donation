import AppNavbar from '@/Components/AppNavbar';
import InputError from '@/Components/InputError';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { FormEvent, useEffect, useRef, useState } from 'react';

interface EmergencyAppeal {
    id: number;
    title: string;
    public_location: string;
    summary: string;
    clothing_needs: string;
    target_items: number | null;
    image_url: string | null;
    photo_url: string | null;
    status: 'open' | 'closed';
    inquiries_count: number;
    donated_items: number;
    distributed_items: number;
}

interface Props {
    appeals: EmergencyAppeal[];
}

const emptyAppeal = {
    title: '',
    public_location: '',
    summary: '',
    clothing_needs: '',
    target_items: '',
    image_url: '',
    image: null as File | null,
    remove_image: false,
    status: 'open' as 'open' | 'closed',
};

export default function EmergencyAppealsIndex({ appeals }: Props) {
    const [editingAppeal, setEditingAppeal] = useState<EmergencyAppeal | null>(null);
    const [uploadPreview, setUploadPreview] = useState<string | null>(null);
    const imageInput = useRef<HTMLInputElement>(null);
    const { flash } = usePage().props as { flash?: { success?: string } };
    const form = useForm(emptyAppeal);

    useEffect(() => {
        if (!form.data.image) {
            setUploadPreview(null);
            return;
        }

        const previewUrl = URL.createObjectURL(form.data.image);
        setUploadPreview(previewUrl);

        return () => URL.revokeObjectURL(previewUrl);
    }, [form.data.image]);

    const storedOrRemotePhoto = form.data.image_url || (
        editingAppeal?.image_url ? null : editingAppeal?.photo_url ?? null
    );
    const photoPreviewUrl = form.data.remove_image
        ? null
        : uploadPreview ?? storedOrRemotePhoto;

    const startEditing = (appeal: EmergencyAppeal) => {
        setEditingAppeal(appeal);
        if (imageInput.current) imageInput.current.value = '';
        form.setData({
            title: appeal.title,
            public_location: appeal.public_location,
            summary: appeal.summary,
            clothing_needs: appeal.clothing_needs,
            target_items: appeal.target_items ? String(appeal.target_items) : '',
            image_url: appeal.image_url ?? '',
            image: null,
            remove_image: false,
            status: appeal.status,
        });
    };

    const cancelEditing = () => {
        setEditingAppeal(null);
        if (imageInput.current) imageInput.current.value = '';
        form.reset();
        form.clearErrors();
    };

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: cancelEditing };
        if (editingAppeal) {
            form.transform((data) => ({ ...data, _method: 'put' }));
            form.post(`/emergency-appeals/${editingAppeal.id}`, {
                ...options,
                forceFormData: true,
                onFinish: () => form.transform((data) => data),
            });
        } else {
            form.transform((data) => data);
            form.post('/emergency-appeals', options);
        }
    };

    const toggleStatus = (appeal: EmergencyAppeal) => {
        const status = appeal.status === 'open' ? 'closed' : 'open';
        if (!window.confirm(`${status === 'closed' ? 'Close' : 'Reopen'} the appeal “${appeal.title}”?`)) return;
        router.patch(`/emergency-appeals/${appeal.id}/status`, { status }, { preserveScroll: true });
    };

    return (
        <div className="threadshare-theme min-h-screen pb-16">
            <Head title="Emergency Appeals - ThreadShare" />
            <AppNavbar active="emergency-appeals" />
            <main className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6 lg:px-8">
                <header>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Staff workspace</p>
                    <h1 className="mt-2 text-3xl font-bold text-[#1C2421]">Emergency Appeals</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">
                        Publish verified clothing needs for the community. Use only a general area; never include a family’s name, exact address, or private details.
                    </p>
                </header>

                {flash?.success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{flash.success}</p>}

                <section className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,.8fr)]">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold text-[#1C2421]">Published and closed appeals</h2>
                            <span className="text-xs text-stone-500">{appeals.length} total</span>
                        </div>
                        {appeals.length ? appeals.map((appeal) => {
                            const percent = appeal.target_items
                                ? Math.min(100, Math.round(appeal.donated_items / appeal.target_items * 100))
                                : null;
                            return (
                                <article key={appeal.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${appeal.status === 'open' ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-600'}`}>
                                                {appeal.status === 'open' ? 'Accepting donations' : 'Closed'}
                                            </span>
                                            <h3 className="mt-3 text-lg font-bold text-[#1C2421]">{appeal.title}</h3>
                                            <p className="text-sm text-stone-500">{appeal.public_location}</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => startEditing(appeal)} className="rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">Edit</button>
                                            <button type="button" onClick={() => toggleStatus(appeal)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${appeal.status === 'open' ? 'border border-red-200 text-red-700 hover:bg-red-50' : 'bg-[#0E4735] text-white hover:bg-emerald-950'}`}>
                                                {appeal.status === 'open' ? 'Close appeal' : 'Reopen'}
                                            </button>
                                        </div>
                                    </div>
                                    <p className="mt-3 text-sm text-stone-700">{appeal.summary}</p>
                                    <p className="mt-2 whitespace-pre-line text-sm text-stone-600"><span className="font-semibold text-stone-700">Needed: </span>{appeal.clothing_needs}</p>
                                    <div className="mt-4 flex flex-wrap gap-4 text-xs text-stone-500">
                                        <span>{appeal.inquiries_count} donor {appeal.inquiries_count === 1 ? 'inquiry' : 'inquiries'}</span>
                                        <span>{appeal.donated_items} clothing items received{appeal.target_items ? ` of ${appeal.target_items}` : ''}</span>
                                        <span>{appeal.distributed_items} items delivered</span>
                                    </div>
                                    {percent !== null && <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-[#0E4735]" style={{ width: `${percent}%` }} /></div>}
                                </article>
                            );
                        }) : <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">No emergency appeals yet. Create one to publish a verified community need.</p>}
                    </div>

                    <form onSubmit={submit} className="h-fit space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                        <div>
                            <h2 className="text-lg font-semibold text-[#1C2421]">{editingAppeal ? 'Edit appeal' : 'Create an appeal'}</h2>
                            <p className="mt-1 text-xs text-stone-500">Only publish needs verified by your team.</p>
                        </div>
                        <label className="block text-sm font-medium text-stone-700">Public title *
                            <input value={form.data.title} onChange={(event) => form.setData('title', event.target.value)} required maxLength={150} placeholder="Clothing support after a house fire" className="mt-1.5 w-full rounded-xl border-stone-300 text-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                            <InputError message={form.errors.title} className="mt-1" />
                        </label>
                        <label className="block text-sm font-medium text-stone-700">General area only *
                            <input value={form.data.public_location} onChange={(event) => form.setData('public_location', event.target.value)} required maxLength={150} placeholder="Example: Northside, Springfield" className="mt-1.5 w-full rounded-xl border-stone-300 text-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                            <InputError message={form.errors.public_location} className="mt-1" />
                        </label>
                        <label className="block text-sm font-medium text-stone-700">Public description *
                            <textarea value={form.data.summary} onChange={(event) => form.setData('summary', event.target.value)} required maxLength={2000} rows={3} placeholder="Briefly explain the verified need without sharing private details." className="mt-1.5 w-full rounded-xl border-stone-300 text-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                            <InputError message={form.errors.summary} className="mt-1" />
                        </label>
                        <label className="block text-sm font-medium text-stone-700">Clothing needed *
                            <textarea value={form.data.clothing_needs} onChange={(event) => form.setData('clothing_needs', event.target.value)} required maxLength={2000} rows={3} placeholder="Adult coats, children's clothing, shoes" className="mt-1.5 w-full rounded-xl border-stone-300 text-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                            <InputError message={form.errors.clothing_needs} className="mt-1" />
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <label className="block text-sm font-medium text-stone-700">Item goal
                                <input type="number" min="1" value={form.data.target_items} onChange={(event) => form.setData('target_items', event.target.value)} placeholder="Optional" className="mt-1.5 w-full rounded-xl border-stone-300 text-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                                <InputError message={form.errors.target_items} className="mt-1" />
                            </label>
                            <label className="block text-sm font-medium text-stone-700">Status
                                <select value={form.data.status} onChange={(event) => form.setData('status', event.target.value as 'open' | 'closed')} className="mt-1.5 w-full rounded-xl border-stone-300 text-sm focus:border-[#0E4735] focus:ring-[#0E4735]">
                                    <option value="open">Open</option><option value="closed">Closed</option>
                                </select>
                            </label>
                        </div>
                        <div className="space-y-3">
                            <label className="block text-sm font-medium text-stone-700">Photo file (optional)
                                <input
                                    ref={imageInput}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(event) => {
                                        const image = event.target.files?.[0] ?? null;
                                        form.setData('image', image);
                                        if (image) form.setData('remove_image', false);
                                    }}
                                    className="mt-1.5 block w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[#0E4735] hover:file:bg-emerald-100 focus:border-[#0E4735] focus:ring-[#0E4735]"
                                />
                                <span className="mt-1 block text-xs font-normal text-stone-500">JPG, PNG, or WebP up to 5 MB. Only upload images approved for public sharing.</span>
                                <InputError message={form.errors.image} className="mt-1" />
                            </label>
                            <label className="block text-sm font-medium text-stone-700">Photo URL (optional)
                                <input
                                    type="url"
                                    value={form.data.image_url}
                                    onChange={(event) => {
                                        form.setData('image_url', event.target.value);
                                        if (event.target.value) form.setData('remove_image', false);
                                    }}
                                    placeholder="https://…"
                                    className="mt-1.5 w-full rounded-xl border-stone-300 text-sm focus:border-[#0E4735] focus:ring-[#0E4735]"
                                />
                                <InputError message={form.errors.image_url} className="mt-1" />
                            </label>
                            {photoPreviewUrl && (
                                <div className="flex items-center gap-3 rounded-xl bg-stone-50 p-2">
                                    <img src={photoPreviewUrl} alt="Appeal photo preview" className="h-14 w-14 rounded-lg object-cover" />
                                    <span className="min-w-0 truncate text-xs text-stone-600">
                                        {form.data.image ? form.data.image.name : editingAppeal ? 'Current photo' : 'Photo preview'}
                                    </span>
                                </div>
                            )}
                            {editingAppeal?.photo_url && (
                                <label className="flex items-center gap-2 text-sm text-stone-700">
                                    <input
                                        type="checkbox"
                                        checked={form.data.remove_image}
                                        disabled={!!form.data.image}
                                        onChange={(event) => {
                                            form.setData('remove_image', event.target.checked);
                                            if (event.target.checked) {
                                                form.setData('image_url', '');
                                                if (imageInput.current) imageInput.current.value = '';
                                                form.setData('image', null);
                                            }
                                        }}
                                        className="rounded border-stone-300 text-[#0E4735] focus:ring-[#0E4735]"
                                    />
                                    Remove current photo
                                </label>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <button type="submit" disabled={form.processing} className="flex-1 rounded-xl bg-[#0E4735] px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-950 disabled:opacity-50">{form.processing ? 'Saving…' : editingAppeal ? 'Save changes' : 'Publish appeal'}</button>
                            {editingAppeal && <button type="button" onClick={cancelEditing} className="rounded-xl border border-stone-200 px-4 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">Cancel</button>}
                        </div>
                    </form>
                </section>
            </main>
        </div>
    );
}
