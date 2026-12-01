import { router } from '@inertiajs/react';
import { PropsWithChildren, useEffect, useState } from 'react';

export default function PageLoadingSkeleton({ children }: PropsWithChildren) {
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let timeout: number | undefined;

        const stopLoading = () => {
            if (timeout !== undefined) {
                window.clearTimeout(timeout);
                timeout = undefined;
            }
            setLoading(false);
        };

        const removeStartListener = router.on('start', (event) => {
            if (event.detail.visit.method !== 'get' || event.detail.visit.prefetch) {
                return;
            }

            stopLoading();
            timeout = window.setTimeout(() => setLoading(true), 180);
        });
        const removeFinishListener = router.on('finish', stopLoading);
        const removeCancelListener = router.on('cancel', stopLoading);

        return () => {
            stopLoading();
            removeStartListener();
            removeFinishListener();
            removeCancelListener();
        };
    }, []);

    return (
        <>
            {children}
            {loading && (
                <div
                    className="fixed inset-0 z-[100] overflow-y-auto bg-[#FAF8F5] p-4 sm:p-8"
                    role="status"
                    aria-label="Loading page"
                    aria-busy="true"
                >
                    <span className="sr-only">Loading page...</span>
                    <div className="mx-auto max-w-7xl animate-pulse motion-reduce:animate-none">
                        <div className="flex h-16 items-center justify-between border-b border-stone-200">
                            <div className="h-8 w-40 rounded-md bg-stone-200" aria-hidden="true" />
                            <div className="hidden items-center gap-6 sm:flex" aria-hidden="true">
                                <div className="h-4 w-16 rounded bg-stone-200" />
                                <div className="h-4 w-20 rounded bg-stone-200" />
                                <div className="h-4 w-16 rounded bg-stone-200" />
                            </div>
                            <div className="h-9 w-9 rounded-full bg-stone-200" aria-hidden="true" />
                        </div>

                        <main className="py-8 sm:py-12" aria-hidden="true">
                            <div className="mb-8 space-y-3">
                                <div className="h-8 w-56 max-w-full rounded-md bg-stone-200" />
                                <div className="h-4 w-80 max-w-full rounded bg-stone-200" />
                            </div>
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {[0, 1, 2].map((item) => (
                                    <div
                                        key={item}
                                        className="overflow-hidden rounded-2xl border border-stone-200 bg-white"
                                    >
                                        <div className="aspect-[4/3] bg-stone-200" />
                                        <div className="space-y-3 p-5">
                                            <div className="h-5 w-3/4 rounded bg-stone-200" />
                                            <div className="h-4 w-1/2 rounded bg-stone-200" />
                                            <div className="h-4 w-full rounded bg-stone-200" />
                                            <div className="h-4 w-5/6 rounded bg-stone-200" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </main>
                    </div>
                </div>
            )}
        </>
    );
}
