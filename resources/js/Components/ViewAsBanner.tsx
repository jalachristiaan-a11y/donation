import { router } from '@inertiajs/react';

export default function ViewAsBanner({
    role,
}: {
    role?: string;
}) {
    return (
        <div className="sticky top-0 z-[70] flex flex-wrap items-center justify-center gap-3 border-b border-amber-300 bg-amber-100 px-4 py-2.5 text-center text-sm text-amber-950 shadow-sm">
            <p>
                Read-only preview{role ? ` · viewing as ${role}` : ''}. Changes are disabled.
            </p>
            <button
                type="button"
                onClick={() => router.post('/admin/view-as/stop')}
                className="rounded-full bg-amber-950 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-950"
            >
                Exit preview
            </button>
        </div>
    );
}
