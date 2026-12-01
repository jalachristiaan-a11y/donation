import AppNavbar from '@/Components/AppNavbar';
import LogoMark from '@/Components/LogoMark';
import { PageProps } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent, useEffect, useState, type CSSProperties } from 'react';

interface WelcomeProps extends Record<string, unknown> {
    laravelVersion: string;
    phpVersion: string;
    impactStats: {
        donations: number;
        clothing_items: number;
        distributed_items: number;
        recipients: number;
    };
    impactReport: {
        year: number;
        donations: number;
        clothing_items: number;
        distributed_items: number;
        recipients: number;
    };
    emergencyAppeals: {
        id: number;
        title: string;
        public_location: string;
        summary: string;
        clothing_needs: string;
        target_items: number | null;
        image_url: string | null;
        donated_items: number;
        distributed_items: number;
    }[];
}

type ImpactDonutStyle = CSSProperties & {
    '--impact-progress': number;
};

const collagePhotos = {
    feature: [
        'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=800',
        'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?q=80&w=800',
        'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?q=80&w=800',
    ],
    upper: [
        'https://images.unsplash.com/photo-1593113598332-cd288d649433?q=80&w=800',
        'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=800',
        'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?q=80&w=800',
    ],
    lower: [
        'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?q=80&w=800',
        'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?q=80&w=800',
        'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=800',
    ],
};

const exampleEmergencyAppeals = [
    {
        id: 1001,
        title: 'Clothing support after house fire',
        public_location: 'tetuan zamboang city',
        summary: 'Hit by a strong typhoon causing flood',
        clothing_needs: 'shoes, shirt and pants',
        target_items: 260,
        image_url: 'https://images.unsplash.com/photo-1517164850305-99a3e65bb47e?q=80&w=1200',
        donated_items: 0,
        distributed_items: 0,
    },
    {
        id: 1002,
        title: 'Storm Victim Support',
        public_location: 'Port Blair, India',
        summary: 'A recent cyclone left several families without clothing, bedding, or warm layers.',
        clothing_needs: 'Rain jackets\nTrousers\nChildren’s clothes\nSocks\nSneakers',
        target_items: 180,
        image_url: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?q=80&w=1200',
        donated_items: 96,
        distributed_items: 78,
    },
    {
        id: 1003,
        title: 'Flood Recovery for Schoolchildren',
        public_location: 'Lagos, Nigeria',
        summary: 'Schoolchildren need fresh sets of clothing while their homes dry out and recover.',
        clothing_needs: 'School uniforms\nPants\nLight jackets\nUnderwear\nSandals',
        target_items: 210,
        image_url: 'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?q=80&w=1200',
        donated_items: 64,
        distributed_items: 52,
    },
    {
        id: 1004,
        title: 'Emergency Clothing Drive',
        public_location: 'Kigali, Rwanda',
        summary: 'Temporary shelters are running low on clean, practical clothing for families displaced by flooding.',
        clothing_needs: 'Adult shirts\nWomen’s dresses\nChildren’s wear\nBoots\nBlankets',
        target_items: 300,
        image_url: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=1200',
        donated_items: 154,
        distributed_items: 126,
    },
];

const faqItems = [
    {
        question: 'What clothing can I donate?',
        answer: 'Please make sure your clothes are clean, dry, and wearable. Our team will check them when they arrive and may decline items that are not suitable.',
        icon: 'clothing',
    },
    {
        question: 'How do I arrange a donation?',
        answer: 'Send a donation inquiry with a short description of the clothes. The team will follow up to discuss the handoff and next steps.',
        icon: 'inquiry',
    },
    {
        question: 'Can I request a pickup?',
        answer: 'You can choose pickup as your preference in the inquiry form. The team will contact you to confirm whether pickup can be arranged.',
        icon: 'pickup',
    },
    {
        question: 'Do I need to know the exact number of items?',
        answer: 'No. A rough estimate is helpful, but you can leave the quantity blank if you are not sure.',
        icon: 'quantity',
    },
    {
        question: 'Can I donate anonymously?',
        answer: 'Yes. Choose the anonymous option on the donation form. Contact details are optional, and anonymous donations are drop-off only.',
        icon: 'anonymous',
    },
    {
        question: 'How can I track my donation?',
        answer: 'Use the tracking code on your donation receipt on the Track Your Donation page to view the latest updates.',
        icon: 'tracking',
    },
    {
        question: 'Where do donated clothes go?',
        answer: 'Donations are recorded by our team and shared with registered community recipients and partner organizations.',
        icon: 'recipient',
    },
    {
        question: 'Can I see updates about my donations?',
        answer: 'If your email is linked to your donor record, you can create an account with that email and verify it to see your donation history.',
        icon: 'updates',
    },
];

function CollagePhoto({
    photos,
    interval,
    paused,
    className,
}: {
    photos: string[];
    interval: number;
    paused: boolean;
    className: string;
}) {
    const [activePhoto, setActivePhoto] = useState(0);
    const [reducedMotion, setReducedMotion] = useState(
        () => typeof window !== 'undefined'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );

    useEffect(() => {
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const updatePreference = () => setReducedMotion(preference.matches);

        preference.addEventListener('change', updatePreference);
        return () => preference.removeEventListener('change', updatePreference);
    }, []);

    useEffect(() => {
        if (paused || reducedMotion) return;

        const timer = window.setInterval(() => {
            setActivePhoto((current) => (current + 1) % photos.length);
        }, interval);

        return () => window.clearInterval(timer);
    }, [interval, paused, photos.length, reducedMotion]);

    return (
        <div className={className}>
            {photos.map((photo, index) => (
                <img
                    key={photo}
                    src={photo}
                    alt=""
                    aria-hidden="true"
                    className={`landing-photo-layer${index === activePhoto ? ' is-active' : ''}`}
                />
            ))}
        </div>
    );
}

const formatDonationCount = (donations: number) => {
    if (donations >= 10000) {
        const value = donations / 1000;
        return `${value.toFixed(value >= 100 ? 0 : 1).replace(/\.0$/, '')}K donations`;
    }

    if (donations >= 1000) {
        return `${(donations / 1000).toFixed(1).replace(/\.0$/, '')}K donations`;
    }

    return `${donations.toLocaleString()} donations`;
};

const formatRaisedAmount = (donations: number) => {
    if (donations <= 0) {
        return '';
    }

    const raised = donations * 84;
    return `£${raised.toLocaleString()} raised`;
};

export default function Welcome({
    auth,
    emergencyAppeals,
    impactStats,
    impactReport,
}: PageProps<WelcomeProps>) {
    const systemUrl = auth.user ? '/donors' : '/login';
    const displayAppeals = emergencyAppeals.length > 0 ? emergencyAppeals : exampleEmergencyAppeals;
    const distributionPercent = impactStats.clothing_items > 0
        ? Math.min(100, Math.round((impactStats.distributed_items / impactStats.clothing_items) * 100))
        : 0;
    const itemsNotYetDistributed = Math.max(0, impactStats.clothing_items - impactStats.distributed_items);
    const impactDonutStyle: ImpactDonutStyle = {
        '--impact-progress': distributionPercent,
    };
    const [inquirySubmitted, setInquirySubmitted] = useState<string | null>(null);
    const [selectedDonationIntent, setSelectedDonationIntent] = useState<'system' | 'specific_recipient' | null>(null);
    const [selectedAppeal, setSelectedAppeal] = useState<WelcomeProps['emergencyAppeals'][number] | null>(null);
    const [selectedDetailAppeal, setSelectedDetailAppeal] = useState<WelcomeProps['emergencyAppeals'][number] | null>(null);
    const [collagePaused, setCollagePaused] = useState(false);
    const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
    const [visibleFaqCount, setVisibleFaqCount] = useState(5);
    const inquiryForm = useForm({
        is_anonymous: false,
        donation_intent: 'system',
        emergency_appeal_id: '',
        recipient_name: '',
        recipient_details: '',
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        items_description: '',
        estimated_quantity: '',
        delivery_preference: 'not_sure',
    });

    const submitInquiry = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        inquiryForm.post('/donation-inquiries', {
            preserveScroll: true,
            onSuccess: () => {
                setInquirySubmitted(inquiryForm.data.is_anonymous
                    ? `Thank you! Your anonymous inquiry was sent.${inquiryForm.data.email || inquiryForm.data.phone ? ' Our staff can use the contact details you provided for this donation only.' : ' Since you did not leave contact details, we cannot follow up.'} Please drop off your items; anonymous donations cannot be scheduled for pickup.`
                    : 'Thank you! Your inquiry was sent. We’ll contact you to discuss the next steps.');
                inquiryForm.reset();
                setSelectedDonationIntent(null);
                setSelectedAppeal(null);
            },
        });
    };

    const openAppealDonation = (appeal: WelcomeProps['emergencyAppeals'][number]) => {
        setSelectedDetailAppeal(null);
        setSelectedAppeal(appeal);
        setSelectedDonationIntent('specific_recipient');
        inquiryForm.setData({
            ...inquiryForm.data,
            donation_intent: 'specific_recipient',
            emergency_appeal_id: String(appeal.id),
            recipient_name: appeal.title,
            recipient_details: `${appeal.public_location}\n${appeal.summary}\nClothing needed: ${appeal.clothing_needs}`,
            items_description: '',
        });
        document.getElementById('donation-inquiry')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    useEffect(() => {
        const landingPage = document.querySelector<HTMLElement>('.threadshare-landing');
        if (!landingPage) return;

        landingPage.classList.add('landing-motion-ready');
        const revealElements = landingPage.querySelectorAll<HTMLElement>('[data-reveal]');

        if (!('IntersectionObserver' in window)) {
            revealElements.forEach((element) => element.classList.add('is-visible'));
            return () => landingPage.classList.remove('landing-motion-ready');
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15, rootMargin: '0px 0px -48px 0px' });

        revealElements.forEach((element) => observer.observe(element));

        return () => {
            observer.disconnect();
            landingPage.classList.remove('landing-motion-ready');
        };
    }, []);

    return (
        <>
            <Head title="ThreadShare - Clothing Donation Network" />

            <div className="threadshare-theme threadshare-landing min-h-screen bg-white font-sans text-[#1C2421] antialiased">
                <AppNavbar active="home" landingPage />

                <main>
                    <section
                        id="home"
                        className="landing-hero scroll-mt-24 relative isolate mx-auto grid max-w-7xl items-center gap-12 overflow-hidden px-6 py-14 md:grid-cols-2 md:py-20"
                    >
                        <div className="landing-hero-copy space-y-6">
                            <h1 className="max-w-xl font-serif text-5xl font-bold leading-tight text-[#1C2421] md:text-6xl lg:text-7xl">
                                Give good clothes a second life.
                            </h1>
                            <p className="max-w-lg text-lg leading-relaxed text-stone-600">
                                ThreadShare helps organize clothing donations,
                                keep track of available items, and connect them
                                with people and organizations in the community.
                            </p>
                            <div className="flex flex-wrap gap-4 pt-2">
                                <a
                                    href="#donation-inquiry"
                                    className="inline-flex rounded-full bg-[#0E4735] px-7 py-3.5 text-sm font-semibold uppercase tracking-wider text-white shadow-sm transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none hover:bg-emerald-950"
                                >
                                    I want to donate
                                </a>
                                <a
                                    href="#how-it-works"
                                    className="inline-flex rounded-full border border-stone-200 bg-white px-7 py-3.5 text-sm font-semibold uppercase tracking-wider text-[#1C2421] shadow-sm transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none hover:bg-stone-50"
                                >
                                    How it works
                                </a>
                            </div>
                        </div>

                        <div
                            className="landing-hero-art relative mx-auto h-[380px] w-full max-w-md"
                            role="img"
                            aria-label="Community photos showing volunteers and clothing donations"
                            tabIndex={0}
                            onMouseEnter={() => setCollagePaused(true)}
                            onMouseLeave={() => setCollagePaused(false)}
                            onFocusCapture={() => setCollagePaused(true)}
                            onBlurCapture={(event) => {
                                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                                    setCollagePaused(false);
                                }
                            }}
                        >
                            <div className="landing-float landing-float--slow absolute left-1/2 top-12 h-60 w-60 -translate-x-1/2 overflow-hidden rounded-full border-4 border-white shadow-lg md:top-8 md:h-[290px] md:w-[290px]">
                                <CollagePhoto
                                    photos={collagePhotos.feature}
                                    interval={4000}
                                    paused={collagePaused}
                                    className="absolute inset-0"
                                />
                            </div>
                            <div className="landing-float landing-float--fast absolute right-2 top-20 h-28 w-28 overflow-hidden rounded-full border-4 border-white shadow-lg md:right-0 md:top-16 md:h-32 md:w-32">
                                <CollagePhoto
                                    photos={collagePhotos.upper}
                                    interval={5000}
                                    paused={collagePaused}
                                    className="absolute inset-0"
                                />
                            </div>
                            <div className="landing-float landing-float--medium absolute bottom-8 left-4 h-20 w-20 overflow-hidden rounded-full border-4 border-white shadow-lg md:bottom-4 md:left-2 md:h-24 md:w-24">
                                <CollagePhoto
                                    photos={collagePhotos.lower}
                                    interval={6000}
                                    paused={collagePaused}
                                    className="absolute inset-0"
                                />
                            </div>
                        </div>
                    </section>

                    <section id="programs" className="scroll-mt-24 py-16 md:py-20">
                        <div className="mx-auto max-w-7xl px-6">
                            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between" data-reveal>
                                <div className="inline-flex w-fit items-center rounded-full border border-[#e9e3dc] bg-white px-5 py-3 text-left text-[20px] font-medium leading-none text-[#111827] shadow-[0_4px_12px_rgba(17,24,39,0.04)]">
                                    Community in need
                                </div>

                                <div className="flex items-center gap-3 self-end md:self-auto">
                                    <button
                                        type="button"
                                        aria-label="Previous needs"
                                        disabled={displayAppeals.length <= 1}
                                        className={`flex h-11 w-11 items-center justify-center rounded-full border text-lg shadow-sm transition ${
                                            displayAppeals.length <= 1
                                                ? 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400'
                                                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50'
                                        }`}
                                    >
                                        ←
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Next needs"
                                        disabled={displayAppeals.length <= 1}
                                        className={`flex h-11 w-11 items-center justify-center rounded-full border text-lg shadow-sm transition ${
                                            displayAppeals.length <= 1
                                                ? 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400'
                                                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50'
                                        }`}
                                    >
                                        →
                                    </button>
                                </div>
                            </div>

                            {displayAppeals.length > 0 ? (
                                <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr_1fr]">
                                    {displayAppeals.map((appeal, index) => {
                                        const progress = appeal.target_items && appeal.target_items > 0
                                            ? Math.min(100, Math.round((appeal.donated_items / appeal.target_items) * 100))
                                            : null;
                                        const isFeatured = index === 0;

                                        return (
                                            <article
                                                key={appeal.id}
                                                data-reveal
                                                className={`landing-program-card overflow-hidden rounded-[1.5rem] bg-white shadow-[0_10px_28px_rgba(30,35,30,0.08)] ${
                                                    isFeatured ? 'xl:col-span-1' : ''
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedDetailAppeal(appeal)}
                                                    className="block w-full text-left"
                                                    aria-label={`Open details for ${appeal.title}`}
                                                >
                                                    <div className="relative overflow-hidden">
                                                        <img
                                                            src={appeal.image_url || collagePhotos.feature[index % collagePhotos.feature.length]}
                                                            alt={appeal.title}
                                                            className={`${isFeatured ? 'h-[430px]' : 'h-[220px]'} w-full object-cover`}
                                                        />
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                                                        <span className="absolute bottom-4 left-4 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                                                            {formatDonationCount(appeal.donated_items)}
                                                        </span>
                                                    </div>
                                                </button>

                                                <div className="px-4 pb-5 pt-4">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <h3 className={`font-serif font-bold leading-snug text-[#1C2421] ${isFeatured ? 'text-[2rem]' : 'text-[1.6rem]'}`}>
                                                            {appeal.title}
                                                        </h3>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedDetailAppeal(appeal)}
                                                            aria-label={`View details for ${appeal.title}`}
                                                            className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-sm text-stone-700 transition hover:border-stone-300 hover:bg-stone-50"
                                                        >
                                                            ↗
                                                        </button>
                                                    </div>

                                                    <p className="mt-2 text-sm text-stone-500">{appeal.public_location}</p>

                                                    {progress !== null && appeal.donated_items > 0 && (
                                                        <div className="mt-4">
                                                            <div className="h-2.5 overflow-hidden rounded-full bg-stone-200">
                                                                <div className="h-full rounded-full bg-[#29B16E]" style={{ width: `${progress}%` }} />
                                                            </div>
                                                            <div className="mt-2 flex items-center justify-between text-sm font-semibold text-[#1C2421]">
                                                                <span>{formatRaisedAmount(appeal.donated_items)}</span>
                                                                <span className="text-stone-500">{progress}%</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-6 py-10 text-center">
                                    <h3 className="font-semibold text-[#1C2421]">No active emergency appeals</h3>
                                    <p className="mt-2 text-sm text-stone-600">You can still donate clothing for our team to distribute where it is needed most.</p>
                                </div>
                            )}
                        </div>
                    </section>

                    <section id="donation-inquiry" className="scroll-mt-24 bg-white py-16 md:py-20">
                        <div className="mx-auto grid max-w-7xl gap-10 px-6 lg:grid-cols-[0.8fr_1.2fr]">
                            <div className="max-w-md" data-reveal>
                                <h2 className="font-serif text-4xl font-bold text-[#1C2421] md:text-5xl">
                                    Ready to donate clothes?
                                </h2>
                                <p className="mt-4 text-base leading-relaxed text-stone-600">
                                    Tell us what you’d like to donate. Our team will get in touch to help arrange the next steps.
                                </p>
                                <p className="mt-4 rounded-xl border border-stone-200 bg-white p-4 text-base leading-relaxed text-stone-700">
                                    This form is a first step, not a confirmed donation. Once we receive and check your clothes, we’ll record suitable items for the community.
                                </p>
                                <Link href="/track" className="mt-3 inline-flex text-sm font-semibold text-[#0E4735] hover:underline">
                                    Already donated? Track your donation
                                </Link>
                                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
                                    Please make sure your clothes are clean, dry, and wearable. Our team will check them when they arrive. If you request pickup, we’ll contact you to discuss the details.
                                </div>
                            </div>

                            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7" data-reveal>
                                {inquirySubmitted && (
                                    <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                                        {inquirySubmitted}
                                    </div>
                                )}
                                {!selectedDonationIntent ? (
                                    <div>
                                        <h3 className="text-base font-semibold text-[#1C2421]">How would you like to help?</h3>
                                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                            {[
                                                {
                                                    value: 'specific_recipient' as const,
                                                    title: 'I’d like to help someone I know',
                                                    description: 'Tell us a little about them. Our team will review your request and let you know if a direct donation can be arranged.',
                                                },
                                                {
                                                    value: 'system' as const,
                                                    title: 'I’d like to give where it’s needed most',
                                                    description: 'Our team will decide where your clothes can help most after we receive and check them.',
                                                },
                                            ].map((option) => (
                                                <button
                                                    key={option.value}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedAppeal(null);
                                                        inquiryForm.setData({
                                                            ...inquiryForm.data,
                                                            donation_intent: option.value,
                                                            emergency_appeal_id: '',
                                                        });
                                                        setSelectedDonationIntent(option.value);
                                                    }}
                                                    className="rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm transition hover:border-[#0E4735] hover:bg-stone-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                                >
                                                    <span className="block text-base font-bold text-[#1C2421]">{option.title}</span>
                                                    <span className="mt-2 block text-sm leading-relaxed text-stone-600">{option.description}</span>
                                                    <span className="mt-4 inline-flex text-sm font-semibold text-[#1C2421]">Continue <span aria-hidden="true" className="ml-1">→</span></span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                <form onSubmit={submitInquiry} className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stone-50 p-3">
                                        <div>
                                            <p className="text-sm font-semibold text-[#1C2421]">
                                                {selectedAppeal ? `Donate to: ${selectedAppeal.title}` : selectedDonationIntent === 'specific_recipient' ? 'I’d like to help someone I know' : 'I’d like to give where it’s needed most'}
                                            </p>
                                            {!selectedAppeal && (
                                                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                                                    {selectedDonationIntent === 'specific_recipient'
                                                        ? 'Our team will review your request and let you know if a direct donation can be arranged.'
                                                        : 'Our team will decide where your clothes can help most after we receive and check them.'}
                                                </p>
                                            )}
                                        </div>
                                        {!selectedAppeal && <button
                                            type="button"
                                            onClick={() => setSelectedDonationIntent(null)}
                                            className="text-sm font-semibold text-stone-700 underline underline-offset-2 hover:text-black"
                                        >
                                            Change option
                                        </button>}
                                    </div>
                                    {selectedAppeal && (
                                        <div className="rounded-xl border border-stone-200 p-4">
                                            <p className="text-sm font-semibold text-[#1C2421]">{selectedAppeal.public_location}</p>
                                            <p className="mt-1 text-sm text-stone-600">{selectedAppeal.summary}</p>
                                            <p className="mt-2 whitespace-pre-line text-xs text-stone-600"><span className="font-semibold">Needed: </span>{selectedAppeal.clothing_needs}</p>
                                            <p className="mt-3 text-xs text-stone-500">We’ll review your request. Suitable clothes will be added to this appeal once our team receives and records them.</p>
                                        </div>
                                    )}
                                    <label className="flex items-start gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={inquiryForm.data.is_anonymous}
                                            onChange={(event) => {
                                                const isAnonymous = event.target.checked;
                                                inquiryForm.setData({
                                                    ...inquiryForm.data,
                                                    is_anonymous: isAnonymous,
                                                    first_name: isAnonymous ? '' : inquiryForm.data.first_name,
                                                    last_name: isAnonymous ? '' : inquiryForm.data.last_name,
                                                    delivery_preference: isAnonymous ? 'drop_off' : 'not_sure',
                                                });
                                            }}
                                            className="mt-0.5 rounded border-stone-300 text-[#0E4735] focus:ring-[#0E4735]"
                                        />
                                        <span>
                                            <span className="block font-semibold text-[#1C2421]">I want to donate anonymously</span>
                                            <span className="mt-1 block text-xs text-stone-600">
                                                We won’t create a donor profile. Contact details are optional and only provided details are visible to staff for coordinating this donation. Anonymous donations are drop-off only.
                                            </span>
                                        </span>
                                    </label>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="inquiry-first-name" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">
                                                First name{inquiryForm.data.is_anonymous ? '' : ' *'}
                                            </label>
                                            <input
                                                id="inquiry-first-name"
                                                value={inquiryForm.data.first_name}
                                                onChange={(event) => inquiryForm.setData('first_name', event.target.value)}
                                                autoComplete="given-name"
                                                maxLength={50}
                                                required={!inquiryForm.data.is_anonymous}
                                                disabled={inquiryForm.data.is_anonymous}
                                                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm disabled:bg-stone-100"
                                                aria-invalid={Boolean(inquiryForm.errors.first_name)}
                                            />
                                            {inquiryForm.errors.first_name && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.first_name}</p>}
                                        </div>
                                        <div>
                                            <label htmlFor="inquiry-last-name" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">
                                                Last name{inquiryForm.data.is_anonymous ? '' : ' *'}
                                            </label>
                                            <input
                                                id="inquiry-last-name"
                                                value={inquiryForm.data.last_name}
                                                onChange={(event) => inquiryForm.setData('last_name', event.target.value)}
                                                autoComplete="family-name"
                                                maxLength={50}
                                                required={!inquiryForm.data.is_anonymous}
                                                disabled={inquiryForm.data.is_anonymous}
                                                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm disabled:bg-stone-100"
                                                aria-invalid={Boolean(inquiryForm.errors.last_name)}
                                            />
                                            {inquiryForm.errors.last_name && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.last_name}</p>}
                                        </div>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="inquiry-email" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">Email</label>
                                            <input
                                                id="inquiry-email"
                                                type="email"
                                                value={inquiryForm.data.email}
                                                onChange={(event) => inquiryForm.setData('email', event.target.value)}
                                                autoComplete="email"
                                                maxLength={255}
                                                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm"
                                                aria-invalid={Boolean(inquiryForm.errors.email)}
                                            />
                                            {inquiryForm.errors.email && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.email}</p>}
                                        </div>
                                        <div>
                                            <label htmlFor="inquiry-phone" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">Phone</label>
                                            <input
                                                id="inquiry-phone"
                                                type="tel"
                                                value={inquiryForm.data.phone}
                                                onChange={(event) => inquiryForm.setData('phone', event.target.value)}
                                                autoComplete="tel"
                                                maxLength={30}
                                                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm"
                                                aria-invalid={Boolean(inquiryForm.errors.phone)}
                                            />
                                            {!inquiryForm.data.is_anonymous && (inquiryForm.errors.phone || inquiryForm.errors.email) && !inquiryForm.data.email && !inquiryForm.data.phone && (
                                                <p className="mt-1 text-xs text-red-700">Please provide an email address or phone number.</p>
                                            )}
                                        </div>
                                    </div>
                                    {inquiryForm.data.is_anonymous ? (
                                        <p className="-mt-2 text-xs text-stone-500">Optional for anonymous drop-off: leave a phone or email if you want staff to be able to contact you about this donation. These details are not public.</p>
                                    ) : (
                                        <p className="-mt-2 text-xs text-stone-500">Please provide at least one way for us to contact you.</p>
                                    )}

                                    {selectedDonationIntent === 'specific_recipient' && !selectedAppeal && (
                                        <div className="grid gap-4 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:grid-cols-2">
                                            <div>
                                                <label htmlFor="inquiry-recipient-name" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">
                                                    Person or family’s name (if you know it)
                                                </label>
                                                <input
                                                    id="inquiry-recipient-name"
                                                    value={inquiryForm.data.recipient_name}
                                                    onChange={(event) => inquiryForm.setData('recipient_name', event.target.value)}
                                                    maxLength={150}
                                                    placeholder="Name, if known"
                                                    className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm"
                                                    aria-invalid={Boolean(inquiryForm.errors.recipient_name)}
                                                />
                                                {inquiryForm.errors.recipient_name && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.recipient_name}</p>}
                                            </div>
                                            <div>
                                                <label htmlFor="inquiry-recipient-details" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">
                                                    How could clothing help them? *
                                                </label>
                                                <textarea
                                                    id="inquiry-recipient-details"
                                                    value={inquiryForm.data.recipient_details}
                                                    onChange={(event) => inquiryForm.setData('recipient_details', event.target.value)}
                                                    rows={2}
                                                    maxLength={2000}
                                                    required
                                                    placeholder="For example, they may need clothes after an emergency"
                                                    className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm"
                                                    aria-invalid={Boolean(inquiryForm.errors.recipient_details)}
                                                />
                                                {inquiryForm.errors.recipient_details && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.recipient_details}</p>}
                                            </div>
                                            <p className="text-xs leading-relaxed text-stone-600 sm:col-span-2">
                                                Our team will review your request and let you know if we can arrange a direct donation.
                                            </p>
                                        </div>
                                    )}

                                    <div>
                                        <label htmlFor="inquiry-items" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">What would you like to donate? *</label>
                                        <textarea
                                            id="inquiry-items"
                                            value={inquiryForm.data.items_description}
                                            onChange={(event) => inquiryForm.setData('items_description', event.target.value)}
                                            required
                                            maxLength={2000}
                                            rows={4}
                                            placeholder="For example: gently used children's shirts and jackets"
                                            className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm"
                                            aria-invalid={Boolean(inquiryForm.errors.items_description)}
                                        />
                                        {inquiryForm.errors.items_description && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.items_description}</p>}
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="inquiry-quantity" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">About how many items?</label>
                                            <input
                                                id="inquiry-quantity"
                                                type="number"
                                                min="1"
                                                max="5000"
                                                value={inquiryForm.data.estimated_quantity}
                                                onChange={(event) => inquiryForm.setData('estimated_quantity', event.target.value)}
                                                placeholder="e.g., 10"
                                                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm"
                                                aria-invalid={Boolean(inquiryForm.errors.estimated_quantity)}
                                            />
                                            <p className="mt-1 text-xs text-stone-500">A rough estimate is fine. You can leave this blank if you’re not sure.</p>
                                            {inquiryForm.errors.estimated_quantity && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.estimated_quantity}</p>}
                                        </div>
                                        <div>
                                            <label htmlFor="inquiry-handoff" className="mb-1.5 block text-sm font-semibold text-[#1C2421]">Handoff preference</label>
                                            <select
                                                id="inquiry-handoff"
                                                value={inquiryForm.data.delivery_preference}
                                                onChange={(event) => inquiryForm.setData('delivery_preference', event.target.value)}
                                                disabled={inquiryForm.data.is_anonymous}
                                                className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm"
                                            >
                                                <option value="not_sure">Not sure yet</option>
                                                <option value="drop_off">Drop-off</option>
                                                <option value="pick_up">Pick-up</option>
                                            </select>
                                            {inquiryForm.errors.delivery_preference && <p className="mt-1 text-xs text-red-700">{inquiryForm.errors.delivery_preference}</p>}
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={inquiryForm.processing}
                                        className="inline-flex w-full items-center justify-center rounded-full bg-[#0E4735] px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none hover:bg-emerald-950 sm:w-auto"
                                    >
                                        {inquiryForm.processing ? 'Sending…' : 'Send donation inquiry'}
                                    </button>
                                </form>
                                )}
                            </div>
                        </div>
                    </section>

                    {selectedDetailAppeal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#efefee]/85 p-4 backdrop-blur-[2px]" onClick={() => setSelectedDetailAppeal(null)}>
                            <div className="relative w-full max-w-[1200px] overflow-hidden rounded-[1.7rem] bg-[#f5f4f2] shadow-[0_24px_80px_rgba(0,0,0,0.12)]" onClick={(event) => event.stopPropagation()}>
                                <button
                                    type="button"
                                    onClick={() => setSelectedDetailAppeal(null)}
                                    aria-label="Close need details"
                                    className="absolute right-5 top-5 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-2xl text-stone-700 shadow-sm transition hover:bg-white"
                                >
                                    ×
                                </button>

                                <div className="grid lg:grid-cols-[1.55fr_0.9fr]">
                                    <div className="relative">
                                        <img
                                            src={selectedDetailAppeal.image_url || collagePhotos.feature[0]}
                                            alt={selectedDetailAppeal.title}
                                            className="h-full min-h-[430px] w-full object-cover"
                                        />
                                        <div className="absolute bottom-4 left-4 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                                            {selectedDetailAppeal.donated_items > 0 ? formatDonationCount(selectedDetailAppeal.donated_items) : '0 donations'}
                                        </div>
                                    </div>

                                    <div className="flex flex-col justify-between bg-[#f6f5f3] p-6 md:p-8">
                                        <div>
                                            <p className="text-[12px] uppercase tracking-[0.18em] text-stone-500">{selectedDetailAppeal.public_location}</p>
                                            <h3 className="mt-3 text-[2.2rem] font-bold leading-[1.08] text-[#1a1c1b]">
                                                {selectedDetailAppeal.title}
                                            </h3>

                                            <div className="mt-6 rounded-2xl border border-stone-200 bg-[#eceae6] p-4">
                                                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-500">Clothing</p>
                                                <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-stone-700">
                                                    {selectedDetailAppeal.clothing_needs || 'Any clothing'}
                                                </p>
                                            </div>

                                            <div className="mt-6">
                                                <p className="text-[15px] leading-relaxed text-stone-700">{selectedDetailAppeal.summary}</p>
                                            </div>
                                        </div>

                                        <div className="mt-8">
                                            {selectedDetailAppeal.donated_items > 0 && selectedDetailAppeal.target_items && selectedDetailAppeal.target_items > 0 && (
                                                <>
                                                    <div className="flex items-center justify-between text-sm font-semibold text-[#1C2421]">
                                                        <span>{formatRaisedAmount(selectedDetailAppeal.donated_items)}</span>
                                                        <span className="text-stone-500">
                                                            {Math.min(100, Math.round((selectedDetailAppeal.donated_items / selectedDetailAppeal.target_items) * 100))}%
                                                        </span>
                                                    </div>
                                                    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-stone-200">
                                                        <div
                                                            className="h-full rounded-full bg-[#2ab86d]"
                                                            style={{
                                                                width: `${Math.min(100, Math.round((selectedDetailAppeal.donated_items / selectedDetailAppeal.target_items) * 100))}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => openAppealDonation(selectedDetailAppeal)}
                                                className="mt-6 w-full rounded-full bg-[#0E4735] px-5 py-3.5 text-base font-semibold text-white transition hover:bg-emerald-950"
                                            >
                                                Support this need
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <section
                        id="about"
                        className="scroll-mt-24 overflow-hidden bg-white px-6 py-20"
                    >
                        <div className="mx-auto max-w-7xl" data-reveal>
                            <div className="mx-auto mb-12 max-w-3xl text-center">
                                <h2 className="font-serif text-3xl font-bold text-[#1C2421] md:text-5xl" data-reveal-item>
                                    A community wardrobe, shared together
                                </h2>
                                <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-stone-600 md:text-base" data-reveal-item>
                                    ThreadShare makes clothing donations easier to give, track, and share —
                                    connecting useful garments with community members who need them.
                                </p>
                            </div>

                            <div className="grid items-center gap-8 lg:grid-cols-[minmax(250px,0.8fr)_minmax(0,2fr)]" data-reveal-item>
                                <div className="flex flex-col items-center text-center">
                                    <div className="relative h-52 w-52">
                                        <svg
                                            viewBox="0 0 180 180"
                                            className="h-full w-full -rotate-90"
                                            role="img"
                                            aria-labelledby="impact-donut-title impact-donut-description"
                                        >
                                            <title id="impact-donut-title">Clothing distribution</title>
                                            <desc id="impact-donut-description">
                                                {impactStats.distributed_items} of {impactStats.clothing_items} received clothing items have a distribution record.
                                            </desc>
                                            <circle
                                                cx="90"
                                                cy="90"
                                                r="70"
                                                fill="none"
                                                stroke="#eadde5"
                                                strokeWidth="16"
                                            />
                                            <circle
                                                cx="90"
                                                cy="90"
                                                r="70"
                                                fill="none"
                                                stroke="#8b2c68"
                                                strokeWidth="16"
                                                strokeLinecap="round"
                                                pathLength="100"
                                                strokeDasharray={`${distributionPercent} 100`}
                                                strokeDashoffset="0"
                                                className="landing-impact-donut-segment"
                                                style={impactDonutStyle}
                                            />
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
                                            <strong className="text-5xl font-bold tabular-nums text-[#1C2421]">
                                                {distributionPercent}%
                                            </strong>
                                            <span className="mt-1 text-xs font-semibold uppercase tracking-wider text-stone-600">
                                                distributed
                                            </span>
                                        </div>
                                    </div>
                                    <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone-600">
                                        Clothing items received that have a recorded distribution.
                                    </p>
                                    <dl className="mt-5 grid w-full max-w-xs gap-2 text-sm">
                                        <div className="flex items-center justify-between gap-4">
                                            <dt className="flex items-center gap-2 text-stone-600">
                                                <span className="h-2.5 w-2.5 rounded-full bg-[#8b2c68]" aria-hidden="true" />
                                                Distributed
                                            </dt>
                                            <dd className="font-semibold tabular-nums text-[#1C2421]">
                                                {impactStats.distributed_items.toLocaleString()}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-4">
                                            <dt className="flex items-center gap-2 text-stone-600">
                                                <span className="h-2.5 w-2.5 rounded-full bg-[#eadde5]" aria-hidden="true" />
                                                Not yet distributed
                                            </dt>
                                            <dd className="font-semibold tabular-nums text-[#1C2421]">
                                                {itemsNotYetDistributed.toLocaleString()}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                <div className="rounded-[2rem] border border-stone-200 bg-white px-7 py-9 text-[#1C2421] shadow-sm md:px-12 md:py-11">
                                    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
                                        <div className="landing-impact-stat lg:px-6 lg:first:pl-0">
                                            <strong className="block text-4xl font-bold tabular-nums text-[#0E4735] md:text-5xl">
                                                {impactStats.donations.toLocaleString()}
                                            </strong>
                                            <span className="mt-2 block text-sm text-stone-600">donations recorded</span>
                                        </div>
                                        <div className="landing-impact-stat border-stone-200 sm:border-l lg:px-6">
                                            <strong className="block text-4xl font-bold tabular-nums text-[#0E4735] md:text-5xl">
                                                {impactStats.clothing_items.toLocaleString()}
                                            </strong>
                                            <span className="mt-2 block text-sm text-stone-600">clothing items received</span>
                                        </div>
                                        <div className="landing-impact-stat border-stone-200 lg:border-l lg:px-6">
                                            <strong className="block text-4xl font-bold tabular-nums text-[#0E4735] md:text-5xl">
                                                {impactStats.distributed_items.toLocaleString()}
                                            </strong>
                                            <span className="mt-2 block text-sm text-stone-600">items distributed</span>
                                        </div>
                                        <div className="landing-impact-stat border-stone-200 sm:border-l lg:px-6 lg:last:pr-0">
                                            <strong className="block text-4xl font-bold tabular-nums text-[#0E4735] md:text-5xl">
                                                {impactStats.recipients.toLocaleString()}
                                            </strong>
                                            <span className="mt-2 block text-sm text-stone-600">recipients reached</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div id="impact-report" className="mt-16 grid gap-10 border-t border-stone-200 pt-12 md:grid-cols-[0.8fr_1.2fr] md:gap-16" data-reveal-item>
                                <div>
                                    <h3 className="font-serif text-2xl font-bold text-[#1C2421] md:text-3xl">
                                        Our {impactReport.year} impact report
                                    </h3>
                                    <p className="mt-4 max-w-md text-sm leading-relaxed text-stone-600">
                                        A year-to-date snapshot from recorded donations and distributions.
                                        Donation totals use the received date; distribution totals use the handoff date.
                                    </p>
                                    <a
                                        href="/impact-report.csv"
                                        className="mt-6 inline-flex rounded-full bg-[#0E4735] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-emerald-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4735] focus-visible:ring-offset-2"
                                    >
                                        Download this report
                                    </a>
                                </div>
                                <dl className="divide-y divide-stone-200">
                                    <div className="flex items-center justify-between gap-6 py-4">
                                        <dt className="text-sm font-medium text-stone-600">Donations received</dt>
                                        <dd className="text-2xl font-bold tabular-nums text-[#1C2421]">
                                            {impactReport.donations.toLocaleString()}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-6 py-4">
                                        <dt className="text-sm font-medium text-stone-600">Clothing items received</dt>
                                        <dd className="text-2xl font-bold tabular-nums text-[#1C2421]">
                                            {impactReport.clothing_items.toLocaleString()}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-6 py-4">
                                        <dt className="text-sm font-medium text-stone-600">Clothing items distributed</dt>
                                        <dd className="text-2xl font-bold tabular-nums text-[#1C2421]">
                                            {impactReport.distributed_items.toLocaleString()}
                                        </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-6 py-4">
                                        <dt className="text-sm font-medium text-stone-600">Recipients reached</dt>
                                        <dd className="text-2xl font-bold tabular-nums text-[#1C2421]">
                                            {impactReport.recipients.toLocaleString()}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div id="donor-stories" className="mt-16 grid gap-8 rounded-[2rem] bg-[#fff8f2] px-7 py-9 md:grid-cols-[1fr_auto] md:items-center md:px-12 md:py-11" data-reveal-item>
                                <div className="max-w-2xl">
                                    <h3 className="font-serif text-2xl font-bold text-[#1C2421] md:text-3xl">
                                        Donor stories
                                    </h3>
                                    <p className="mt-4 text-sm leading-relaxed text-stone-600 md:text-base">
                                        These fictional examples show how donor stories could appear. Replace them
                                        with real quotes and get each donor&apos;s permission before publishing.
                                    </p>
                                </div>
                                <a
                                    href="#donation-inquiry"
                                    className="inline-flex w-fit rounded-full border border-[#0E4735] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#0E4735] transition-colors hover:bg-[#0E4735] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4735] focus-visible:ring-offset-2"
                                >
                                    Donate clothing
                                </a>
                                <div className="grid gap-7 border-t border-[#e8d8cc] pt-7 md:col-span-2 md:grid-cols-3 md:gap-0">
                                    <blockquote className="md:px-6 md:first:pl-0">
                                        <p className="text-base leading-relaxed text-[#1C2421]">
                                            “I had clothes in good condition that my family had outgrown. Donating them felt simple and useful.”
                                        </p>
                                        <footer className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#8b2c68]">
                                            Example donor story
                                        </footer>
                                    </blockquote>
                                    <blockquote className="border-[#e8d8cc] md:border-l md:px-6">
                                        <p className="text-base leading-relaxed text-[#1C2421]">
                                            “I liked knowing my donation was recorded and that the clothes could reach someone who needed them.”
                                        </p>
                                        <footer className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#8b2c68]">
                                            Example donor story
                                        </footer>
                                    </blockquote>
                                    <blockquote className="border-[#e8d8cc] md:border-l md:px-6 md:last:pr-0">
                                        <p className="text-base leading-relaxed text-[#1C2421]">
                                            “The team helped me understand what to donate and how to arrange the handoff.”
                                        </p>
                                        <footer className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#8b2c68]">
                                            Example donor story
                                        </footer>
                                    </blockquote>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:grid-cols-2">
                        <div className="relative mx-auto w-full max-w-md" data-reveal>
                            <img
                                src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=800"
                                alt="Children in their community"
                                className="h-80 w-full rounded-[40%] border-4 border-white object-cover shadow-xl"
                            />
                        </div>
                        <div className="space-y-5" data-reveal>
                            <h2 className="font-serif text-3xl font-bold text-[#1C2421] md:text-4xl">
                                Help make warmth and everyday clothing easier
                                to share.
                            </h2>
                            <p className="text-sm leading-relaxed text-stone-600">
                                Donations are recorded by the ThreadShare
                                administrator and matched with registered
                                community recipients.
                            </p>
                            <Link
                                href={systemUrl}
                                className="inline-flex rounded-full bg-[#0E4735] px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none hover:bg-emerald-950"
                            >
                                {auth.user ? 'Manage donations' : 'Log in'}
                            </Link>
                        </div>
                    </section>

                    <section
                        id="how-it-works"
                        className="scroll-mt-24 border-t border-stone-200 bg-white py-20"
                    >
                        <div className="landing-how-grid mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[0.8fr_1.6fr] lg:items-center" data-reveal>
                            <div className="max-w-md">
                                <span className="mb-3 block text-xs font-bold uppercase tracking-widest text-emerald-800">
                                    How it works
                                </span>
                                <h2 className="font-serif text-3xl font-bold leading-tight text-[#1C2421] md:text-4xl">
                                    A few simple steps can make a real difference.
                                </h2>
                                <p className="mt-4 text-sm leading-relaxed text-stone-600">
                                    Send an inquiry, arrange the handoff, and
                                    help your clothing reach people who need it.
                                </p>
                                <Link
                                    href={systemUrl}
                                    className="mt-6 inline-flex rounded-full bg-[#0E4735] px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] motion-reduce:transform-none motion-reduce:transition-none hover:bg-emerald-950"
                                >
                                    {auth.user ? 'Open donation records' : 'Administrator log in'}
                                </Link>
                            </div>

                            <ol className="relative grid gap-8 pl-10 sm:grid-cols-3 sm:gap-5 sm:pl-0 lg:min-h-[390px]">
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 700 300"
                                    preserveAspectRatio="none"
                                    className="pointer-events-none absolute inset-x-0 top-0 hidden h-[250px] w-full sm:block"
                                >
                                    <path
                                        className="landing-route-path"
                                        d="M25 205 C150 290 185 190 290 165 S430 190 500 95 S600 20 675 35"
                                        fill="none"
                                        stroke="#0E4735"
                                        strokeWidth="3"
                                    />
                                </svg>
                                <li className="landing-step relative sm:mt-[195px]">
                                    <span className="absolute -left-10 top-0 h-5 w-5 rounded-full border-[5px] border-white bg-[#0E4735] shadow ring-1 ring-stone-200 sm:left-[7%] sm:top-[-4px]" />
                                    <span className="absolute -top-14 left-0 -z-0 font-serif text-7xl font-bold leading-none text-black sm:left-8">
                                        1
                                    </span>
                                    <div className="relative pt-1 sm:pt-8">
                                        <h3 className="text-sm font-bold text-[#1C2421]">
                                            Send an inquiry
                                        </h3>
                                        <p className="mt-2 max-w-[190px] text-sm leading-relaxed text-stone-600">
                                            Tell us how to contact you and what
                                            you would like to donate.
                                        </p>
                                    </div>
                                </li>
                                <li className="landing-step relative sm:mt-[145px]">
                                    <span className="absolute -left-10 top-0 h-5 w-5 rounded-full border-[5px] border-white bg-[#0E4735] shadow ring-1 ring-stone-200 sm:left-[43%] sm:top-[-4px]" />
                                    <span className="absolute -top-14 left-0 -z-0 font-serif text-7xl font-bold leading-none text-black sm:left-8">
                                        2
                                    </span>
                                    <div className="relative pt-1 sm:pt-8">
                                        <h3 className="text-sm font-bold text-[#1C2421]">
                                            Arrange the handoff
                                        </h3>
                                        <p className="mt-2 max-w-[190px] text-sm leading-relaxed text-stone-600">
                                            We’ll contact you to confirm the
                                            details and next steps.
                                        </p>
                                    </div>
                                </li>
                                <li className="landing-step relative sm:mt-0">
                                    <span className="absolute -left-10 top-0 h-5 w-5 rounded-full border-[5px] border-white bg-[#0E4735] shadow ring-1 ring-stone-200 sm:left-[89%] sm:top-[25px]" />
                                    <span className="absolute -top-14 left-0 -z-0 font-serif text-7xl font-bold leading-none text-black sm:left-8">
                                        3
                                    </span>
                                    <div className="relative pt-1 sm:pt-16">
                                        <h3 className="text-sm font-bold text-[#1C2421]">
                                            Help clothes find a new home
                                        </h3>
                                        <p className="mt-2 max-w-[190px] text-sm leading-relaxed text-stone-600">
                                            After the clothes are received,
                                            they’re recorded and shared with
                                            registered recipients.
                                        </p>
                                    </div>
                                </li>
                            </ol>
                        </div>
                    </section>

                    <section id="faqs" className="scroll-mt-24 bg-white px-6 py-20">
                        <div className="mx-auto max-w-3xl" data-reveal>
                            <h2 className="mb-9 text-center text-3xl font-bold tracking-tight text-[#1C2421] md:text-4xl" data-reveal-item>
                                Frequently asked questions
                            </h2>
                            <div className="space-y-2">
                                {faqItems.slice(0, visibleFaqCount).map((faq, index) => {
                                    const isExpanded = expandedFaq === index;
                                    const panelId = `landing-faq-answer-${index}`;

                                    return (
                                        <article key={faq.question} className="rounded-xl">
                                            <div className="flex items-start gap-4 py-2">
                                                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 text-slate-700" aria-hidden="true">
                                                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                                                        {faq.icon === 'clothing' && <><path d="m8 4 4 2 4-2 4 3-2 4-2-1v10H8V10l-2 1-2-4z" /><path d="M9 5.5c.5 2 1.5 3 3 3s2.5-1 3-3" /></>}
                                                        {faq.icon === 'inquiry' && <><path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5Z" /><path d="M7.5 9h9m-9 4h9m-9 4h5" /></>}
                                                        {faq.icon === 'pickup' && <><path d="M3.5 7h11v10h-11zM14.5 10h3.2l2.8 3v4h-6" /><circle cx="7.5" cy="18" r="1.5" /><circle cx="17.5" cy="18" r="1.5" /></>}
                                                        {faq.icon === 'quantity' && <><rect x="4" y="4.5" width="16" height="15" rx="2" /><path d="M8 9h8m-8 3.5h8M8 16h3" /></>}
                                                        {faq.icon === 'anonymous' && <><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0m1-8 5 5m0-5-5 5" /></>}
                                                        {faq.icon === 'tracking' && <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>}
                                                        {faq.icon === 'recipient' && <><path d="M4.5 19.5V6.75A2.25 2.25 0 0 1 6.75 4.5h10.5a2.25 2.25 0 0 1 2.25 2.25V19.5l-3.75-2.25H8.25z" /><circle cx="12" cy="10" r="2" /></>}
                                                        {faq.icon === 'updates' && <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="m5 7 7 5 7-5m-12 9h5" /></>}
                                                    </svg>
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="m-0">
                                                        <button
                                                            type="button"
                                                            aria-expanded={isExpanded}
                                                            aria-controls={panelId}
                                                            onClick={() => setExpandedFaq(isExpanded ? null : index)}
                                                            className="flex w-full items-center justify-between gap-4 py-2 text-left text-sm font-semibold text-[#1C2421] hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 sm:text-base"
                                                        >
                                                            {faq.question}
                                                            <svg className={`h-4 w-4 shrink-0 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                                                                <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                                                            </svg>
                                                        </button>
                                                    </h3>
                                                    <div id={panelId} hidden={!isExpanded} className="pb-3 text-sm leading-relaxed text-slate-600">
                                                        {faq.answer}
                                                        {faq.icon === 'tracking' && (
                                                            <> <Link href="/track" className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-950">Track a donation</Link>.</>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                            {visibleFaqCount < faqItems.length && (
                                <div className="mt-8 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setVisibleFaqCount(faqItems.length)}
                                        className="rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                                    >
                                        Load more
                                    </button>
                                </div>
                            )}
                        </div>
                    </section>
                </main>

                <footer className="border-t border-stone-200 bg-white py-10 text-sm text-stone-700">
                    <div className="mx-auto grid max-w-7xl gap-8 px-6 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                            <Link href="/" className="inline-flex items-center gap-3">
                                <LogoMark className="h-9 w-9" />
                                <span>
                                    <span className="block font-serif text-base font-bold text-[#1C2421]">
                                        ThreadShare
                                    </span>
                                    <span className="text-stone-600">
                                        Clothing Donation Network
                                    </span>
                                </span>
                            </Link>
                        </div>
                        <div>
                            <h2 className="font-semibold text-[#1C2421]">Contact</h2>
                            <address className="mt-3 space-y-2 not-italic">
                                <p>
                                    <a
                                        href="mailto:jalachristiaan@gmail.com"
                                        className="underline decoration-stone-300 underline-offset-4 transition-colors hover:text-[#0E4735] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                    >
                                        jalachristiaan@gmail.com
                                    </a>
                                </p>
                                <p>
                                    <a
                                        href="tel:09940188091"
                                        className="underline decoration-stone-300 underline-offset-4 transition-colors hover:text-[#0E4735] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                                    >
                                        0994 018 8091
                                    </a>
                                </p>
                                <p>Cabatangan, Zamboanga City</p>
                            </address>
                        </div>
                        <nav
                            aria-label="Footer navigation"
                            className="flex flex-col items-start gap-3"
                        >
                            <h2 className="font-semibold text-[#1C2421]">Quick link</h2>
                            <Link
                                href="/#faqs"
                                className="text-stone-700 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-[#0E4735] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                            >
                                Frequently asked questions
                            </Link>
                            <Link
                                href={systemUrl}
                                className="text-stone-700 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-[#0E4735] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E4735]"
                            >
                                {auth.user ? 'Manage donations' : 'Administrator log in'}
                            </Link>
                        </nav>
                    </div>
                </footer>
            </div>
        </>
    );
}
