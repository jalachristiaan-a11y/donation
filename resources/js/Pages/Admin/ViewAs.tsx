import AppNavbar from '@/Components/AppNavbar';
import { Head, router } from '@inertiajs/react';

interface Account {
    id: number;
    name: string;
    email: string;
    role: 'staff' | 'donor';
}

interface Props {
    accounts: Account[];
    status?: string;
}

export default function AdminViewAs({ accounts, status }: Props) {
    return (
        <div className="threadshare-theme threadshare-admin-theme min-h-screen font-sans">
            <Head title="View as account - ThreadShare" />
            <AppNavbar active="view-as" />

            <main className="mx-auto w-full max-w-[1080px] space-y-5 p-5 sm:p-7 lg:p-9">
                <header className="border-b border-slate-200 pb-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0E4735]">ThreadShare · Admin</p>
                    <h1 className="mt-1 text-xl font-semibold text-[#1C2421]">View as an account</h1>
                    <p className="mt-1 max-w-2xl text-sm text-slate-500">
                        Preview an active staff or donor account without signing in as them. Preview mode is read-only.
                    </p>
                </header>

                {status && (
                    <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {status}
                    </p>
                )}

                <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-5 py-4">
                        <h2 className="text-base font-semibold text-[#1C2421]">Available accounts</h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Only active staff and donor accounts are available. Credentials are never shown.
                        </p>
                    </div>

                    {accounts.length ? (
                        <ul className="divide-y divide-slate-100">
                            {accounts.map((account) => (
                                <li key={account.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-800">{account.name}</p>
                                        <p className="truncate text-xs text-slate-500">{account.email}</p>
                                        <span className="mt-1 inline-block rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
                                            {account.role}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => router.post('/admin/view-as', { user_id: account.id })}
                                        className="rounded-lg bg-[#0E4735] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0B3628]"
                                    >
                                        Preview account
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="p-5 text-sm text-slate-500">There are no active staff or donor accounts to preview.</p>
                    )}
                </section>
            </main>
        </div>
    );
}
