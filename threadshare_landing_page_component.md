import React from 'react';
import { Head, Link } from '@inertiajs/react';

interface Props {
    auth?: {
        user?: any;
    };
}

export default function Welcome({ auth }: Props) {
    return (
        <>
            <Head title="ThreadShare - Clothing Donation Network" />

            <div className="min-h-screen bg-[#FAF8F5] text-[#2C3531] font-sans antialiased">
                {/* 1. NAVIGATION BAR */}
                <header className="sticky top-0 z-50 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-stone-200/60">
                    <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                        {/* Brand Logo */}
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#0E4735] flex items-center justify-center text-white font-serif text-xl font-bold">
                                T
                            </div>
                            <div className="leading-tight">
                                <span className="block font-serif text-lg font-bold text-[#0E4735] tracking-tight">
                                    ThreadShare
                                </span>
                                <span className="block text-[10px] uppercase tracking-widest text-emerald-800 font-semibold">
                                    Clothing Donation Network
                                </span>
                            </div>
                        </div>

                        {/* Center Navigation Links */}
                        <nav className="hidden md:flex items-center gap-8 text-xs uppercase tracking-wider font-semibold text-stone-600">
                            <Link href="/" className="text-[#0E4735] border-b-2 border-[#0E4735] pb-1">Home</Link>
                            <Link href="/donors" className="hover:text-[#0E4735] transition">Donate Clothes</Link>
                            <Link href="/shelters" className="hover:text-[#0E4735] transition">Our Shelters</Link>
                            <Link href="/inventory" className="hover:text-[#0E4735] transition">Garment Inventory</Link>
                            <Link href="/distributions" className="hover:text-[#0E4735] transition">Distribution Logs</Link>
                            <Link href="/contact" className="hover:text-[#0E4735] transition">Contact</Link>
                        </nav>

                        {/* Right Action Area */}
                        <div className="flex items-center gap-4">
                            <button className="p-2 text-stone-600 hover:text-stone-900">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </button>
                            
                            {auth?.user ? (
                                <Link
                                    href="/dashboard"
                                    className="bg-[#0E4735] text-white px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-emerald-900 transition shadow-sm"
                                >
                                    Dashboard
                                </Link>
                            ) : (
                                <Link
                                    href="/donors"
                                    className="bg-[#D97706] text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-amber-700 transition shadow-sm"
                                >
                                    Donate Clothes
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                {/* 2. HERO SECTION */}
                <section className="max-w-7xl mx-auto px-6 py-16 md:py-24 grid md:grid-cols-12 gap-12 items-center">
                    <div className="md:col-span-6 space-y-6">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/70 border border-emerald-200 text-[#0E4735] text-xs font-semibold uppercase tracking-wider">
                            <span className="w-2 h-2 rounded-full bg-[#0E4735]"></span>
                            Direct Shelter Redistribution
                        </div>
                        <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold leading-tight text-[#1C2421]">
                            Warmth begins where compassion meets action
                        </h1>
                        <p className="text-stone-600 text-base leading-relaxed max-w-lg">
                            ThreadShare coordinates clothing intake, quality inspection, and direct bundle fulfillment for homeless shelters, family centers, and seasonal coat drives. Every garment inspected, packed, and gifted with dignity.
                        </p>
                        <div className="flex flex-wrap items-center gap-4 pt-4">
                            <Link
                                href="/donors"
                                className="bg-[#D97706] text-white px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-amber-700 transition shadow-md"
                            >
                                Donate Clothes
                            </Link>
                            <Link
                                href="/request"
                                className="border border-stone-400 text-stone-700 px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-stone-100 transition"
                            >
                                Request Warmth Pack
                            </Link>
                        </div>
                    </div>

                    {/* Hero Graphic / Imagery */}
                    <div className="md:col-span-6 relative flex justify-center">
                        <div className="grid grid-cols-3 gap-4 w-full max-w-lg">
                            <div className="h-80 rounded-full overflow-hidden shadow-xl border-4 border-white transform -rotate-3">
                                <img src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=800" alt="Children smiling" className="w-full h-full object-cover" />
                            </div>
                            <div className="h-80 rounded-full overflow-hidden shadow-xl border-4 border-white transform translate-y-6">
                                <img src="https://images.unsplash.com/photo-1593113598332-cd288d649433?q=80&w=800" alt="Clothing donation" className="w-full h-full object-cover" />
                            </div>
                            <div className="h-80 rounded-full overflow-hidden shadow-xl border-4 border-white transform rotate-3">
                                <img src="https://images.unsplash.com/photo-1532629345422-7515f3d16bb0?q=80&w=800" alt="Volunteers" className="w-full h-full object-cover" />
                            </div>
                        </div>
                    </div>
                </section>

                {/* 3. REDISTRIBUTION PROGRAMS SECTION */}
                <section className="bg-stone-100/70 py-20 border-t border-b border-stone-200">
                    <div className="max-w-7xl mx-auto px-6 text-center">
                        <span className="text-emerald-800 text-xs font-bold uppercase tracking-widest block mb-2">
                            Donation Pillars
                        </span>
                        <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#1C2421] mb-3">
                            Our Redistribution Programs
                        </h2>
                        <p className="text-stone-500 italic text-sm mb-12 max-w-xl mx-auto">
                            From essential shelter wear to school uniforms and interview attire, we matching every donated garment with the right hands.
                        </p>

                        <div className="grid md:grid-cols-3 gap-8">
                            {/* Card 1 */}
                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200/80 flex flex-col text-left">
                                <div className="relative rounded-xl overflow-hidden mb-6 h-48">
                                    <span className="absolute top-3 left-3 bg-amber-500 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                                        Priority
                                    </span>
                                    <img src="https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=600" alt="Winter Drive" className="w-full h-full object-cover" />
                                </div>
                                <h3 className="font-serif text-xl font-bold text-[#1C2421] mb-2">
                                    Winter Warmth & Outerwear Drive
                                </h3>
                                <p className="text-stone-600 text-xs leading-relaxed mb-6 flex-grow">
                                    Coats, insulated jackets, thermals, and boots are sorted and delivered to emergency shelter locations and drop-in centers.
                                </p>
                                <button className="w-full bg-[#1C2421] text-white text-xs font-semibold uppercase tracking-wider py-3 rounded-lg hover:bg-stone-800 transition">
                                    View Outerwear
                                </button>
                            </div>

                            {/* Card 2 */}
                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200/80 flex flex-col text-left">
                                <div className="relative rounded-xl overflow-hidden mb-6 h-48">
                                    <span className="absolute top-3 left-3 bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                                        All Ages
                                    </span>
                                    <img src="https://images.unsplash.com/photo-1516627145497-ae6968895b74?q=80&w=600" alt="Family Wear" className="w-full h-full object-cover" />
                                </div>
                                <h3 className="font-serif text-xl font-bold text-[#1C2421] mb-2">
                                    Family & Children Wear
                                </h3>
                                <p className="text-stone-600 text-xs leading-relaxed mb-6 flex-grow">
                                    Sustaining everyday apparel for growing kids, infants, undergarments, and daily outfits for families in temporary housing.
                                </p>
                                <button className="w-full bg-[#1C2421] text-white text-xs font-semibold uppercase tracking-wider py-3 rounded-lg hover:bg-stone-800 transition">
                                    Support Families
                                </button>
                            </div>

                            {/* Card 3 */}
                            <div className="bg-white rounded-2xl p-6 shadow-sm border border-stone-200/80 flex flex-col text-left">
                                <div className="relative rounded-xl overflow-hidden mb-6 h-48">
                                    <span className="absolute top-3 left-3 bg-[#1C2421] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                                        Youth & Adults
                                    </span>
                                    <img src="https://images.unsplash.com/photo-1521791136064-7986c2920216?q=80&w=600" alt="Work Attire" className="w-full h-full object-cover" />
                                </div>
                                <h3 className="font-serif text-xl font-bold text-[#1C2421] mb-2">
                                    Work-Ready & Teen Attire
                                </h3>
                                <p className="text-stone-600 text-xs leading-relaxed mb-6 flex-grow">
                                    Professional garments, shoes for interviews, and everyday streetwear helping teenagers and job seekers transition into new life phases.
                                </p>
                                <button className="w-full bg-[#1C2421] text-white text-xs font-semibold uppercase tracking-wider py-3 rounded-lg hover:bg-stone-800 transition">
                                    Explore Program
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 4. ABOUT & CALL TO ACTION */}
                <section className="py-20 max-w-4xl mx-auto px-6 text-center">
                    <span className="text-emerald-800 text-xs font-bold uppercase tracking-widest block mb-2">
                        About ThreadShare
                    </span>
                    <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#1C2421] mb-6">
                        Welcome to ThreadShare Community Wardrobe Network
                    </h2>
                    <p className="text-stone-600 text-sm md:text-base leading-relaxed mb-8">
                        ThreadShare is a resource-sharing, connected community where no reusable garment goes to waste while a neighbor lacks basic comfort. We connect individual donors and corporate apparel partners directly to registered shelter networks and local families with complete transparency.
                    </p>
                    <div className="flex flex-wrap justify-center gap-4">
                        <Link
                            href="/donors"
                            className="bg-[#0E4735] text-white px-8 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-emerald-900 transition shadow-md"
                        >
                            Become a Donor
                        </Link>
                        <Link
                            href="/shelters"
                            className="bg-[#D97706] text-white px-8 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-amber-700 transition shadow-md"
                        >
                            Partner as a Shelter
                        </Link>
                    </div>
                </section>

                {/* 5. SEASONAL CAMPAIGN SECTION */}
                <section className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-12 gap-12 items-center">
                    <div className="md:col-span-5 relative flex justify-center">
                        <div className="relative w-72 h-72 rounded-full overflow-hidden border-4 border-white shadow-xl">
                            <img src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=800" alt="Campaign children" className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute -bottom-6 -left-4 w-40 h-40 rounded-full overflow-hidden border-4 border-white shadow-xl">
                            <img src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?q=80&w=600" alt="Group of friends" className="w-full h-full object-cover" />
                        </div>
                    </div>

                    <div className="md:col-span-7 space-y-6">
                        <span className="inline-block bg-amber-100 text-amber-900 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-amber-200">
                            Seasonal Milestone Drive
                        </span>
                        <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#1C2421]">
                            2025 Winter Coat Drive: 15,000 Garments for Local Shelters
                        </h2>
                        <p className="text-stone-600 text-sm leading-relaxed">
                            <strong>Help us collect and distribute 15,000 warm winter coats across 34 regional partner shelters.</strong>
                        </p>
                        <p className="text-stone-600 text-xs leading-relaxed">
                            Join community volunteers, schools, and local businesses in sorting, inspecting, and packaging winter packs. Every $15 or garment gift helps protect a neighbor in need with complete thermal armor.
                        </p>
                        <p className="text-stone-500 text-xs italic">
                            Warmth bundle includes documented coat or warm jacket, beanies, and heavy cotton gloves directed as grant to shelter inventory systems for rapid winter relief.
                        </p>
                        <div className="pt-2">
                            <Link href="/campaign" className="text-[#0E4735] font-bold text-xs uppercase tracking-wider hover:underline inline-flex items-center gap-1">
                                Log in or Learn About the Winter Campaign &rarr;
                            </Link>
                        </div>
                    </div>
                </section>

                {/* 6. HOW OUR SYSTEM WORKS (FLOW) */}
                <section className="bg-stone-100 py-20 border-t border-stone-200">
                    <div className="max-w-7xl mx-auto px-6">
                        <span className="text-emerald-800 text-xs font-bold uppercase tracking-widest block mb-2">
                            How Our Clothing System Works
                        </span>
                        <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#1C2421] mb-12">
                            Giving every garment a second life & purpose
                        </h2>

                        <div className="grid md:grid-cols-12 gap-8 items-center">
                            <div className="md:col-span-6 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm text-center">
                                        <span className="text-xs text-stone-400 font-bold block mb-1">1. Donor Intake</span>
                                        <span className="text-xs font-bold text-[#1C2421]">Donor Management</span>
                                    </div>
                                    <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm text-center">
                                        <span className="text-xs text-stone-400 font-bold block mb-1">2. Inspection</span>
                                        <span className="text-xs font-bold text-[#1C2421]">Category Sorting</span>
                                    </div>
                                    <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm text-center">
                                        <span className="text-xs text-stone-400 font-bold block mb-1">3. Garment Master</span>
                                        <span className="text-xs font-bold text-[#1C2421]">Clothing Item ID</span>
                                    </div>
                                    <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-sm text-center">
                                        <span className="text-xs text-stone-400 font-bold block mb-1">4. Distribution</span>
                                        <span className="text-xs font-bold text-[#1C2421]">Recipient Hand-off</span>
                                    </div>
                                </div>

                                <div className="pt-4">
                                    <h4 className="font-bold text-sm text-[#1C2421] mb-1">Inspected for Quality, Shared with Care</h4>
                                    <p className="text-stone-600 text-xs leading-relaxed">
                                        Every garment is inspected for quality, washed, categorized by size and gender, and logged into our system using MySQL and Laravel. We ensure every recipient receives clothing in prime, ready-to-wear condition.
                                    </p>
                                </div>
                            </div>

                            <div className="md:col-span-6">
                                <div className="rounded-2xl overflow-hidden shadow-lg border-4 border-white h-72">
                                    <img src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=800" alt="Happy recipient child" className="w-full h-full object-cover" />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 7. FOOTER */}
                <footer className="bg-[#1C2421] text-stone-300 py-12 border-t border-stone-800 text-xs">
                    <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-12 gap-8 items-center">
                        <div className="md:col-span-6 flex items-center gap-4">
                            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-serif font-bold flex items-center justify-center text-sm">
                                T
                            </div>
                            <div>
                                <span className="font-serif font-bold text-white text-base block">ThreadShare</span>
                                <span className="text-[10px] text-stone-400">105 North ThreadShare Foundation Drive • Information Management Project CC104</span>
                            </div>
                        </div>

                        <div className="md:col-span-6 flex flex-wrap justify-end gap-6 text-stone-400 font-medium">
                            <Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link>
                            <Link href="/terms" className="hover:text-white transition">Terms of Service</Link>
                            <Link href="/volunteer" className="hover:text-white transition">Volunteer Portal</Link>
                            <Link href="/donors" className="hover:text-white transition">Our Red Coordinator</Link>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}