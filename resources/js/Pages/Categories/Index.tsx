import AppNavbar from '@/Components/AppNavbar';
import ClothingItemPhoto from '@/Components/ClothingItemPhoto';
import React, { FormEvent, useEffect, useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';

interface Category {
    category_id: number;
    category_name: string;
    description?: string;
    available_count?: number;
    low_stock_threshold: number;
    shared_this_week?: number;
    tag?: string;
    tag_type?: 'basic' | 'ready' | 'need' | string;
    subcategories?: string[];
    sizes_range?: string;
    bg_color?: string;
    icon_color?: string;
    button_color?: string;
}

interface Props {
    categories?: Category[];
    [key: string]: any;
}

function StockThresholdForm({ category }: { category: Category }) {
    const { data, setData, patch, processing, errors } = useForm<{ low_stock_threshold: string }>({
        low_stock_threshold: String(category.low_stock_threshold),
    });

    useEffect(() => {
        setData('low_stock_threshold', String(category.low_stock_threshold));
    }, [category.low_stock_threshold, setData]);

    const updateThreshold = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        patch(`/categories/${category.category_id}/stock-threshold`, { preserveScroll: true });
    };

    return (
        <form onSubmit={updateThreshold} className="flex flex-wrap items-end gap-2 border-t border-stone-100 px-4 py-3">
            <label className="flex-1 text-xs font-medium text-stone-700" htmlFor={`stock-threshold-${category.category_id}`}>
                Alert at or below
                <span className="mt-1 flex items-center gap-2">
                    <input
                        id={`stock-threshold-${category.category_id}`}
                        type="number"
                        min="0"
                        max="10000"
                        required
                        value={data.low_stock_threshold}
                        onChange={(event) => setData('low_stock_threshold', event.target.value)}
                        className="w-24 rounded-lg border border-stone-300 px-2.5 py-2 text-sm text-stone-800 focus:border-[#0E4735] focus:outline-none focus:ring-2 focus:ring-[#0E4735]/20"
                    />
                    <span>items</span>
                </span>
                {errors.low_stock_threshold && <span className="mt-1 block text-xs text-red-700">{errors.low_stock_threshold}</span>}
            </label>
            <button
                type="submit"
                disabled={processing || data.low_stock_threshold === String(category.low_stock_threshold)}
                className="rounded-lg border border-[#0E4735] px-3 py-2 text-xs font-semibold text-[#0E4735] transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735] disabled:cursor-not-allowed disabled:opacity-50"
            >
                {processing ? 'Saving…' : 'Save alert'}
            </button>
        </form>
    );
}

export default function CategoriesIndex({ categories = [] }: Props) {
    const [searchQuery, setSearchQuery] = useState('');
    const [showModal, setShowModal] = useState(false);

    const { data, setData, post, processing, reset, errors } = useForm({
        category_name: '',
        description: '',
    });

    const handleCreateCategory = (e: React.FormEvent) => {
        e.preventDefault();
        post('/categories', {
            onSuccess: () => {
                reset();
                setShowModal(false);
            },
        });
    };

    const safeCategories: Category[] = Array.isArray(categories) ? categories : [];

    const filteredCategories = safeCategories.filter((cat) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            cat.category_name.toLowerCase().includes(q) ||
            (cat.sizes_range && cat.sizes_range.toLowerCase().includes(q))
        );
    });

    return (
        <div className="threadshare-theme min-h-screen pb-28 md:pb-16 font-sans">
            <Head title="ThreadShare - Categories" />

            {/* HEADER */}
            <AppNavbar active="categories" />

            <main className="max-w-4xl mx-auto p-4 md:p-6 space-y-5">
                <div>
                    <h1 className="text-2xl font-semibold">Clothing categories</h1>
                    <p className="mt-1 text-sm text-stone-600">Find clothing by type and set each category’s low-stock alert limit. New categories default to 5 items.</p>
                </div>
                
                {/* SEARCH & ADD CONTAINER */}
                <div className="flex items-center space-x-3">
                    <div className="relative flex-1">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-slate-400">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        </span>
                        <input 
                            type="text" 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search categories..." 
                            className="w-full bg-white pl-11 pr-10 py-3.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E4735] shadow-xs"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                    <button 
                        onClick={() => setShowModal(true)}
                        className="shrink-0 flex items-center justify-center space-x-1.5 whitespace-nowrap rounded-full bg-[#0E4735] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-950"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                        <span>Add</span>
                    </button>
                </div>

                {/* CATEGORIES GRID / LIST */}
                <div className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
                    {filteredCategories.length > 0 ? (
                        filteredCategories.map((cat) => (
                                <div 
                                    key={cat.category_id} 
                                    className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-md"
                                >
                                    <div className="flex items-center gap-4 p-4">
                                        <ClothingItemPhoto
                                            category={cat.category_name}
                                            className="h-24 w-24 shrink-0 rounded-xl object-cover"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <h3 className="text-lg font-semibold text-[#1C2421]">{cat.category_name}</h3>
                                            <p className="mt-1 text-sm text-stone-600">
                                                {cat.available_count || 0} available
                                            </p>
                                            {cat.description && (
                                                <p className="mt-2 text-sm text-stone-500">{cat.description}</p>
                                            )}
                                        </div>
                                    </div>
                                    <StockThresholdForm category={cat} />
                                    <div className="flex items-center justify-between border-t border-stone-100 px-4 py-3 text-sm">
                                        <span className="text-stone-500">{cat.sizes_range || 'All sizes'}</span>
                                        <Link 
                                            href={`/inventory?category_id=${cat.category_id}`} 
                                            className="font-semibold text-[#0E4735] hover:underline"
                                        >
                                            <span>View items →</span>
                                        </Link>
                                    </div>
                                </div>
                            ))
                    ) : (
                        <div className="col-span-full bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">
                            <p className="text-sm font-semibold text-slate-500">
                                {searchQuery ? `No categories match "${searchQuery}"` : 'No categories found.'}
                            </p>
                            <button
                                onClick={() => setShowModal(true)}
                                className="mt-4 rounded-full bg-[#0E4735] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-950"
                            >
                                + Add First Category
                            </button>
                        </div>
                    )}
                </div>

            </main>

            {/* ADD CATEGORY MODAL */}
            {showModal && (
                <div 
                    className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
                    onClick={() => setShowModal(false)}
                >
                    <div 
                        className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md space-y-4 shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-lg font-bold text-[#1C2421]">Add New Category</h3>
                                <p className="text-xs text-slate-500">Add a category to organize clothing.</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1">✕</button>
                        </div>
                        
                        <form onSubmit={handleCreateCategory} className="space-y-3.5">
                            <div>
                                <label className="text-xs font-semibold text-slate-600">Category Name *</label>
                                <input 
                                    type="text" 
                                    value={data.category_name} 
                                    onChange={e => setData('category_name', e.target.value)}
                                    placeholder="e.g., Jackets & Coats or Pants & Bottoms" 
                                    required
                                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                />
                                {errors.category_name && <span className="text-red-500 text-xs">{errors.category_name}</span>}
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-600">Description / Subcategories</label>
                                <textarea 
                                    value={data.description} 
                                    onChange={e => setData('description', e.target.value)}
                                    placeholder="e.g., Jeans, Sweatpants, Trousers, Thermal Layers"
                                    rows={3}
                                    className="w-full mt-1 p-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-[#0E4735] focus:outline-none"
                                />
                            </div>

                            <div className="flex space-x-2 pt-3">
                                <button 
                                    type="button" 
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl font-semibold text-sm hover:bg-slate-200 transition"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={processing}
                                    className="flex-1 bg-[#0E4735] text-white py-3 rounded-xl font-semibold text-sm hover:bg-emerald-950 transition shadow-sm disabled:opacity-50"
                                >
                                    {processing ? 'Saving...' : 'Save Category'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

         
        </div>
    );
}
