import { Fragment, useState, type ReactNode } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  Armchair,
  ArrowRight,
  Car,
  Clock,
  Compass,
  Handshake,
  MapPin,
  MessageCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Smile,
  Users,
} from 'lucide-react';
import { POPULAR_CORRIDORS } from '../data/maharashtraRoutes.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { Booking, LanguageCode, Ride, SearchFilters, UserProfile, VehicleType } from '../types/ruvyqo.ts';
import { formatJourneyDate } from '../utils/formatters.ts';
import type { InfoSection } from './ProfileAndInfoView.tsx';
import { RideCard } from './RideCard.tsx';
import { RideSearchDock } from './RideSearchDock.tsx';
import { RuvyqoLogoMark } from './RuvyqoLogo.tsx';

interface HomeAndSearchViewProps {
  mode: 'home' | 'search';
  t: TranslationBundle;
  language: LanguageCode;
  currentUser: UserProfile | null;
  rides: Ride[];
  upcomingBookings: Booking[];
  filters: SearchFilters;
  recentSearches: Array<{ from: string; to: string; date: string }>;
  loadingRides: boolean;
  isAdmin: boolean;
  utilityToolbar?: ReactNode;
  onUpdateFilters: (next: SearchFilters) => void;
  onExecuteSearch: (next: SearchFilters) => void;
  onSelectRide: (ride: Ride) => void;
  onBookRide?: (ride: Ride) => void;
  onRequireAuth: () => void;
  onNavigatePublish: () => void;
  onNavigateBookings: () => void;
  onOpenInfo: (section: InfoSection) => void;
  onOpenLatestChat: () => void;
  onSeedSampleRides: () => Promise<void>;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    icon: Car,
    title: 'Find a Ride',
    desc: 'Search for matching journeys across Maharashtra',
  },
  {
    step: '2',
    icon: Armchair,
    title: 'Book Your Seat',
    desc: 'Reserve seats individually or book privately',
  },
  {
    step: '3',
    icon: Users,
    title: 'Travel Together',
    desc: 'Share your planned route and split fuel costs',
  },
  {
    step: '4',
    icon: Smile,
    title: 'Rate & Review',
    desc: 'Help our verified community travel safely',
  },
] as const;

const HERO_TRUST_ITEMS = [
  {
    icon: Car,
    title: 'Carpooling Only',
    sub: 'Planned empty-seat rides',
  },
  {
    icon: ShieldCheck,
    title: 'Safe & Secure Journey',
    sub: 'DL, RC & insurance checks',
  },
  {
    icon: Users,
    title: 'Share Costs Smartly',
    sub: 'Transparent per-seat splits',
  },
  {
    icon: Handshake,
    title: 'Trusted Community',
    sub: 'Rated Maharashtra travellers',
  },
] as const;

export function HomeAndSearchView({
  mode,
  t,
  language,
  currentUser,
  rides,
  upcomingBookings,
  filters,
  recentSearches,
  loadingRides,
  isAdmin,
  utilityToolbar,
  onUpdateFilters,
  onExecuteSearch,
  onSelectRide,
  onBookRide,
  onRequireAuth,
  onNavigatePublish,
  onNavigateBookings,
  onOpenInfo,
  onOpenLatestChat,
  onSeedSampleRides,
}: HomeAndSearchViewProps) {
  const [seeding, setSeeding] = useState(false);

  const handleQuickCorridor = (from: string, to: string) => {
    onExecuteSearch({
      ...filters,
      from,
      to,
    });
  };

  const resetAllFilters = () => {
    onUpdateFilters({
      from: '',
      to: '',
      date: '',
      seats: 1,
      rideType: 'all',
      vehicleType: 'all',
      maxPrice: 3000,
      departureWindow: 'all',
      sortBy: 'earliest',
    });
  };

  const filteredRides = rides
    .filter((r) => {
      if (r.status !== 'scheduled') return false;
      if (r.availableSeats < filters.seats) return false;
      if (filters.rideType !== 'all' && r.rideType !== filters.rideType) return false;
      if (filters.vehicleType !== 'all' && r.vehicleType !== filters.vehicleType) return false;
      if (r.contributionPerSeat > filters.maxPrice) return false;
      if (filters.from.trim()) {
        const needle = filters.from.trim().toLowerCase();
        const hay = `${r.fromCity} ${r.pickupPoint}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (filters.to.trim()) {
        const needle = filters.to.trim().toLowerCase();
        const hay = `${r.toCity} ${r.dropPoint} ${r.intermediateStops.join(' ')}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (filters.date && r.journeyDate !== filters.date) {
        return false;
      }
      if (filters.departureWindow !== 'all') {
        const hour = parseInt(r.departureTime.split(':')[0] || '8', 10);
        if (filters.departureWindow === 'morning' && hour >= 12) return false;
        if (filters.departureWindow === 'afternoon' && (hour < 12 || hour >= 17)) return false;
        if (filters.departureWindow === 'evening' && hour < 17) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (filters.sortBy === 'lowest_price') return a.contributionPerSeat - b.contributionPerSeat;
      if (filters.sortBy === 'highest_rating') return (b.driverRating ?? 4.8) - (a.driverRating ?? 4.8);
      return `${a.journeyDate} ${a.departureTime}`.localeCompare(`${b.journeyDate} ${b.departureTime}`);
    });

  const resultsKey = [
    mode,
    filters.from.trim().toLowerCase(),
    filters.to.trim().toLowerCase(),
    filters.date,
    filters.seats,
    filters.rideType,
    filters.vehicleType,
    filters.maxPrice,
    filters.departureWindow,
    filters.sortBy,
    filteredRides.map((r) => r.id).join(','),
  ].join('|');

  const rideGridVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.045,
      },
    },
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleRides();
    } finally {
      setSeeding(false);
    }
  };

  const handlePreviewFeaturedRoute = () => {
    const target = filteredRides[0] || rides[0];
    if (target) {
      onSelectRide(target);
    } else {
      onExecuteSearch(filters);
    }
  };

  const hasActiveFilters =
    Boolean(filters.from.trim()) ||
    Boolean(filters.to.trim()) ||
    Boolean(filters.date) ||
    filters.seats > 1 ||
    filters.rideType !== 'all' ||
    filters.vehicleType !== 'all' ||
    filters.departureWindow !== 'all';

  const ridesFeedSection = (
    <section id="available-rides" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-[1.65rem] font-extrabold text-[#101D35] tracking-tight">
            {mode === 'home' ? t.availableRidesTitle : `Matching Rides (${filteredRides.length})`}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {rides.some((r) => r.isPreviewOnly)
              ? 'Curated Maharashtra corridor previews. Publish a ride or sign in as admin to load live Firestore rides.'
              : 'Live planned journeys published by verified drivers across Maharashtra.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {mode === 'home' && filteredRides.length > 0 && (
            <button
              type="button"
              onClick={() => onExecuteSearch(filters)}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#0D8A7C] hover:text-[#101D35] transition-colors whitespace-nowrap"
            >
              <span>{t.viewAllRides}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          {isAdmin && rides.some((r) => r.isPreviewOnly) && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="px-4 py-2 rounded-xl bg-[#101D35] text-white text-xs font-semibold hover:bg-[#18294A] disabled:opacity-50 whitespace-nowrap transition-colors"
            >
              {seeding ? 'Populating...' : 'Load Live Rides'}
            </button>
          )}
        </div>
      </div>

      {loadingRides ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-48 rounded-2xl bg-slate-200/60 animate-pulse border border-slate-200" />
          ))}
        </div>
      ) : filteredRides.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F6FA] text-[#101D35] flex items-center justify-center mx-auto">
            <Car className="w-6 h-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#101D35]">{t.noRidesTitle}</h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">{t.noRidesDesc}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#101D35] hover:bg-slate-50 transition-colors"
            >
              Show all dates & routes
            </button>
            <button
              type="button"
              onClick={onNavigatePublish}
              className="px-4 py-2.5 rounded-xl bg-[#13B8A6] text-[#091326] text-xs font-bold hover:bg-[#19CBB7] transition-colors"
            >
              {t.publishRideCta}
            </button>
          </div>
        </div>
      ) : (
        <MotionConfig reducedMotion="user">
          <motion.div
            key={resultsKey}
            variants={rideGridVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {filteredRides.map((ride) => (
              <RideCard
                key={ride.id}
                ride={ride}
                layout="grid"
                onPreviewRoute={onSelectRide}
                onBookRide={onBookRide || onSelectRide}
                ctaLabel={t.bookSeatsCta}
              />
            ))}
          </motion.div>
        </MotionConfig>
      )}
    </section>
  );

  if (mode === 'search') {
    return (
      <div className="space-y-8">
        {/* Search Page Header Band */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#101D35] tracking-tight">
                {filters.from || filters.to
                  ? `${filters.from || 'Anywhere'} → ${filters.to || 'Anywhere'}`
                  : 'Find a Planned Ride'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Filter intercity highways and local daily commutes across Maharashtra. Click any ride to preview its route.
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-[#101D35] hover:bg-slate-50 transition-colors"
              >
                Reset filters
              </button>
            )}
          </div>

          <RideSearchDock
            filters={filters}
            t={t}
            variant="compact"
            idPrefix="search-page"
            onUpdateFilters={onUpdateFilters}
            onSubmit={onExecuteSearch}
          />

          {/* Secondary Filter Strip */}
          <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mr-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#0D8A7C]" />
                Type
              </span>
              {(['all', 'intercity', 'local'] as const).map((rt) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => onUpdateFilters({ ...filters, rideType: rt })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    filters.rideType === rt
                      ? 'bg-[#101D35] text-white'
                      : 'bg-[#F4F6FA] text-slate-600 hover:text-[#101D35]'
                  }`}
                >
                  {rt === 'all' ? 'All rides' : rt === 'intercity' ? 'Intercity' : 'Local city'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Departure Window"
                value={filters.departureWindow}
                onChange={(e) =>
                  onUpdateFilters({
                    ...filters,
                    departureWindow: e.target.value as SearchFilters['departureWindow'],
                  })
                }
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-[#F8FAFC] text-[#101D35] focus:outline-none focus:border-[#13B8A6]"
              >
                <option value="all">Any time</option>
                <option value="morning">Morning (Before 12:00)</option>
                <option value="afternoon">Afternoon (12:00–17:00)</option>
                <option value="evening">Evening (After 17:00)</option>
              </select>

              <select
                aria-label="Vehicle Type"
                value={filters.vehicleType}
                onChange={(e) =>
                  onUpdateFilters({
                    ...filters,
                    vehicleType: e.target.value as 'all' | VehicleType,
                  })
                }
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-[#F8FAFC] text-[#101D35] focus:outline-none focus:border-[#13B8A6]"
              >
                <option value="all">All vehicles</option>
                <option value="Hatchback">Hatchback</option>
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="MUV">MUV</option>
              </select>

              <select
                aria-label="Sort Results"
                value={filters.sortBy}
                onChange={(e) =>
                  onUpdateFilters({
                    ...filters,
                    sortBy: e.target.value as SearchFilters['sortBy'],
                  })
                }
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-[#F8FAFC] text-[#101D35] focus:outline-none focus:border-[#13B8A6]"
              >
                <option value="earliest">Earliest departure</option>
                <option value="lowest_price">Lowest contribution</option>
                <option value="highest_rating">Highest rated driver</option>
              </select>
            </div>
          </div>
        </section>

        {ridesFeedSection}
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* DESKTOP FULL-BLEED CINEMATIC HERO — Midnight Navy + Electric Teal */}
      <section className="hidden md:block relative overflow-x-clip bg-[#091326]">
        {/* Background Expressway Photography & Scrims */}
        <div className="absolute inset-0 overflow-hidden bg-[#091326]" aria-hidden="true">
          <img
            src="/src/assets/images/hero_maharashtra_expressway_1797242027901.jpg"
            alt="White SUV cruising on the Maharashtra expressway at sunrise"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[56%_64%] lg:object-[60%_62%] scale-[1.02]"
          />
          {/* Subtle cool twilight tint harmonizing daylight tones with Midnight Navy */}
          <div className="absolute inset-0 bg-[#0D2142]/40 mix-blend-color" />
          {/* Directional navy scrim keeping left typography razor-sharp while revealing SUV & sunrise */}
          <div className="absolute inset-0 bg-[linear-gradient(96deg,#081224_0%,rgba(10,20,38,0.93)_36%,rgba(16,29,53,0.58)_60%,rgba(16,29,53,0.16)_100%)]" />
          {/* Top & bottom vignettes blending into navbar and trust bar */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#081224] via-transparent to-[#081224]/35" />
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-12 lg:pt-16 lg:pb-16">
          <div className="max-w-3xl">
            <div className="flex items-center gap-4 lg:gap-5">
              <RuvyqoLogoMark className="w-16 h-14 lg:w-20 lg:h-[68px] shrink-0" />
              <div>
                <h1 className="font-display text-4xl lg:text-[3.5rem] font-extrabold text-white tracking-tight leading-none">
                  RUVYQO
                </h1>
                <p className="font-display text-lg lg:text-[1.45rem] font-bold tracking-wide text-[#2DD4BF] mt-1.5 uppercase">
                  {language === 'en' ? 'YOUR RIDE. YOUR WAY.' : t.tagline}
                </p>
              </div>
            </div>

            <p className="text-[15px] lg:text-base text-slate-200 leading-relaxed max-w-lg mt-5">
              {language === 'en'
                ? 'Find your ride. Share your journey. Travel together across Maharashtra with trust and ease.'
                : t.heroSubtitle}
            </p>
          </div>

          {/* Attached Tabbed Search Dock */}
          <div className="mt-8 lg:mt-10 max-w-[840px]">
            <div className="inline-flex items-end" role="tablist" aria-label="Ride action mode">
              <button
                type="button"
                role="tab"
                aria-selected="true"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-t-xl bg-white text-[#101D35] text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                <Search className="w-4 h-4 text-[#0D8A7C] stroke-[2.4]" />
                <span>Find a Ride</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="false"
                onClick={onNavigatePublish}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-t-xl bg-[#091326]/70 backdrop-blur-md text-slate-100 hover:bg-[#091326]/90 border-t border-r border-white/15 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Car className="w-4 h-4 text-[#2DD4BF]" />
                <span>{language === 'en' ? 'Publish a Ride' : t.publishRideCta}</span>
              </button>
            </div>

            <RideSearchDock
              filters={filters}
              t={t}
              variant="hero"
              attachedToTabs
              idPrefix="hero-desktop"
              onUpdateFilters={onUpdateFilters}
              onSubmit={onExecuteSearch}
            />
          </div>
        </div>

        {/* Bottom 4-Column Dark Translucent Trust Strip */}
        <div className="relative z-10 bg-[#081224]/82 backdrop-blur-md border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-4 divide-x divide-white/12">
            {HERO_TRUST_ITEMS.map(({ icon: Icon, title, sub }) => (
              <div key={title} className="py-4 px-4 first:pl-0 last:pr-0 flex items-center gap-3">
                <Icon className="w-6 h-6 text-[#2DD4BF] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white leading-tight truncate">{title}</p>
                  <p className="text-xs text-slate-300 leading-tight truncate mt-0.5">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MOBILE HERO — Faithful to the Mobile App Showcase */}
      <section className="md:hidden pb-5 bg-[#F8FAFC]">
        <div className="relative bg-[#091326] pt-7 pb-14 px-5 text-center">
          <div className="absolute inset-0 overflow-hidden bg-[#091326]" aria-hidden="true">
            <img
              src="/src/assets/images/hero_maharashtra_expressway_1797242027901.jpg"
              alt="Maharashtra highway expressway"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-[#0D2142]/45 mix-blend-color" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#091326]/80 via-[#101D35]/65 to-[#091326]/95" />
          </div>

          <div className="relative z-10">
            {language === 'en' ? (
              <h1 className="font-display text-[1.9rem] font-extrabold tracking-tight leading-[1.08] text-white text-balance">
                YOUR RIDE.
                <span className="block text-[#2DD4BF]">YOUR WAY.</span>
              </h1>
            ) : (
              <h1 className="font-display text-2xl font-extrabold tracking-tight leading-snug text-white text-balance">
                {t.heroTitle}
              </h1>
            )}
            <p className="text-xs font-medium text-slate-200 tracking-wide mt-2">
              Find · Book · Travel
            </p>
          </div>
        </div>

        {/* Overlapping Floating Search Card */}
        <div className="relative z-20 -mt-8 px-4">
          <RideSearchDock
            filters={filters}
            t={t}
            variant="hero"
            idPrefix="hero-mobile"
            onUpdateFilters={onUpdateFilters}
            onSubmit={onExecuteSearch}
          />
        </div>

        {/* 2-Column Passenger / Driver Quick Cards */}
        <div className="px-4 mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onExecuteSearch(filters)}
            className="bg-white border border-slate-200 rounded-2xl py-4 px-3 flex flex-col items-center text-center hover:border-[#13B8A6] active:scale-[0.99] transition-all"
          >
            <Car className="w-6 h-6 text-[#101D35] mb-1.5" />
            <span className="font-display text-xs font-bold text-[#101D35]">Find a Ride</span>
            <span className="text-[11px] text-slate-500 mt-0.5">({t.passengerMode})</span>
          </button>
          <button
            type="button"
            onClick={onNavigatePublish}
            className="bg-white border border-slate-200 rounded-2xl py-4 px-3 flex flex-col items-center text-center hover:border-[#13B8A6] active:scale-[0.99] transition-all"
          >
            <Compass className="w-6 h-6 text-[#101D35] mb-1.5" />
            <span className="font-display text-xs font-bold text-[#101D35]">Publish Ride</span>
            <span className="text-[11px] text-slate-500 mt-0.5">({t.driverMode})</span>
          </button>
        </div>

        {/* Quick Access Grid */}
        <div className="px-4 mt-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-extrabold text-[#101D35]">Quick Access</h2>
            <button
              type="button"
              onClick={onNavigateBookings}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D8A7C]"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={onNavigateBookings}
              className="flex flex-col items-center gap-1.5 py-1"
            >
              <span className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#101D35]">
                <Car className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-medium text-slate-700">My Rides</span>
            </button>
            <button
              type="button"
              onClick={onOpenLatestChat}
              className="flex flex-col items-center gap-1.5 py-1"
            >
              <span className="relative w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#101D35]">
                <MessageCircle className="w-5 h-5" />
                {upcomingBookings.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {upcomingBookings.length}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium text-slate-700">Messages</span>
            </button>
            <button
              type="button"
              onClick={handlePreviewFeaturedRoute}
              className="flex flex-col items-center gap-1.5 py-1"
            >
              <span className="w-12 h-12 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#101D35]">
                <MapPin className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-medium text-slate-700">Route Map</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenInfo('safety')}
              className="flex flex-col items-center gap-1.5 py-1"
            >
              <span className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-medium text-slate-700">Safety</span>
            </button>
          </div>
        </div>
      </section>

      {/* Non-sticky Workspace Utility Toolbar (Mode toggle + Language switcher + PWA Install) */}
      {utilityToolbar}

      {/* HOW RUVYQO WORKS? + DARK MIDNIGHT NAVY CTA CARD */}
      <section id="how-it-works" className="bg-white border-b border-slate-200/80 py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center">
            <h2 className="font-display text-2xl sm:text-[1.85rem] font-extrabold text-[#101D35] tracking-tight">
              How RUVYQO Works?
            </h2>
            <div className="w-12 h-1 rounded-full bg-[#13B8A6] mx-auto mt-3" aria-hidden="true" />
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* 4 Horizontal Connected Steps */}
            <div className="lg:col-span-8 grid grid-cols-2 sm:flex sm:items-start sm:justify-between gap-6 sm:gap-2">
              {HOW_IT_WORKS_STEPS.map(({ step, icon: Icon, title, desc }, idx) => (
                <Fragment key={step}>
                  <div className="flex flex-col items-center text-center sm:flex-1 sm:px-2">
                    <span className="w-7 h-7 rounded-full bg-[#CCFBF1] text-[#0D8A7C] font-display text-xs font-extrabold flex items-center justify-center tabular-nums">
                      {step}
                    </span>
                    <div className="mt-3.5 w-12 h-12 rounded-2xl bg-[#F4F6FA] text-[#101D35] flex items-center justify-center">
                      <Icon className="w-6 h-6 stroke-[2]" />
                    </div>
                    <h3 className="font-display text-sm sm:text-[15px] font-bold text-[#101D35] mt-3">
                      {title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1 max-w-[160px]">{desc}</p>
                  </div>
                  {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                    <div className="hidden sm:flex items-center justify-center pt-12 shrink-0 text-[#13B8A6]" aria-hidden="true">
                      <ArrowRight className="w-5 h-5 stroke-[2.2]" />
                    </div>
                  )}
                </Fragment>
              ))}
            </div>

            {/* Dark Midnight Navy Community CTA Card */}
            <div className="lg:col-span-4 relative overflow-hidden rounded-2xl bg-[#101D35] p-7 text-white shadow-[0_14px_34px_-12px_rgba(16,29,53,0.42)]">
              {/* Subtle curving highway graphic in bottom-right corner */}
              <svg
                viewBox="0 0 180 140"
                fill="none"
                aria-hidden="true"
                className="absolute -bottom-3 -right-4 w-40 h-32 opacity-30 pointer-events-none"
              >
                <path d="M52 140C68 88 106 54 176 36" stroke="#94A3B8" strokeWidth="2.5" />
                <path d="M126 140C132 106 148 82 178 70" stroke="#94A3B8" strokeWidth="2.5" />
                <path
                  d="M90 140C102 98 130 68 176 52"
                  stroke="#2DD4BF"
                  strokeWidth="2.2"
                  strokeDasharray="6 7"
                  strokeLinecap="round"
                />
              </svg>

              <div className="relative z-10 space-y-3">
                <h3 className="font-display text-xl font-extrabold leading-snug tracking-tight text-balance">
                  Join the RUVYQO Community Today!
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed max-w-xs">
                  Be a part of smart, safe, and sustainable travel across Maharashtra.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={currentUser ? onNavigatePublish : onRequireAuth}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#13B8A6] hover:bg-[#19CBB7] text-[#091326] text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{currentUser ? t.publishRideCta : 'Get Started'}</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.4]" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 space-y-14">
        {/* Upcoming Bookings Strip (for signed-in passengers) */}
        {upcomingBookings.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-extrabold text-[#101D35] tracking-tight">
                Your Upcoming Bookings
              </h2>
              <button
                type="button"
                onClick={onNavigateBookings}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0D8A7C] hover:text-[#101D35]"
              >
                <span>View all bookings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingBookings.slice(0, 2).map((b) => (
                <div
                  key={b.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 font-mono-tabular">
                      {b.bookingRef} · {formatJourneyDate(b.journeyDate)} · {b.departureTime}
                    </p>
                    <p className="font-display text-base font-bold text-[#101D35] mt-1 truncate">
                      {b.fromCity} → {b.toCity}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Driver: {b.driverName} · {b.seatsBooked} {b.seatsBooked === 1 ? 'seat' : 'seats'} ·{' '}
                      <span className="font-semibold text-[#0D8A7C] capitalize">{b.status}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateBookings}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#101D35] hover:bg-slate-50 whitespace-nowrap shrink-0 transition-colors"
                  >
                    Manage
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Available Planned Rides Feed */}
        {ridesFeedSection}

        {/* Popular Maharashtra Corridors */}
        <section className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#101D35] tracking-tight">
              {t.popularRoutes}
            </h2>
            {recentSearches.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-500">{t.recentSearches}:</span>
                {recentSearches.slice(0, 3).map((rs, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickCorridor(rs.from, rs.to)}
                    className="text-[#101D35] font-semibold hover:text-[#0D8A7C] underline decoration-slate-300"
                  >
                    {rs.from || 'Any'} → {rs.to || 'Any'}
                  </button>
                ))}
              </div>
            )}
          </div>

          <MotionConfig reducedMotion="user">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {POPULAR_CORRIDORS.map((corridor, idx) => (
                <motion.button
                  key={`${corridor.from}-${corridor.to}`}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: Math.min(idx * 0.035, 0.2),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{
                    y: -2,
                    transition: { duration: 0.15, ease: [0.16, 1, 0.3, 1] },
                  }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => handleQuickCorridor(corridor.from, corridor.to)}
                  className="bg-white border border-slate-200 rounded-2xl p-5 text-left hover:border-[#13B8A6] hover:shadow-[0_8px_24px_-12px_rgba(16,29,53,0.16)] transition-[border-color,box-shadow] duration-150 flex items-center justify-between gap-4 will-change-transform cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {corridor.tag} · {corridor.distanceKm} km
                    </p>
                    <p className="font-display text-base font-bold text-[#101D35] mt-1 truncate">
                      {corridor.from} → {corridor.to}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold font-mono-tabular text-[#0D8A7C]">₹{corridor.avgPrice}</p>
                    <p className="text-[11px] text-slate-500">avg. share</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </MotionConfig>
        </section>

        {/* Local Planned City Commutes Showcase */}
        <section className="bg-[#101D35] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch text-white">
          <div className="lg:col-span-5 relative min-h-[240px] bg-[#091326]">
            <img
              src="/src/assets/images/carpool_sedan_city_1797242029138.jpg"
              alt="Silver sedan ready for planned local tech-park commute in Pune"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#101D35]/40 hidden lg:block" />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-4">
            <p className="text-xs font-bold tracking-wider text-[#2DD4BF] uppercase">
              Local Planned Commutes
            </p>
            <h2 className="font-display text-2xl sm:text-[1.65rem] font-extrabold text-white tracking-tight text-balance">
              Daily office &amp; campus corridors without surge pricing.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
              Reserve seats in advance for recurring city routes like Hinjewadi to Kharadi in Pune, Andheri to Thane in
              Mumbai, Sitabuldi to MIHAN in Nagpur, and College Road to Satpur MIDC in Nashik.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onExecuteSearch({ ...filters, rideType: 'local' })}
                className="px-5 py-2.5 rounded-xl bg-[#13B8A6] text-[#091326] text-xs sm:text-sm font-bold hover:bg-[#19CBB7] transition-colors whitespace-nowrap cursor-pointer"
              >
                Browse Local Rides
              </button>
              <button
                type="button"
                onClick={onNavigatePublish}
                className="px-5 py-2.5 rounded-xl border border-white/20 text-white text-xs sm:text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.publishRideCta}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
