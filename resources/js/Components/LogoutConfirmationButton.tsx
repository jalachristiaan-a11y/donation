import Modal from '@/Components/Modal';
import { router } from '@inertiajs/react';
import { ReactNode, useState } from 'react';

interface LogoutConfirmationButtonProps {
    children: ReactNode;
    className?: string;
}

export default function LogoutConfirmationButton({
    children,
    className = '',
}: LogoutConfirmationButtonProps) {
    const [showConfirmation, setShowConfirmation] = useState(false);

    const confirmLogout = () => {
        setShowConfirmation(false);
        router.post(route('logout'));
    };

    return (
        <>
            <button
                type="button"
                onClick={(event) => {
                    event.stopPropagation();
                    setShowConfirmation(true);
                }}
                className={className}
            >
                {children}
            </button>

            <Modal
                show={showConfirmation}
                maxWidth="sm"
                onClose={() => setShowConfirmation(false)}
            >
                <div className="p-6">
                    <h2 className="text-lg font-semibold text-[#1C2421]">
                        Log out?
                    </h2>
                    <p className="mt-2 text-sm text-stone-600">
                        Are you sure you want to log out of ThreadShare?
                    </p>
                    <div className="mt-6 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => setShowConfirmation(false)}
                            className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                        >
                            Stay logged in
                        </button>
                        <button
                            type="button"
                            onClick={confirmLogout}
                            className="rounded-xl bg-[#0E4735] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-950"
                        >
                            Log out
                        </button>
                    </div>
                </div>
            </Modal>
        </>
    );
}
