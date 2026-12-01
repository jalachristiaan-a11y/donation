import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import LogoMark from '@/Components/LogoMark';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <div className="threadshare-theme flex min-h-screen flex-col bg-[#FAF8F5] px-4 py-6 sm:px-8 sm:py-10">
            <Head title="Log in" />

            <main className="flex flex-1 items-center justify-center">
                <section className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-[0_24px_70px_rgba(27,39,57,0.12)] lg:min-h-[590px] lg:grid-cols-[0.85fr_1.15fr]">
                    <div className="relative hidden min-h-[590px] overflow-hidden bg-[#0E4735] lg:block">
                        <img
                            src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=1200"
                            alt="Community members sharing clothing donations"
                            className="absolute inset-0 h-full w-full object-cover object-center"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/10" />
                        <div className="absolute bottom-10 left-10 right-10 text-white">
                            <p className="max-w-sm font-serif text-2xl font-semibold italic leading-snug">
                                “Every garment shared connects donor kindness with community warmth.”
                            </p>
                            <p className="mt-3 text-xs font-medium text-white/80">
                                Clothing shared with care
                            </p>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-col px-6 py-7 sm:px-10 sm:py-9 lg:px-14 lg:py-10">
                        <header className="flex items-center justify-between gap-4">
                            <Link href="/" className="inline-flex items-center gap-2.5">
                                <LogoMark className="h-10 w-10" />
                                <span>
                                    <span className="block text-base font-bold tracking-tight text-[#1C2421]">
                                        ThreadShare
                                    </span>
                                    <span className="block text-[10px] font-medium uppercase tracking-wide text-stone-500">
                                        Clothing Network
                                    </span>
                                </span>
                            </Link>
                            <nav className="flex items-center gap-4 text-xs font-medium text-stone-600 sm:gap-6">
                                <Link href="/" className="transition-colors hover:text-[#0E4735]">
                                    Home
                                </Link>
                                <a href="/#donation-inquiry" className="transition-colors hover:text-[#0E4735]">
                                    Support
                                </a>
                            </nav>
                        </header>

                        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10 lg:py-12">
                            <h1 className="text-3xl font-bold tracking-tight text-[#1C2421] sm:text-4xl">
                                Sign in to your account
                            </h1>
                            <p className="mt-2 text-sm text-stone-600">
                                Sign in as a donor, staff member, or administrator.
                            </p>

                            {status && (
                                <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
                                    {status}
                                </div>
                            )}

                            <form onSubmit={submit} className="mt-8 space-y-5">
                                <div>
                                    <label htmlFor="email" className="mb-2 block text-sm font-medium text-[#1C2421]">
                                        Email
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        name="email"
                                        value={data.email}
                                        onChange={(event) => setData('email', event.target.value)}
                                        autoComplete="username"
                                        autoFocus
                                        required
                                        className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm transition focus:border-[#0E4735] focus:outline-none focus:ring-2 focus:ring-emerald-900/10"
                                        aria-invalid={Boolean(errors.email)}
                                    />
                                    <InputError message={errors.email} className="mt-2" />
                                </div>

                                <div>
                                    <label htmlFor="password" className="mb-2 block text-sm font-medium text-[#1C2421]">
                                        Password
                                    </label>
                                    <input
                                        id="password"
                                        type="password"
                                        name="password"
                                        value={data.password}
                                        onChange={(event) => setData('password', event.target.value)}
                                        autoComplete="current-password"
                                        required
                                        className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm transition focus:border-[#0E4735] focus:outline-none focus:ring-2 focus:ring-emerald-900/10"
                                        aria-invalid={Boolean(errors.password)}
                                    />
                                    <InputError message={errors.password} className="mt-2" />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                                    <label className="inline-flex items-center gap-2 text-sm text-stone-600">
                                        <Checkbox
                                            name="remember"
                                            checked={data.remember}
                                            onChange={(event) => setData('remember', event.target.checked)}
                                            className="h-4 w-4 rounded border-slate-300 text-[#0E4735] focus:ring-[#0E4735]"
                                        />
                                        Remember me
                                    </label>

                                    <div className="flex items-center gap-4">
                                        {canResetPassword && (
                                            <Link
                                                href={route('password.request')}
                                                className="text-sm text-stone-600 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-[#0E4735]"
                                            >
                                                Forgot your password?
                                            </Link>
                                        )}
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="rounded-full bg-[#0E4735] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:scale-[1.03] hover:bg-emerald-950 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none"
                                        >
                                            {processing ? 'Signing in…' : 'Log in'}
                                        </button>
                                    </div>
                                </div>
                            </form>
                            <p className="mt-5 text-sm text-stone-600">
                                Donor?{' '}
                                <Link href={route('register')} className="font-semibold text-[#0E4735] underline underline-offset-2 hover:text-emerald-950">
                                    Create an account with your recorded donor email
                                </Link>
                            </p>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="pt-6 text-center text-[11px] text-slate-500">
                © {new Date().getFullYear()} ThreadShare · Clothing Donation Network
            </footer>
        </div>
    );
}
