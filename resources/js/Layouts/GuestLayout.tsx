import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';
import LogoMark from '@/Components/LogoMark';
import ViewAsBanner from '@/Components/ViewAsBanner';
import { usePage } from '@inertiajs/react';

export default function Guest({ children }: PropsWithChildren) {
    const viewAs = usePage().props.viewAs;

    return (
        <div className="threadshare-theme flex min-h-screen flex-col items-center px-4 pb-8 pt-10 sm:justify-center sm:pt-0">
            {viewAs?.active && <ViewAsBanner role={viewAs.role} />}
            <div className="mb-2">
                <Link href="/" className="inline-flex items-center gap-2.5">
                    <LogoMark className="h-10 w-10" />
                    <span className="font-sans text-3xl font-bold tracking-tight text-[#1C2421]">
                        ThreadShare
                    </span>
                </Link>
            </div>

            <div className="w-full overflow-hidden rounded-2xl border border-stone-200 bg-white px-6 py-6 shadow-sm sm:max-w-md">
                {children}
            </div>
        </div>
    );
}
