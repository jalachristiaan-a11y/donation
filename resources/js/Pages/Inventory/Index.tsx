import AppNavbar from '@/Components/AppNavbar';
import ClothingItemPhoto from '@/Components/ClothingItemPhoto';
import { Listbox, ListboxButton, ListboxLabel, ListboxOption, ListboxOptions } from '@headlessui/react';
import React, { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';

interface DropdownOption {
    value: string;
    label: string;
}

function InventoryDropdown({
    value,
    options,
    onChange,
    ariaLabel,
    label,
    disabled = false,
    required = false,
    buttonClassName = '',
}: {
    value: string;
    options: DropdownOption[];
    onChange: (value: string) => void;
    ariaLabel: string;
    label?: string;
    disabled?: boolean;
    required?: boolean;
    buttonClassName?: string;
}) {
    const selectedOption = options.find((option) => option.value === value);

    return (
        <Listbox value={value} onChange={onChange} disabled={disabled}>
            <div className="relative w-full">
                {label && (
                    <ListboxLabel className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                        {label}
                    </ListboxLabel>
                )}
                <ListboxButton
                    aria-label={ariaLabel}
                    aria-required={required}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-left text-sm text-stone-800 shadow-sm transition focus:outline-none focus:ring-2 focus:ring-black/15 data-[open]:border-black disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-400 ${buttonClassName}`}
                >
                    <span className="truncate">{selectedOption?.label ?? options[0]?.label ?? ''}</span>
                    <svg className="h-4 w-4 shrink-0 text-stone-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M5.22 7.47a.75.75 0 011.06 0L10 11.19l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 8.53a.75.75 0 010-1.06z" clipRule="evenodd" />
                    </svg>
                </ListboxButton>
                <ListboxOptions
                    anchor="bottom"
                    portal
                    transition
                    className="z-[70] mt-1 max-h-60 w-[var(--button-width)] overflow-auto rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl outline-none transition duration-100 ease-out data-[closed]:scale-95 data-[closed]:opacity-0"
                >
                    {options.map((option) => (
                        <ListboxOption
                            key={option.value}
                            value={option.value}
                            className="group flex cursor-pointer select-none items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-stone-700 data-[focus]:bg-black data-[focus]:text-white data-[selected]:font-semibold"
                        >
                            {({ selected }) => (
                                <>
                                    <span className="truncate">{option.label}</span>
                                    {selected && (
                                        <svg className="h-4 w-4 shrink-0 text-black group-data-[focus]:text-white" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                            <path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.42l-7.25 7.25a1 1 0 01-1.42 0l-3.25-3.25a1 1 0 011.42-1.42l2.54 2.54 6.54-6.54a1 1 0 011.42 0z" clipRule="evenodd" />
                                        </svg>
                                    )}
                                </>
                            )}
                        </ListboxOption>
                    ))}
                </ListboxOptions>
            </div>
        </Listbox>
    );
}

// ── Types ──────────────────────────────────────────────────────────
interface Category {
    id: number;
    name: string;
    clothing_items_count: number;
}

interface Donor {
    donor_id: number | null;
    first_name: string;
    last_name: string;
    is_anonymous: boolean;
}

interface DonorOption {
    id: number;
    name: string;
}

interface ClothingItem {
    id: number;
    name: string;
    item_name: string | null;
    category_id: number | null;
    size: string | null;
    condition: string | null;
    target: string | null;
    donor_id: number | null;
    status: string;
    donation_tracking_status: string;
    can_distribute: boolean;
    notes: string | null;
    created_at: string;
    category: Category | null;
    donor: Donor | null;
    distribution: {
        recipient_name: string | null;
        distribution_date: string;
    } | null;
}

interface Filters {
    category_id?: string;
    status?: 'in_stock' | 'distributed' | string;
    size?: string;
    target?: string;
    condition?: string;
    search?: string;
    sort?: string;
}

interface Props {
    items?: ClothingItem[];
    categories?: Category[];
    donors?: DonorOption[];
    availableInquiries?: {
        id: number;
        donor_name: string;
        donor_id: number | null;
        is_anonymous: boolean;
        appeal_id: number | null;
        appeal_title: string | null;
        items_description: string;
    }[];
    selectedInquiryId?: number | null;
    totalItems?: number;
    summary?: {
        total: number;
        in_stock: number;
        distributed: number;
        donated_this_month: number;
    };
    filters?: Filters;
}

// ── Constants ──────────────────────────────────────────────────────
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];
const TARGETS = ['Men', 'Women', 'Children', 'Unisex'];
const DONATION_TRACKING_STATUS_LABELS: Record<string, string> = {
    received: 'Received',
    processing_cleaned: 'Processing & cleaning',
    packaged: 'Packed for distribution',
    in_inventory: 'In inventory',
    dispatched: 'Dispatched',
    delivered: 'Delivery confirmed',
};

function StatusBadge({ status }: { status: string }) {
    const isDistributed = status.toLowerCase() === 'distributed';

    return (
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
            isDistributed ? 'bg-slate-100 text-slate-700' : 'bg-emerald-100 text-emerald-800'
        }`}>
            {isDistributed ? 'Distributed' : 'Available'}
        </span>
    );
}

// ── Bottom Nav ─────────────────────────────────────────────────────
const bottomNavItems = [
    {
        label: 'Inventory',
        href: '/inventory',
        icon: (active: boolean) => (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
        ),
    },
    {
        label: 'Donors',
        href: '/donors',
        icon: (active: boolean) => (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
        ),
    },
    {
        label: 'Distribute',
        href: '/distribute',
        icon: (active: boolean) => (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2.5 : 1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
        ),
    },
    {
        label: 'Recipients',
        href: '/recipients',
        icon: (active: boolean) => (
            <svg className="h-5 w-5" fill={active ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2 : 1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
        ),
    },
    {
        label: 'Categories',
        href: '/categories',
        icon: (active: boolean) => (
            <svg className="h-5 w-5" fill={active ? "currentColor" : "none"} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={active ? 2 : 1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
        ),
    },
    {
        label: 'Dashboard',
        href: '/dashboard',
        icon: () => (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
            </svg>
        ),
    },
    {
        label: 'Home',
        href: '/',
        icon: () => (
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
        ),
    },
];

// ── Main Component ─────────────────────────────────────────────────
export default function InventoryIndex(props: Props) {
    const rawProps = props || {};
    const safeItems: ClothingItem[] = Array.isArray(rawProps.items) ? rawProps.items : [];
    const safeCategories: Category[] = Array.isArray(rawProps.categories) ? rawProps.categories : [];
    const safeDonors: DonorOption[] = Array.isArray(rawProps.donors) ? rawProps.donors : [];
    const safeAvailableInquiries = Array.isArray(rawProps.availableInquiries) ? rawProps.availableInquiries : [];
    const safeTotalItems: number = typeof rawProps.totalItems === 'number' ? rawProps.totalItems : safeItems.length;
    const safeFilters: Filters = (rawProps.filters && typeof rawProps.filters === 'object' && !Array.isArray(rawProps.filters))
        ? rawProps.filters
        : {};

    // Local state
    const [search, setSearch] = useState<string>(safeFilters.search || '');
    const [activeCategory, setActiveCategory] = useState<string>(safeFilters.category_id || '');
    const [statusFilter, setStatusFilter] = useState<string>(safeFilters.status || '');
    const [sizeFilter, setSizeFilter] = useState<string>(safeFilters.size || '');
    const [targetFilter, setTargetFilter] = useState<string>(safeFilters.target || '');
    const [conditionFilter, setConditionFilter] = useState<string>(safeFilters.condition || '');
    const [sortBy, setSortBy] = useState<string>(safeFilters.sort || 'newest');
    const [showIntakeModal, setShowIntakeModal] = useState<boolean>(Boolean(rawProps.selectedInquiryId));
    const [showFilters, setShowFilters] = useState<boolean>(false);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [editingItem, setEditingItem] = useState<ClothingItem | null>(null);
    const [openActionMenu, setOpenActionMenu] = useState<number | null>(null);
    const [createdTrackingCode, setCreatedTrackingCode] = useState<string | null>(null);
    const [trackingMessageCopied, setTrackingMessageCopied] = useState(false);
    const [trackingCopyError, setTrackingCopyError] = useState(false);

    // Form
    const { data, setData, post, put, processing, reset, errors, setError, clearErrors } = useForm({
        is_anonymous: false,
        donor_id: '',
        donation_inquiry_id: rawProps.selectedInquiryId ? String(rawProps.selectedInquiryId) : '',
        category_id: '' as string,
        item_name: '',
        inspection_confirmed: false,
        size: '',
        condition: '',
        target: '',
        quantity: '1',
    });
    const selectedInquiry = safeAvailableInquiries.find(
        (inquiry) => String(inquiry.id) === data.donation_inquiry_id,
    );

    const applyFilters = (overrides?: Partial<Filters>) => {
        const params: Record<string, string> = {};
        if (activeCategory) params.category_id = activeCategory;
        if (statusFilter) params.status = statusFilter;
        if (sizeFilter) params.size = sizeFilter;
        if (targetFilter) params.target = targetFilter;
        if (conditionFilter) params.condition = conditionFilter;
        if (search) params.search = search;
        if (sortBy) params.sort = sortBy;

        if (overrides && typeof overrides === 'object') {
            for (const [k, v] of Object.entries(overrides)) {
                if (v) params[k] = String(v);
                else delete params[k];
            }
        }

        router.get('/inventory', params, { preserveState: true, replace: true });
    };

    const handleCategoryClick = (catId: string) => {
        setActiveCategory(catId);
        applyFilters({ category_id: catId });
    };

    const handleStatusClick = (nextStatus: string) => {
        setStatusFilter(nextStatus);
        applyFilters({ status: nextStatus });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const clearSearch = () => {
        setSearch('');
        applyFilters({ search: '' });
    };

    const handleSort = () => {
        const next = sortBy === 'newest' ? 'oldest' : 'newest';
        setSortBy(next);
        applyFilters({ sort: next });
    };

    const submitNewItem = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.category_id) {
            setError('category_id', 'Choose a clothing category.');
            return;
        }
        if (!editingItem && !data.is_anonymous && !data.donor_id && !data.donation_inquiry_id) {
            setError('donor_id', 'Choose a donor or mark the donation as anonymous.');
            return;
        }

        const submit = editingItem ? put : post;
        submit(editingItem ? `/inventory/${editingItem.id}` : '/inventory', {
            onSuccess: (page) => {
                if (!editingItem) {
                    const flash = page.props.flash as { tracking_code?: string } | undefined;
                    setCreatedTrackingCode(flash?.tracking_code ?? null);
                }
                reset();
                setEditingItem(null);
                if (editingItem) setShowIntakeModal(false);
            },
        });
    };

    const openEditItem = (item: ClothingItem) => {
        setEditingItem(item);
        setData({
            is_anonymous: false,
            donor_id: '',
            category_id: item.category_id ? String(item.category_id) : '',
            item_name: item.item_name || '',
            inspection_confirmed: false,
            size: item.size || '',
            condition: item.condition || '',
            target: item.target || '',
            quantity: '1',
        });
        setOpenActionMenu(null);
        setShowIntakeModal(true);
    };

    const closeItemModal = () => {
        setShowIntakeModal(false);
        setEditingItem(null);
        setCreatedTrackingCode(null);
        setTrackingMessageCopied(false);
        setTrackingCopyError(false);
        reset();
    };

    const copyTrackingMessage = async () => {
        if (!createdTrackingCode) return;
        const message = `Thank you for your donation! Track its journey at ${window.location.origin}/track using code ${createdTrackingCode}.`;
        try {
            await navigator.clipboard.writeText(message);
            setTrackingMessageCopied(true);
            setTrackingCopyError(false);
        } catch {
            setTrackingCopyError(true);
            setTrackingMessageCopied(false);
        }
    };

    const deleteItem = (item: ClothingItem) => {
        if (!window.confirm(`Delete "${item.name}" from inventory? This action cannot be undone.`)) return;
        router.delete(`/inventory/${item.id}`, {
            preserveScroll: true,
        });
        setOpenActionMenu(null);
    };

    const clearAllFilters = () => {
        setSearch('');
        setActiveCategory('');
        setStatusFilter('');
        setSizeFilter('');
        setTargetFilter('');
        setConditionFilter('');
        setSortBy('newest');
        router.get('/inventory', {}, { preserveState: true, replace: true });
    };

    // Goal progress
    const formatDate = (dateStr: string) => {
        try {
            if (!dateStr) return '';
            const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
            const d = dateOnly
                ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
                : new Date(dateStr);
            if (Number.isNaN(d.getTime())) return '';
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        } catch {
            return dateStr || '';
        }
    };

    return (
        <div className="threadshare-theme min-h-screen pb-28 font-sans">
            <Head title="Inventory - ThreadShare" />

            {/* ── HEADER (Responsive with centered container on laptop) ── */}
            <AppNavbar active="inventory" />

            {/* ── MAIN CONTENT (Responsive layout: 1 col on mobile, multi-col on laptop) ── */}
            <main className="mx-auto max-w-md space-y-4 p-4 sm:max-w-3xl sm:p-6 lg:max-w-6xl 2xl:max-w-[1440px]">
                <div className="px-1">
                    <h1 className="text-2xl font-semibold text-[#1C2421]">Clothing inventory</h1>
                </div>

                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    {[
                        { label: 'Total items', value: rawProps.summary?.total ?? safeTotalItems, tone: 'text-[#1C2421]' },
                        { label: 'Available', value: rawProps.summary?.in_stock ?? safeItems.filter((item) => ['in stock', 'available'].includes(item.status.toLowerCase())).length, tone: 'text-emerald-800' },
                        { label: 'Distributed', value: rawProps.summary?.distributed ?? safeItems.filter((item) => item.status.toLowerCase() === 'distributed').length, tone: 'text-sky-800' },
                        { label: 'Donated this month', value: rawProps.summary?.donated_this_month ?? 0, tone: 'text-amber-800' },
                    ].map((stat) => (
                        <div key={stat.label} className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
                            <p className="text-xs font-medium text-stone-600">{stat.label}</p>
                            <p className={`mt-1 text-2xl font-bold ${stat.tone}`}>{stat.value.toLocaleString()}</p>
                        </div>
                    ))}
                </div>

                {/* TOP STATS & QUICK ACTIONS (Side-by-side on laptop!) */}
                <div className="hidden">
                    {/* Stock Summary Bar */}
                    <div className="rounded-2xl bg-stone-200/50 p-4 flex items-center justify-between shadow-sm">
                        <div>
                            <span className="block text-[11px] font-bold uppercase tracking-wider text-stone-500">
                                Current Inventory
                            </span>
                            <span className="text-xl font-black text-[#1C2421]">
                                {safeTotalItems.toLocaleString()} Garments
                            </span>
                        </div>
                        <span className="rounded-full bg-emerald-100 text-[#0E4735] px-3 py-1 text-xs font-bold">
                            Available
                        </span>
                    </div>

                    {/* Donor Quick Action Banner */}
                    <Link
                        href="/donors"
                        className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:border-[#0E4735] hover:shadow-md flex items-center justify-between"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-[#0E4735]">
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-xs font-bold text-[#1C2421]">Donor Network</p>
                                <p className="text-[11px] text-stone-500">Manage registered community donors</p>
                            </div>
                        </div>
                        <span className="text-xs font-bold text-[#0E4735]">Manage →</span>
                    </Link>

                    {/* Distribution Quick Action Banner */}
                    <Link
                        href="/distribute"
                        className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:border-[#0E4735] hover:shadow-md flex items-center justify-between md:col-span-2 lg:col-span-1"
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-800">
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                                </svg>
                            </div>
                            <div>
                                <p className="text-xs font-bold text-[#1C2421]">Handout Routes</p>
                                <p className="text-[11px] text-stone-500">Track and dispatch garment drops</p>
                            </div>
                        </div>
                        <span className="text-xs font-bold text-blue-800">Distribute →</span>
                    </Link>
                </div>

                {/* ── Action Buttons & Search (Responsive Row on Laptop) ── */}
                <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                    <button
                        onClick={() => {
                            setEditingItem(null);
                            setCreatedTrackingCode(null);
                            reset();
                            setShowIntakeModal(true);
                        }}
                        className="order-3 flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0E4735] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-950 sm:ml-auto"
                    >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                        </svg>
                        <span>Add clothing</span>
                    </button>

                    <button 
                        className="hidden"
                        aria-hidden="true"
                        title="Scan items in batches"
                    >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5z" />
                        </svg>
                        <span>Batch Scan</span>
                    </button>

                    {/* Search Bar */}
                    <form onSubmit={handleSearch} className="relative order-1 w-full sm:max-w-md">
                        <div className="relative">
                            <svg className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                            </svg>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search clothing..."
                                className="w-full rounded-2xl border border-stone-200 bg-white py-3.5 pl-11 pr-10 text-sm text-stone-700 placeholder:text-stone-400 focus:border-[#0E4735] focus:outline-none focus:ring-2 focus:ring-emerald-100 shadow-sm"
                            />
                            {search && (
                                <button type="button" onClick={clearSearch} className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-stone-400 hover:text-stone-600">
                                    ✕
                                </button>
                            )}
                        </div>
                    </form>
                    <div className="order-2 inline-flex self-end rounded-xl border border-stone-200 bg-white p-1 sm:self-auto">
                        <button
                            type="button"
                            aria-label="Grid view"
                            aria-pressed={viewMode === 'grid'}
                            onClick={() => setViewMode('grid')}
                            className={`rounded-lg p-2 ${viewMode === 'grid' ? 'bg-[#E9EDE8] text-[#0E4735]' : 'text-stone-500'}`}
                        >
                            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M3 3h6v6H3V3zm8 0h6v6h-6V3zM3 11h6v6H3v-6zm8 0h6v6h-6v-6z" /></svg>
                        </button>
                        <button
                            type="button"
                            aria-label="List view"
                            aria-pressed={viewMode === 'list'}
                            onClick={() => setViewMode('list')}
                            className={`rounded-lg p-2 ${viewMode === 'list' ? 'bg-[#E9EDE8] text-[#0E4735]' : 'text-stone-500'}`}
                        >
                            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M3 4h2v2H3V4zm4 0h10v2H7V4zM3 9h2v2H3V9zm4 0h10v2H7V9zm-4 5h2v2H3v-2zm4 0h10v2H7v-2z" /></svg>
                        </button>
                    </div>
                </div>

                {/* ── Status and category filters ── */}
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                    <div className="inline-flex w-fit shrink-0 rounded-xl border border-stone-200 bg-white p-1">
                        {[
                            { label: 'All', value: '' },
                            { label: 'Available', value: 'in_stock' },
                            { label: 'Distributed', value: 'distributed' },
                        ].map((status) => (
                            <button
                                key={status.value || 'all'}
                                type="button"
                                onClick={() => handleStatusClick(status.value)}
                                aria-pressed={statusFilter === status.value}
                                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                    statusFilter === status.value
                                        ? 'bg-[#1C2421] text-white'
                                        : 'text-stone-600 hover:bg-stone-50'
                                }`}
                            >
                                {status.label}
                            </button>
                        ))}
                    </div>
                    <div className="no-scrollbar flex gap-2 overflow-x-auto py-1">
                    <button
                        onClick={() => handleCategoryClick('')}
                        className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                            activeCategory === ''
                                ? 'bg-[#1C2421] text-white shadow-sm'
                                : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                        }`}
                    >
                        All <span className="font-bold">{safeTotalItems.toLocaleString()}</span>
                    </button>
                    {safeCategories.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => handleCategoryClick(String(cat.id))}
                            className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                                activeCategory === String(cat.id)
                                    ? 'bg-[#1C2421] text-white shadow-sm'
                                    : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                            }`}
                        >
                            {cat.name} <span className="font-bold">{cat.clothing_items_count || 0}</span>
                        </button>
                    ))}
                    </div>
                </div>

                {/* ── Filters Row ── */}
                <div className="flex items-center gap-2.5 overflow-x-auto py-1 text-xs">
                    <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
                        </svg>
                        Filter:
                    </span>

                    <div className="w-32 shrink-0">
                        <InventoryDropdown
                            ariaLabel="Filter by size"
                            value={sizeFilter}
                            onChange={(value) => { setSizeFilter(value); applyFilters({ size: value }); }}
                            options={[{ value: '', label: 'Size: All' }, ...SIZES.map((size) => ({ value: size, label: size }))]}
                            buttonClassName="rounded-full py-2 pl-3.5 pr-3 text-xs font-semibold"
                        />
                    </div>

                    <div className="w-36 shrink-0">
                        <InventoryDropdown
                            ariaLabel="Filter by target"
                            value={targetFilter}
                            onChange={(value) => { setTargetFilter(value); applyFilters({ target: value }); }}
                            options={[{ value: '', label: 'Target: All' }, ...TARGETS.map((target) => ({ value: target, label: target }))]}
                            buttonClassName="rounded-full py-2 pl-3.5 pr-3 text-xs font-semibold"
                        />
                    </div>

                    <div className="w-40 shrink-0">
                        <InventoryDropdown
                            ariaLabel="Filter by condition"
                            value={conditionFilter}
                            onChange={(value) => { setConditionFilter(value); applyFilters({ condition: value }); }}
                            options={[{ value: '', label: 'Condition: All' }, ...CONDITIONS.map((condition) => ({ value: condition, label: condition }))]}
                            buttonClassName="rounded-full py-2 pl-3.5 pr-3 text-xs font-semibold"
                        />
                    </div>

                    {(sizeFilter || targetFilter || conditionFilter) && (
                        <button
                            onClick={() => {
                                setSizeFilter(''); setTargetFilter(''); setConditionFilter('');
                                applyFilters({ size: '', target: '', condition: '' });
                            }}
                            className="shrink-0 rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                        >
                            ✕ Reset
                        </button>
                    )}
                </div>

                {/* ── Section Header ── */}
                <div className="flex items-center justify-between pt-1 px-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                        {safeItems.length} {safeItems.length === 1 ? 'item' : 'items'}
                    </p>
                    <button onClick={handleSort} className="flex items-center gap-1 text-xs font-semibold text-[#0E4735] hover:underline">
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7.5L7.5 3m0 0L12 7.5M7.5 3v13.5m13.5-4.5L16.5 16.5m0 0L12 12m4.5 4.5V3" />
                        </svg>
                        <span>{sortBy === 'newest' ? 'Newest' : 'Oldest'}</span>
                    </button>
                </div>

                {(activeCategory || statusFilter || sizeFilter || targetFilter || conditionFilter || search.trim()) && (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-stone-600">Active filters:</span>
                        {activeCategory && (
                            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">
                                {safeCategories.find((category) => String(category.id) === activeCategory)?.name || 'Category'}
                            </span>
                        )}
                        {statusFilter && (
                            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">
                                {statusFilter === 'in_stock' ? 'Available' : 'Distributed'}
                            </span>
                        )}
                        {sizeFilter && <span className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">Size {sizeFilter}</span>}
                        {targetFilter && <span className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">{targetFilter}</span>}
                        {conditionFilter && <span className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">{conditionFilter}</span>}
                        {search.trim() && <span className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">“{search.trim()}”</span>}
                        <button
                            type="button"
                            onClick={clearAllFilters}
                            className="text-xs font-semibold text-[#0E4735] underline underline-offset-2 hover:text-emerald-950"
                        >
                            Clear filters
                        </button>
                    </div>
                )}

                {/* ── Inventory items ── */}
                <div className={viewMode === 'grid'
                    ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'
                    : 'overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm'
                }>
                    {safeItems.length === 0 ? (
                        <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white py-16 text-center">
                            <svg className="mb-3 h-12 w-12 text-stone-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                            <p className="text-sm font-semibold text-stone-800">
                                {activeCategory || statusFilter || sizeFilter || targetFilter || conditionFilter || search.trim()
                                    ? 'No items match these filters'
                                    : 'Your inventory is empty'}
                            </p>
                            <p className="mt-1 text-xs text-stone-600">
                                {activeCategory || statusFilter || sizeFilter || targetFilter || conditionFilter || search.trim()
                                    ? 'Try clearing filters or changing your search.'
                                    : 'Add donated clothing to start tracking your stock.'}
                            </p>
                            {(activeCategory || statusFilter || sizeFilter || targetFilter || conditionFilter || search.trim()) ? (
                                <button
                                    type="button"
                                    onClick={clearAllFilters}
                                    className="mt-4 rounded-full border border-stone-300 px-5 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                                >
                                    Clear filters
                                </button>
                            ) : (
                            <button
                                onClick={() => {
                                    setEditingItem(null);
                                    setCreatedTrackingCode(null);
                                    reset();
                                    setShowIntakeModal(true);
                                }}
                                className="mt-4 rounded-full bg-[#0E4735] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-950"
                            >
                                Add clothing
                            </button>
                            )}
                        </div>
                    ) : viewMode === 'list' ? (
                        <table className="w-full min-w-[1280px] table-fixed text-left text-sm">
                            <colgroup>
                                <col className="w-[12%]" />
                                <col className="w-[18%]" />
                                <col className="w-[10%]" />
                                <col className="w-[10%]" />
                                <col className="w-[18%]" />
                                <col className="w-[14%]" />
                                <col className="w-[18%]" />
                            </colgroup>
                            <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-600">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Item</th>
                                    <th className="px-4 py-3 font-semibold">Details</th>
                                    <th className="px-4 py-3 font-semibold">Condition</th>
                                    <th className="px-4 py-3 font-semibold">Donated</th>
                                    <th className="px-4 py-3 font-semibold">Donor / Destination</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                    <th className="px-4 py-3 font-semibold">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                                {safeItems.map((item) => (
                                    <tr key={item.id} className="text-stone-700">
                                        <td className="break-words px-4 py-3.5 align-top font-semibold text-[#1C2421]">{item.name}</td>
                                        <td className="break-words px-4 py-3.5 align-top text-xs text-stone-700">
                                            {[item.category?.name, item.size ? `Size ${item.size}` : null, item.target].filter(Boolean).join(' · ') || 'No details'}
                                        </td>
                                        <td className="px-4 py-3.5 align-top text-xs text-stone-700">{item.condition || '—'}</td>
                                        <td className="px-4 py-3.5 align-top text-xs text-stone-700">{formatDate(item.created_at)}</td>
                                        <td className="break-words px-4 py-3.5 align-top text-xs text-stone-700">
                                            {item.donor?.is_anonymous ? (
                                                <span>Anonymous donor</span>
                                            ) : item.donor ? (
                                                <span>{item.donor.first_name} {item.donor.last_name}</span>
                                            ) : (
                                                <span>Donor not linked</span>
                                            )}
                                            {item.distribution && (
                                                <p className="mt-1 text-[11px] text-emerald-800">
                                                    Distributed to {item.distribution.recipient_name || 'community partner'} · {item.distribution.distribution_date}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 align-top">
                                            <StatusBadge status={item.status} />
                                            <p className="mt-1 text-[11px] text-stone-600">
                                                Journey: {DONATION_TRACKING_STATUS_LABELS[item.donation_tracking_status] ?? 'Received'}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3.5 align-top">
                                            <div className="flex min-w-[130px] items-center gap-2">
                                                {item.status.toLowerCase() !== 'distributed' && item.can_distribute ? (
                                                    <Link
                                                        href={`/distribute?item_id=${item.id}`}
                                                        aria-label={`Distribute ${item.name}`}
                                                        title="Distribute"
                                                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0E4735] text-white transition hover:bg-emerald-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                                    >
                                                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v4A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5v-4" />
                                                        </svg>
                                                    </Link>
                                                ) : item.status.toLowerCase() !== 'distributed' ? (
                                                    <Link
                                                        href="/donation-tracking"
                                                        aria-label={`Continue donation journey for ${item.name}. Handout unlocks at In inventory.`}
                                                        title="Continue donation journey; handout unlocks at In inventory"
                                                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#0E4735] text-[#0E4735] transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                                    >
                                                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12h14m0 0-5.5-5.5M18.5 12 13 17.5" />
                                                        </svg>
                                                    </Link>
                                                ) : null}
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        aria-label={`Edit ${item.name}`}
                                                        title="Edit"
                                                        onClick={() => openEditItem(item)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 transition hover:bg-stone-100 hover:text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                                    >
                                                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="m15.5 5.5 3 3M4 20l4.5-1 10.8-10.8a2.1 2.1 0 00-3-3L5.5 16 4 20z" />
                                                        </svg>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label={`Delete ${item.name}`}
                                                        title="Delete"
                                                        onClick={() => deleteItem(item)}
                                                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 transition hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                                                    >
                                                        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 7h15m-10-3h5m-8 3 .8 13h9.4l.8-13M10 11v5m4-5v5" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        safeItems.map((item) => (
                            <div
                                key={item.id}
                                className="flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                            >
                                <div className="relative aspect-[4/3] w-full flex-none overflow-hidden bg-stone-50">
                                    <ClothingItemPhoto
                                        name={item.item_name}
                                        category={item.category?.name}
                                        className="h-full w-full"
                                    />
                                    <div className="absolute left-3 top-3"><StatusBadge status={item.status} /></div>
                                </div>
                                <div className="flex flex-1 flex-col p-3.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="truncate text-sm font-bold leading-snug text-[#1C2421]">{item.name}</h3>
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                <span className="rounded-md bg-stone-100 px-2 py-1 text-[10px] font-medium text-stone-700">
                                                    {item.category?.name || 'Uncategorized'}
                                                </span>
                                                {item.size && <span className="rounded-md bg-stone-100 px-2 py-1 text-[10px] font-medium text-stone-700">Size {item.size}</span>}
                                                {item.target && <span className="rounded-md bg-stone-100 px-2 py-1 text-[10px] font-medium text-stone-700">{item.target}</span>}
                                            </div>
                                        </div>
                                        <div className="relative shrink-0">
                                            <button
                                                type="button"
                                                aria-label={`Actions for ${item.name}`}
                                                aria-expanded={openActionMenu === item.id}
                                                onClick={() => setOpenActionMenu(openActionMenu === item.id ? null : item.id)}
                                                className="rounded-lg p-1.5 text-stone-600 hover:bg-stone-100"
                                            >
                                                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><circle cx="4" cy="10" r="1.5" /><circle cx="10" cy="10" r="1.5" /><circle cx="16" cy="10" r="1.5" /></svg>
                                            </button>
                                            {openActionMenu === item.id && (
                                                <div className="absolute right-0 top-full z-20 mt-1 w-32 rounded-xl border border-stone-200 bg-white p-1 shadow-lg">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditItem(item)}
                                                        className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-stone-700 hover:bg-stone-50"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteItem(item)}
                                                        className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="mt-3 flex items-center justify-between gap-2">
                                        {item.condition ? (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700">
                                                <span className="h-2 w-2 rounded-full bg-amber-500" />
                                                {item.condition}
                                            </span>
                                        ) : <span className="text-xs text-stone-500">Condition not recorded</span>}
                                        <span className="text-[11px] text-stone-600">{formatDate(item.created_at)}</span>
                                    </div>
                                    {item.donor && (
                                        <div className="mt-2 text-[11px]">
                                            {item.donor.is_anonymous ? (
                                                <span className="text-stone-600">Anonymous donation</span>
                                            ) : (
                                                <Link href="/donors" className="font-medium text-[#0E4735] hover:underline">
                                                    From {item.donor.first_name} {item.donor.last_name}
                                                </Link>
                                            )}
                                        </div>
                                    )}
                                    {item.distribution && (
                                        <p className="mt-1 text-[11px] font-medium text-emerald-800">
                                            Distributed to {item.distribution.recipient_name || 'community partner'} · {item.distribution.distribution_date}
                                        </p>
                                    )}
                                    <p className="mt-2 text-[11px] text-stone-600">
                                        Donation journey: {DONATION_TRACKING_STATUS_LABELS[item.donation_tracking_status] ?? 'Received'}
                                    </p>
                                    <div className="mt-auto border-t border-stone-100 pt-3">
                                        {item.status.toLowerCase() !== 'distributed' && item.can_distribute ? (
                                            <Link
                                                href={`/distribute?item_id=${item.id}`}
                                                className="inline-flex w-full items-center justify-center rounded-lg bg-[#0E4735] px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-950"
                                            >
                                                Distribute
                                            </Link>
                                        ) : item.status.toLowerCase() !== 'distributed' ? (
                                            <div className="space-y-2 text-center">
                                                <p className="text-xs text-stone-600">Handout unlocks when this donation reaches In inventory.</p>
                                                <Link
                                                    href="/donation-tracking"
                                                    className="inline-flex w-full items-center justify-center rounded-lg border border-[#0E4735] px-3 py-2 text-xs font-semibold text-[#0E4735] transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                                >
                                                    Continue donation journey
                                                </Link>
                                            </div>
                                        ) : (
                                            <p className="text-center text-xs font-medium text-stone-600">No longer in stock</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

            </main>

            {/* ── Intake Modal ── */}
            {showIntakeModal && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in" onClick={closeItemModal}>
                    <div
                        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-4">
                            <div>
                                <h2 className="text-lg font-bold text-[#1C2421]">{createdTrackingCode ? 'Donation received' : editingItem ? 'Edit clothing item' : 'Add clothing'}</h2>
                                <p className="text-xs text-stone-500">{createdTrackingCode ? 'Give this private tracking code to the donor.' : editingItem ? 'Update the item details.' : 'Enter a few details to add it to stock.'}</p>
                            </div>
                            <button type="button" onClick={closeItemModal} className="text-stone-400 hover:text-stone-600 p-1">
                                ✕
                            </button>
                        </div>

                        {createdTrackingCode ? (
                            <div className="space-y-4">
                                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Private donor tracking code</p>
                                    <p className="mt-2 font-mono text-2xl font-bold tracking-widest text-[#1C2421]">{createdTrackingCode}</p>
                                    <p className="mt-2 text-xs leading-relaxed text-slate-600">Share this code with the donor. Anyone with the code can view this donation’s journey.</p>
                                </div>
                                <div className="rounded-xl bg-stone-50 p-3 text-sm leading-relaxed text-stone-700">
                                    Thank you for your donation! Track its journey at <span className="font-semibold">{window.location.origin}/track</span> using code <span className="font-mono font-bold">{createdTrackingCode}</span>.
                                </div>
                                <button
                                    type="button"
                                    onClick={copyTrackingMessage}
                                    className="w-full rounded-full bg-[#0E4735] px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-950"
                                >
                                    {trackingMessageCopied ? 'Message copied' : 'Copy donor message'}
                                </button>
                                {trackingCopyError && <p role="alert" className="text-xs text-red-700">Could not copy automatically. You can select and copy the message above.</p>}
                                <button type="button" onClick={closeItemModal} className="w-full rounded-full border border-stone-200 px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50">
                                    Done
                                </button>
                            </div>
                        ) : <form onSubmit={submitNewItem} className="space-y-3.5">
                            {!editingItem && (
                                <div>
                                    <InventoryDropdown
                                        ariaLabel="Link to an accepted donor inquiry"
                                        label="Link to accepted inquiry (optional)"
                                        value={data.donation_inquiry_id}
                                        onChange={(value) => {
                                            const inquiry = safeAvailableInquiries.find((item) => String(item.id) === value);
                                            setData({
                                                ...data,
                                                donation_inquiry_id: value,
                                                donor_id: inquiry?.donor_id ? String(inquiry.donor_id) : '',
                                                is_anonymous: inquiry?.is_anonymous ?? false,
                                            });
                                        }}
                                        options={[
                                            { value: '', label: 'No inquiry selected' },
                                            ...safeAvailableInquiries.map((inquiry) => ({
                                                value: String(inquiry.id),
                                                label: `${inquiry.donor_name}${inquiry.appeal_title ? ` · ${inquiry.appeal_title}` : ''}`,
                                            })),
                                        ]}
                                    />
                                    {selectedInquiry?.appeal_title && (
                                        <p className="mt-2 rounded-lg bg-stone-50 p-3 text-xs text-stone-700">
                                            These received clothes will be linked to the <span className="font-semibold">{selectedInquiry.appeal_title}</span> appeal and included in its public progress.
                                        </p>
                                    )}
                                    {selectedInquiry && !selectedInquiry.appeal_title && (
                                        <p className="mt-2 rounded-lg bg-stone-50 p-3 text-xs text-stone-700">
                                            This donation will be linked to {selectedInquiry.donor_name}’s accepted inquiry.
                                        </p>
                                    )}
                                </div>
                            )}
                            {!editingItem && !selectedInquiry && <label className="flex items-start gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm">
                                <input
                                    type="checkbox"
                                    checked={data.is_anonymous}
                                    onChange={(event) => {
                                        const isAnonymous = event.target.checked;
                                        setData({
                                            ...data,
                                            is_anonymous: isAnonymous,
                                            donor_id: isAnonymous ? '' : data.donor_id,
                                        });
                                    }}
                                    className="mt-0.5 rounded border-stone-300 text-[#0E4735] focus:ring-[#0E4735]"
                                />
                                <span>
                                    <span className="block font-semibold text-stone-700">Record as an anonymous donation</span>
                                    <span className="mt-0.5 block text-xs text-stone-500">
                                        No donor profile will be linked to these items.
                                    </span>
                                </span>
                            </label>}

                            {!editingItem && !selectedInquiry && <div>
                                <InventoryDropdown
                                    ariaLabel="Donor"
                                    label={`Donor${data.is_anonymous ? '' : ' *'}`}
                                    value={data.donor_id}
                                    onChange={(value) => {
                                        setData('donor_id', value);
                                        clearErrors('donor_id');
                                    }}
                                    required={!data.is_anonymous}
                                    disabled={data.is_anonymous}
                                    options={[
                                        { value: '', label: 'Choose a donor' },
                                        ...safeDonors.map((donor) => ({ value: String(donor.id), label: donor.name })),
                                    ]}
                                />
                                {errors.donor_id && <p className="mt-1 text-xs text-red-500">{errors.donor_id}</p>}
                                {!data.is_anonymous && safeDonors.length === 0 && (
                                    <Link href="/donors" className="mt-1 inline-block text-xs font-medium text-[#0E4735] hover:underline">
                                        Add a donor first
                                    </Link>
                                )}
                            </div>}

                            <div>
                                <label htmlFor="inventory-item-name" className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600">
                                    Item name *
                                </label>
                                <input
                                    id="inventory-item-name"
                                    type="text"
                                    maxLength={100}
                                    required
                                    value={data.item_name}
                                    onChange={(event) => setData('item_name', event.target.value)}
                                    placeholder="e.g. Red running shoes"
                                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm text-stone-700 focus:border-[#0E4735] focus:outline-none"
                                />
                                {errors.item_name && <p className="mt-1 text-xs text-red-500">{errors.item_name}</p>}
                            </div>

                            {!editingItem && (
                                <div>
                                    <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                                        <input
                                            type="checkbox"
                                            required
                                            checked={data.inspection_confirmed}
                                            onChange={(event) => setData('inspection_confirmed', event.target.checked)}
                                            className="mt-0.5 rounded border-amber-400 text-[#0E4735] focus:ring-[#0E4735]"
                                        />
                                        <span>
                                            <span className="block font-semibold">I inspected these items</span>
                                            <span className="mt-0.5 block text-xs">
                                                Confirm the clothing is clean, dry, and wearable before adding it to inventory.
                                            </span>
                                        </span>
                                    </label>
                                    {errors.inspection_confirmed && <p className="mt-1 text-xs text-red-700">{errors.inspection_confirmed}</p>}
                                </div>
                            )}

                            <div>
                                <InventoryDropdown
                                    ariaLabel="Clothing category"
                                    label="Clothing category *"
                                    value={data.category_id}
                                    onChange={(value) => {
                                        setData('category_id', value);
                                        clearErrors('category_id');
                                    }}
                                    required
                                    options={[
                                        { value: '', label: 'Choose a category' },
                                        ...safeCategories.map((category) => ({ value: String(category.id), label: category.name })),
                                    ]}
                                />
                                {errors.category_id && <p className="mt-1 text-xs text-red-500">{errors.category_id}</p>}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <InventoryDropdown
                                    ariaLabel="Size"
                                    label="Size"
                                    value={data.size}
                                    onChange={(value) => setData('size', value)}
                                    options={[{ value: '', label: 'Select...' }, ...SIZES.map((size) => ({ value: size, label: size }))]}
                                />
                                {!editingItem && <div>
                                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-500">
                                        Quantity
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="100"
                                        required
                                        value={data.quantity}
                                        onChange={(e) => setData('quantity', e.target.value)}
                                        className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm text-stone-700 focus:border-[#0E4735] focus:outline-none"
                                    />
                                    {errors.quantity && <p className="mt-1 text-xs text-red-500">{errors.quantity}</p>}
                                </div>}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <InventoryDropdown
                                    ariaLabel="Condition"
                                    label="Condition"
                                    value={data.condition}
                                    onChange={(value) => setData('condition', value)}
                                    options={[{ value: '', label: 'Select...' }, ...CONDITIONS.map((condition) => ({ value: condition, label: condition }))]}
                                />
                                <InventoryDropdown
                                    ariaLabel="Target"
                                    label="Target"
                                    value={data.target}
                                    onChange={(value) => setData('target', value)}
                                    options={[{ value: '', label: 'Select...' }, ...TARGETS.map((target) => ({ value: target, label: target }))]}
                                />
                            </div>

                            <div className="flex space-x-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeItemModal}
                                    className="flex-1 bg-stone-100 text-stone-700 py-3 rounded-xl font-semibold text-sm hover:bg-stone-200 transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing || (!editingItem && !data.is_anonymous && safeDonors.length === 0)}
                                    className="flex-1 rounded-xl bg-[#0E4735] py-3 text-sm font-bold uppercase tracking-wider text-white shadow transition hover:bg-emerald-950 disabled:opacity-50"
                                >
                                    {processing ? 'Saving...' : editingItem ? 'Save changes' : 'Receive donation'}
                                </button>
                            </div>
                        </form>}
                    </div>
                </div>
            )}

          
        </div>
    );
}
