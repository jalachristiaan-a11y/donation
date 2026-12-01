import AppNavbar from '@/Components/AppNavbar';
import { Head, useForm, usePage } from '@inertiajs/react';
import { FormEvent, ReactNode } from 'react';
import { PageProps } from '@/types';

interface HubSettingsData {
    hub_name: string;
    contact_email: string | null;
    contact_phone: string | null;
    address: string | null;
    operating_hours: string | null;
    accepted_clothing_types: string[];
    pickup_available: boolean;
    service_area: string | null;
    notify_email: boolean;
    notify_in_app: boolean;
}

interface Props extends Record<string, unknown> {
    settings: HubSettingsData;
    clothingTypes: string[];
    flash?: { status?: string };
}

function SettingsSection({ title, description, children }: {
    title: string;
    description: string;
    children: ReactNode;
}) {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-[#1C2421]">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{description}</p>
            <div className="mt-5">{children}</div>
        </section>
    );
}

export default function OrganizationSettings({ settings, clothingTypes }: Props) {
    const { flash } = usePage<PageProps<Props>>().props;
    const form = useForm({
        hub_name: settings.hub_name ?? '',
        contact_email: settings.contact_email ?? '',
        contact_phone: settings.contact_phone ?? '',
        address: settings.address ?? '',
        operating_hours: settings.operating_hours ?? '',
        accepted_clothing_types: settings.accepted_clothing_types ?? [],
        pickup_available: settings.pickup_available,
        service_area: settings.service_area ?? '',
        notify_email: settings.notify_email,
        notify_in_app: settings.notify_in_app,
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.put('/admin/organization-settings', { preserveScroll: true });
    };

    return (
        <div className="threadshare-theme threadshare-admin-theme min-h-screen pb-16">
            <Head title="Organization Settings - ThreadShare" />
            <AppNavbar active="organization-settings" />

            <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
                <header>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Administration</p>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1C2421] sm:text-3xl">Organization Settings</h1>
                    <p className="mt-2 text-sm text-slate-600">Manage your organization’s contact details, donation preferences, and service information.</p>
                </header>

                {flash?.status && (
                    <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                        {flash.status}
                    </p>
                )}

                <form onSubmit={submit} className="space-y-5">
                    <SettingsSection title="Organization profile" description="The name and contact details donors can use to reach your organization.">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                                Organization name *
                                <input
                                    value={form.data.hub_name}
                                    onChange={(event) => form.setData('hub_name', event.target.value)}
                                    required
                                    maxLength={150}
                                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal"
                                />
                                {form.errors.hub_name && <span className="mt-1 block text-xs font-normal text-red-700">{form.errors.hub_name}</span>}
                            </label>
                            <label className="text-sm font-semibold text-slate-700">
                                Contact email
                                <input
                                    type="email"
                                    value={form.data.contact_email}
                                    onChange={(event) => form.setData('contact_email', event.target.value)}
                                    maxLength={255}
                                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal"
                                />
                                {form.errors.contact_email && <span className="mt-1 block text-xs font-normal text-red-700">{form.errors.contact_email}</span>}
                            </label>
                            <label className="text-sm font-semibold text-slate-700">
                                Contact phone
                                <input
                                    type="tel"
                                    value={form.data.contact_phone}
                                    onChange={(event) => form.setData('contact_phone', event.target.value)}
                                    maxLength={30}
                                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal"
                                />
                                {form.errors.contact_phone && <span className="mt-1 block text-xs font-normal text-red-700">{form.errors.contact_phone}</span>}
                            </label>
                            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                                Organization address
                                <textarea
                                    value={form.data.address}
                                    onChange={(event) => form.setData('address', event.target.value)}
                                    rows={2}
                                    maxLength={2000}
                                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal"
                                />
                                {form.errors.address && <span className="mt-1 block text-xs font-normal text-red-700">{form.errors.address}</span>}
                            </label>
                        </div>
                    </SettingsSection>

                    <SettingsSection title="Operating hours" description="Tell donors when your organization is available for clothing drop-offs.">
                        <label className="block text-sm font-semibold text-slate-700">
                            Days and times
                            <textarea
                                value={form.data.operating_hours}
                                onChange={(event) => form.setData('operating_hours', event.target.value)}
                                rows={3}
                                maxLength={2000}
                                placeholder={'For example:\nMonday–Friday: 9:00 AM–5:00 PM\nSaturday: 10:00 AM–2:00 PM'}
                                className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal"
                            />
                            {form.errors.operating_hours && <span className="mt-1 block text-xs font-normal text-red-700">{form.errors.operating_hours}</span>}
                        </label>
                    </SettingsSection>

                    <SettingsSection title="Donation preferences" description="Choose the clothing types your organization accepts and whether pickup is available.">
                        <fieldset>
                            <legend className="text-sm font-semibold text-slate-700">Accepted clothing types</legend>
                            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {clothingTypes.map((type) => (
                                    <label key={type} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700">
                                        <input
                                            type="checkbox"
                                            checked={form.data.accepted_clothing_types.includes(type)}
                                            onChange={(event) => form.setData(
                                                'accepted_clothing_types',
                                                event.target.checked
                                                    ? [...form.data.accepted_clothing_types, type]
                                                    : form.data.accepted_clothing_types.filter((item) => item !== type),
                                            )}
                                            className="rounded border-slate-300"
                                        />
                                        {type}
                                    </label>
                                ))}
                            </div>
                            {form.errors.accepted_clothing_types && <p className="mt-1 text-xs text-red-700">{form.errors.accepted_clothing_types}</p>}
                            {Object.entries(form.errors)
                                .filter(([key]) => key.startsWith('accepted_clothing_types.'))
                                .map(([key, error]) => <p key={key} className="mt-1 text-xs text-red-700">{error}</p>)}
                        </fieldset>
                        <label className="mt-5 flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                checked={form.data.pickup_available}
                                onChange={(event) => form.setData('pickup_available', event.target.checked)}
                                className="mt-0.5 rounded border-slate-300"
                            />
                            <span>
                                <span className="block font-semibold">Pickup may be arranged</span>
                                <span className="mt-1 block text-xs text-slate-600">Donors may request pickup; staff will confirm availability with each donor.</span>
                            </span>
                        </label>
                        {form.errors.pickup_available && <p className="mt-1 text-xs text-red-700">{form.errors.pickup_available}</p>}
                    </SettingsSection>

                    <SettingsSection title="Service area" description="Describe the communities or locations served by your organization.">
                        <label className="block text-sm font-semibold text-slate-700">
                            Communities served
                            <textarea
                                value={form.data.service_area}
                                onChange={(event) => form.setData('service_area', event.target.value)}
                                rows={3}
                                maxLength={2000}
                                placeholder="For example, neighborhoods, towns, or nearby communities"
                                className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-normal"
                            />
                            {form.errors.service_area && <span className="mt-1 block text-xs font-normal text-red-700">{form.errors.service_area}</span>}
                        </label>
                    </SettingsSection>

                    <SettingsSection title="Notifications" description="Choose which notification channels to use for updates.">
                        <div className="space-y-3">
                            <label className="flex items-center gap-3 text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={form.data.notify_email}
                                    onChange={(event) => form.setData('notify_email', event.target.checked)}
                                    className="rounded border-slate-300"
                                />
                                Email notifications
                            </label>
                            <label className="flex items-center gap-3 text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={form.data.notify_in_app}
                                    onChange={(event) => form.setData('notify_in_app', event.target.checked)}
                                    className="rounded border-slate-300"
                                />
                                In-app notifications
                            </label>
                        </div>
                    </SettingsSection>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="rounded-xl bg-[#0E4735] px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {form.processing ? 'Saving…' : 'Save organization settings'}
                        </button>
                    </div>
                </form>
            </main>
        </div>
    );
}
