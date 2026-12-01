import AppNavbar from '@/Components/AppNavbar';
import InputError from '@/Components/InputError';
import { PageProps } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { FormEvent } from 'react';

interface StaffMember {
    id: number;
    name: string;
    email: string;
    created_at: string;
    is_active: boolean;
}

interface Props {
    staffMembers: StaffMember[];
}

export default function AdminStaff({ staffMembers }: Props) {
    const { flash } = usePage<PageProps<{ flash?: { status?: string } }>>().props;
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        post('/admin/staff', {
            onSuccess: () => reset(),
        });
    };

    const toggleStatus = (member: StaffMember) => {
        const action = member.is_active ? 'deactivate' : 'activate';
        if (!window.confirm(`Are you sure you want to ${action} ${member.name}'s account?`)) {
            return;
        }

        router.patch(`/admin/staff/${member.id}/status`, {
            is_active: !member.is_active,
        }, { preserveScroll: true });
    };

    return (
        <div className="threadshare-theme threadshare-admin-theme min-h-screen font-sans">
            <Head title="Staff - ThreadShare" />
            <AppNavbar active="staff" />

            <main className="mx-auto w-full max-w-[1280px] space-y-5 p-5 sm:p-7 lg:p-9">
                <header className="border-b border-slate-200 pb-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0E4735]">ThreadShare · Admin</p>
                    <h1 className="mt-1 text-xl font-semibold text-[#1C2421]">Staff</h1>
                    <p className="mt-1 text-sm text-slate-500">Manage the accounts that access the Staff workspace.</p>
                </header>

                {flash?.status && (
                    <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {flash.status}
                    </p>
                )}

                <section className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,.7fr)]">
                    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-base font-semibold text-[#1C2421]">Staff accounts</h2>
                                <p className="mt-1 text-xs text-slate-500">{staffMembers.length} staff {staffMembers.length === 1 ? 'member' : 'members'}</p>
                            </div>
                        </div>

                        {staffMembers.length ? (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[640px] text-left text-sm">
                                    <thead className="border-b border-slate-100 text-xs text-slate-500">
                                        <tr>
                                            <th className="px-3 py-3 font-medium">Name</th>
                                            <th className="px-3 py-3 font-medium">Email</th>
                                            <th className="px-3 py-3 font-medium">Joined</th>
                                            <th className="px-3 py-3 font-medium">Status</th>
                                            <th className="px-3 py-3 font-medium">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {staffMembers.map((member) => (
                                            <tr key={member.id}>
                                                <td className="px-3 py-3 font-medium text-slate-800">{member.name}</td>
                                                <td className="px-3 py-3 text-slate-600">{member.email}</td>
                                                <td className="px-3 py-3 text-slate-500">{new Date(member.created_at).toLocaleDateString()}</td>
                                                <td className="px-3 py-3">
                                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${member.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                                        {member.is_active ? 'Active' : 'Deactivated'}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleStatus(member)}
                                                        className={`text-xs font-semibold underline underline-offset-2 ${member.is_active ? 'text-red-700 hover:text-red-900' : 'text-emerald-700 hover:text-emerald-900'}`}
                                                    >
                                                        {member.is_active ? 'Deactivate' : 'Activate'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">There are no Staff accounts yet.</p>
                        )}
                    </article>

                    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                        <div>
                            <h2 className="text-base font-semibold text-[#1C2421]">Add staff account</h2>
                            <p className="mt-1 text-xs text-slate-500">New accounts will have Staff access to the management workspace.</p>
                        </div>

                        <label className="block text-xs font-medium text-slate-700" htmlFor="staff-name">
                            Name
                            <input id="staff-name" value={data.name} onChange={(event) => setData('name', event.target.value)} required maxLength={255} autoComplete="name" className="mt-1.5 block w-full rounded-lg border-slate-200 text-sm shadow-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                            <InputError message={errors.name} className="mt-1" />
                        </label>

                        <label className="block text-xs font-medium text-slate-700" htmlFor="staff-email">
                            Email
                            <input id="staff-email" type="email" value={data.email} onChange={(event) => setData('email', event.target.value)} required maxLength={255} autoComplete="email" className="mt-1.5 block w-full rounded-lg border-slate-200 text-sm shadow-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                            <InputError message={errors.email} className="mt-1" />
                        </label>

                        <label className="block text-xs font-medium text-slate-700" htmlFor="staff-password">
                            Temporary password
                            <input id="staff-password" type="password" value={data.password} onChange={(event) => setData('password', event.target.value)} required autoComplete="new-password" className="mt-1.5 block w-full rounded-lg border-slate-200 text-sm shadow-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                            <InputError message={errors.password} className="mt-1" />
                        </label>

                        <label className="block text-xs font-medium text-slate-700" htmlFor="staff-password-confirmation">
                            Confirm password
                            <input id="staff-password-confirmation" type="password" value={data.password_confirmation} onChange={(event) => setData('password_confirmation', event.target.value)} required autoComplete="new-password" className="mt-1.5 block w-full rounded-lg border-slate-200 text-sm shadow-sm focus:border-[#0E4735] focus:ring-[#0E4735]" />
                        </label>

                        <button type="submit" disabled={processing} className="w-full rounded-lg bg-[#0E4735] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B3628] disabled:cursor-not-allowed disabled:opacity-60">
                            {processing ? 'Creating…' : 'Create staff account'}
                        </button>
                    </form>
                </section>
            </main>
        </div>
    );
}
