import PrimaryButton from '@/Components/PrimaryButton';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import LogoutConfirmationButton from '@/Components/LogoutConfirmationButton';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('verification.send'));
    };

    return (
        <GuestLayout>
            <Head title="Email Verification" />

            <div className="mb-4 text-sm text-gray-600">
                Verify the email address for your administrator account using
                the link we sent you. You’ll need to verify it before accessing
                donation records. If the email hasn’t arrived, you can send a
                new verification link.
            </div>

            {status === 'verification-link-sent' && (
                <div className="mb-4 text-sm font-medium text-green-600">
                    A new verification link has been sent to your administrator
                    email address.
                </div>
            )}

            <Link
                href={route('profile.edit')}
                className="text-sm font-medium text-[#0E4735] underline underline-offset-2 hover:text-emerald-900"
            >
                Check or update your email address
            </Link>

            <form onSubmit={submit}>
                <div className="mt-4 flex items-center justify-between">
                    <PrimaryButton disabled={processing}>
                        Resend Verification Email
                    </PrimaryButton>

                    <LogoutConfirmationButton
                        className="rounded-md text-sm text-gray-600 underline hover:text-[#1C2421] focus:outline-none focus:ring-2 focus:ring-[#0E4735] focus:ring-offset-2"
                    >
                        Log Out
                    </LogoutConfirmationButton>
                </div>
            </form>
        </GuestLayout>
    );
}
