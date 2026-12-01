import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import LogoutConfirmationButton from '@/Components/LogoutConfirmationButton';
import { Head, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

type Props = {
    email: string;
    status?: string | null;
};

export default function VerifyDonorEmail({ email, status }: Props) {
    const verificationForm = useForm({ code: '' });
    const resendForm = useForm({});

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        verificationForm.post(route('donor.verification.verify'));
    };

    const resend: FormEventHandler = (event) => {
        event.preventDefault();
        resendForm.post(route('donor.verification.resend'));
    };

    return (
        <GuestLayout>
            <Head title="Verify donor email" />

            <h1 className="text-xl font-semibold text-[#1C2421]">Verify your email</h1>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Enter the 6-digit code sent to <strong>{email}</strong> to access your donor portal.
            </p>

            {status === 'verification-code-sent' && (
                <p className="mt-4 text-sm font-medium text-green-700">
                    A verification code has been sent to your email.
                </p>
            )}
            {status === 'verification-code-wait' && (
                <p className="mt-4 text-sm text-gray-600">
                    Please wait 60 seconds between code requests.
                </p>
            )}

            <form onSubmit={submit} className="mt-6">
                <InputLabel htmlFor="code" value="Verification code" />
                <TextInput
                    id="code"
                    type="text"
                    name="code"
                    value={verificationForm.data.code}
                    className="mt-1 block w-full"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    onChange={(event) =>
                        verificationForm.setData('code', event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    required
                />
                <InputError message={verificationForm.errors.code} className="mt-2" />

                <div className="mt-4 flex items-center justify-between">
                    <PrimaryButton disabled={verificationForm.processing}>
                        Verify email
                    </PrimaryButton>
                    <LogoutConfirmationButton className="rounded-md text-sm text-gray-600 underline hover:text-[#1C2421]">
                        Log out
                    </LogoutConfirmationButton>
                </div>
            </form>

            <form onSubmit={resend} className="mt-4">
                <button
                    type="submit"
                    disabled={resendForm.processing}
                    className="text-sm font-medium text-[#0E4735] underline underline-offset-2 disabled:opacity-50"
                >
                    Resend code
                </button>
            </form>
        </GuestLayout>
    );
}
