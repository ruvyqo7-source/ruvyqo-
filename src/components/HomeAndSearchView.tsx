import { useState, type FormEvent } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  Car,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Users,
} from 'lucide-react';
import { MAHARASHTRA_HUBS, POPULAR_CORRIDORS } from '../data/maharashtraRoutes.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { Booking, Ride, SearchFilters, VehicleType } from '../types/ruvyqo.ts';
import { AvatarImg } from './AvatarImg.tsx';

interface HomeAndSearchViewProps {
  mode: 'home' | 'search';
  t: TranslationBundle;
  rides: Ride[];
  upcomingBookings: Booking[];
  filters: SearchFilters;
  recentSearches: Array<{ from: string; to: string; date: string }>;
  loadingRides: boolean;
  isAdmin: boolean;
  onUpdateFilters: (next: SearchFilters) => void;
  onExecuteSearch: (next: SearchFilters) => void;
  onSelectRide: (ride: Ride) => void;
  onBookRide?: (ride: Ride) => void;
  onNavigatePublish: () => void;
  onNavigateBookings: () => void;
  onSeedSampleRides: () => Promise<void>;
}

export function HomeAndSearchView({
  mode,
  t,
  rides,
  upcomingBookings,
  filters,
  recentSearches,
  loadingRides,
  isAdmin,
  onUpdateFilters,
  onExecuteSearch,
  onSelectRide,
  onBookRide,
  onNavigatePublish,
  onNavigateBookings,
  onSeedSampleRides,
}: HomeAndSearchViewProps) {
  const [seeding, setSeeding] = useState(false);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    onExecuteSearch(filters);
  };

  const handleQuickCorridor = (from: string, to: string) => {
    const next: SearchFilters = {
      ...filters,
      from,
      to,
    };
    onExecuteSearch(next);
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
        // Keep exact date match when user sets a date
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

  const rideCardVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.22,
        ease: [0.16, 1, 0.3, 1] as const,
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

  return (
    <div className="space-y-12">
      {/* Hero & Search Section */}
      {mode === 'home' ? (
        <section className="relative rounded-2xl overflow-hidden border border-slate-200 bg-white">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-wider text-[#0D9488] uppercase">
                  RUVYQO · {t.tagline}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 tracking-tight leading-[1.12] text-balance">
                  {t.heroTitle}
                </h1>
                <p className="text-[15px] text-slate-600 leading-relaxed max-w-xl">
                  {t.heroSubtitle}
                </p>
              </div>

              {/* Search Bar Card */}
              <form
                onSubmit={handleFormSubmit}
                className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="home-from" className="block text-[11px] font-medium text-slate-500 mb-1">
                      From
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="home-from"
                        list="maharashtra-hubs"
                        value={filters.from}
                        onChange={(e) => onUpdateFilters({ ...filters, from: e.target.value })}
                        placeholder={t.fromPlaceholder}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0D9488]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="home-to" className="block text-[11px] font-medium text-slate-500 mb-1">
                      To
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[#0D9488] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        id="home-to"
                        list="maharashtra-hubs"
                        value={filters.to}
                        onChange={(e) => onUpdateFilters({ ...filters, to: e.target.value })}
                        placeholder={t.toPlaceholder}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0D9488]"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="home-date" className="block text-[11px] font-medium text-slate-500 mb-1">
                      Travel Date
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="home-date"
                        type="date"
                        value={filters.date}
                        onChange={(e) => onUpdateFilters({ ...filters, date: e.target.value })}
                        className="w-full pl-9 pr-2 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 font-mono-tabular focus:outline-none focus:border-[#0D9488]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="home-seats" className="block text-[11px] font-medium text-slate-500 mb-1">
                      {t.seatsLabel}
                    </label>
                    <div className="relative">
                      <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        id="home-seats"
                        value={filters.seats}
                        onChange={(e) => onUpdateFilters({ ...filters, seats: Number(e.target.value) })}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 font-mono-tabular focus:outline-none focus:border-[#0D9488]"
                      >
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'Seat' : 'Seats'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex items-end">
                    <button
                      type="submit"
                      className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Search className="w-4 h-4" />
                      {t.searchRides}
                    </button>
                  </div>
                </div>
              </form>

              <datalist id="maharashtra-hubs">
                {MAHARASHTRA_HUBS.map((hub) => (
                  <option key={hub.name} value={hub.name} />
                ))}
              </datalist>
            </div>

            {/* Right Visual Column */}
            <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[440px] bg-slate-900">
              <img
                src="/src/assets/images/hero_maharashtra_expressway_1797242027901.jpg"
                alt="RUVYQO carpool SUV cruising along the Pune-Mumbai Expressway in Maharashtra"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-200">Pune–Mumbai Expressway · NH-60 · Samruddhi</p>
                  <p className="text-lg font-bold tracking-tight">Intercity & Local Planned Carpooling</p>
                </div>
                <button
                  type="button"
                  onClick={onNavigatePublish}
                  className="px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  {t.publishRideCta}
                </button>
              </div>
            </div>
          </div>

          {/* 4-column Strip directly below Hero Split */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-200 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-white">
            <div className="p-5">
              <p className="text-xs text-slate-500">Launch Network</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">Maharashtra Corridors</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Pune–Mumbai Typical Share</p>
              <p className="text-lg font-bold font-mono-tabular text-slate-900 mt-0.5">₹420 / seat</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Driver & Vehicle Checks</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">DL, RC & Insurance</p>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500">Booking Flexibility</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">Shared & Private Seats</p>
            </div>
          </div>
        </section>
      ) : (
        /* Search Page Header + Filter Bar */
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <label htmlFor="search-from" className="block text-xs font-medium text-slate-600 mb-1">
                From
              </label>
              <input
                id="search-from"
                list="maharashtra-hubs"
                value={filters.from}
                onChange={(e) => onUpdateFilters({ ...filters, from: e.target.value })}
                placeholder={t.fromPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <div className="md:col-span-3">
              <label htmlFor="search-to" className="block text-xs font-medium text-slate-600 mb-1">
                To
              </label>
              <input
                id="search-to"
                list="maharashtra-hubs"
                value={filters.to}
                onChange={(e) => onUpdateFilters({ ...filters, to: e.target.value })}
                placeholder={t.toPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="search-date" className="block text-xs font-medium text-slate-600 mb-1">
                Date (Optional)
              </label>
              <input
                id="search-date"
                type="date"
                value={filters.date}
                onChange={(e) => onUpdateFilters({ ...filters, date: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-tabular focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="search-seats" className="block text-xs font-medium text-slate-600 mb-1">
                Seats Needed
              </label>
              <select
                id="search-seats"
                value={filters.seats}
                onChange={(e) => onUpdateFilters({ ...filters, seats: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-tabular bg-white"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Seat' : 'Seats'}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[42px] px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold whitespace-nowrap"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() =>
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
                  })
                }
                className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            </div>
          </form>

          {/* Secondary Filters */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5 mr-1">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Type:
              </span>
              {(['all', 'intercity', 'local'] as const).map((rt) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => onUpdateFilters({ ...filters, rideType: rt })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    filters.rideType === rt
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {rt === 'all' ? 'All Rides' : rt === 'intercity' ? 'Intercity' : 'Local City'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Departure Window"
                value={filters.departureWindow}
                onChange={(e) =>
                  onUpdateFilters({
                    ...filters,
                    departureWindow: e.target.value as SearchFilters['departureWindow'],
                  })
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-700"
              >
                <option value="all">Any Time</option>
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
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-700"
              >
                <option value="all">All Vehicles</option>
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
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-700"
              >
                <option value="earliest">Earliest Departure</option>
                <option value="lowest_price">Lowest Contribution</option>
                <option value="highest_rating">Highest Rated Driver</option>
              </select>
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Bookings Strip on Home (if user has active bookings) */}
      {mode === 'home' && upcomingBookings.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Your Upcoming Bookings</h2>
            <button
              type="button"
              onClick={onNavigateBookings}
              className="text-xs font-semibold text-[#0D9488] hover:underline"
            >
              View All Bookings
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingBookings.slice(0, 2).map((b) => (
              <div
                key={b.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    {b.bookingRef} · {b.journeyDate} · {b.departureTime}
                  </p>
                  <p className="text-base font-semibold text-slate-900 mt-1">
                    {b.fromCity} to {b.toCity}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Driver: {b.driverName} · {b.seatsBooked} {b.seatsBooked === 1 ? 'seat' : 'seats'} · Status:{' '}
                    <span className="font-semibold text-[#0D9488] capitalize">{b.status}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onNavigateBookings}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
                >
                  Manage
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Available Rides Feed */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              {mode === 'home' ? 'Available Planned Rides' : `Matching Rides (${filteredRides.length})`}
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              {rides.some((r) => r.isPreviewOnly)
                ? 'Showing curated Maharashtra corridor previews. Publish a live ride or sign in as admin to populate live Firestore rides.'
                : 'Live planned journeys published by drivers across Maharashtra.'}
            </p>
          </div>
          {isAdmin && rides.some((r) => r.isPreviewOnly) && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {seeding ? 'Populating Live Rides...' : 'Load Live Maharashtra Rides'}
            </button>
          )}
        </div>

        {loadingRides ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-44 rounded-2xl bg-slate-200/60 animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : filteredRides.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
            <Car className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">{t.noRidesTitle}</h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">{t.noRidesDesc}</p>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onUpdateFilters({
                    ...filters,
                    from: '',
                    to: '',
                    date: '',
                    rideType: 'all',
                    vehicleType: 'all',
                    departureWindow: 'all',
                  })
                }
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Show All Dates & Routes
              </button>
              <button
                type="button"
                onClick={onNavigatePublish}
                className="px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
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
                <motion.article
                  key={ride.id}
                  variants={rideCardVariants}
                  whileHover={{
                    y: -3,
                    transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
                  }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => onSelectRide(ride)}
                  className="group bg-white border border-slate-200 rounded-2xl p-5 hover:border-[#0D9488] hover:shadow-md hover:shadow-slate-900/5 transition-[border-color,box-shadow] duration-150 cursor-pointer flex flex-col justify-between gap-4 will-change-transform"
                >
                  <div className="space-y-3">
                    {/* Unboxed quiet metadata line */}
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {ride.rideType === 'intercity' ? 'Intercity' : 'Local City'} · {ride.journeyDate}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#0D9488]">
                        {ride.availableSeats} {ride.availableSeats === 1 ? 'seat' : 'seats'} left
                      </span>
                    </div>

                    {/* Times & Cities */}
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold font-mono-tabular text-slate-900">
                            {ride.departureTime}
                          </span>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                          <span className="text-base font-bold font-mono-tabular text-slate-900">
                            {ride.estimatedArrival}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 truncate mt-0.5">
                          {ride.fromCity} → {ride.toCity}
                        </h3>
                        <p className="text-xs text-slate-600 truncate mt-0.5">
                          {ride.pickupPoint} to {ride.dropPoint}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-2xl font-extrabold font-mono-tabular text-slate-900">
                          ₹{ride.contributionPerSeat}
                        </p>
                        <p className="text-[11px] text-slate-500">per seat</p>
                      </div>
                    </div>
                  </div>

                  {/* Driver & Vehicle Footer */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarImg src={ride.driverPhoto} name={ride.driverName} sizeClass="w-9 h-9" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-900 truncate">{ride.driverName}</span>
                          {ride.driverVerified && <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />}
                        </div>
                        <p className="text-xs text-slate-500 truncate flex items-center gap-1">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                          <span className="font-mono-tabular text-slate-700">
                            {(ride.driverRating ?? 4.8).toFixed(1)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {ride.vehicleLabel} ({ride.vehicleType})
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                        Preview Route
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          (onBookRide || onSelectRide)(ride);
                        }}
                        className="text-xs font-semibold text-[#0D9488] group-hover:text-[#0F766E] whitespace-nowrap shrink-0 transition-colors duration-150"
                      >
                        Select Seats
                      </button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </motion.div>
          </MotionConfig>
        )}
      </section>

      {/* Home-only Secondary Sections: Popular Corridors + Recent Searches + Local Planned Commutes */}
      {mode === 'home' && (
        <>
          <section className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">{t.popularRoutes}</h2>
              {recentSearches.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap text-xs text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-500">{t.recentSearches}:</span>
                  {recentSearches.slice(0, 3).map((rs, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleQuickCorridor(rs.from, rs.to)}
                      className="text-slate-800 font-medium hover:text-[#0D9488] underline decoration-slate-300"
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
                    className="bg-white border border-slate-200 rounded-2xl p-5 text-left hover:border-[#0D9488] hover:shadow-sm transition-[border-color,box-shadow] duration-150 flex items-center justify-between gap-4 will-change-transform"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {corridor.tag} · {corridor.distanceKm} km
                      </p>
                      <p className="text-base font-bold text-slate-900 mt-1 truncate">
                        {corridor.from} → {corridor.to}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold font-mono-tabular text-[#0D9488]">₹{corridor.avgPrice}</p>
                      <p className="text-[11px] text-slate-500">avg. share</p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </MotionConfig>
          </section>

          {/* Local Planned City Commutes Showcase */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 relative min-h-[240px]">
              <img
                src="/src/assets/images/carpool_sedan_city_1797242029138.jpg"
                alt="Silver sedan ready for planned local tech-park commute in Pune"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            </div>
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
                Local Planned Commutes
              </p>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
                Daily office & campus corridors without surge pricing.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Reserve seats in advance for recurring city routes like Hinjewadi to Kharadi in Pune, Andheri to Thane
                in Mumbai, Sitabuldi to MIHAN in Nagpur, and College Road to Satpur MIDC in Nashik.
              </p>
              <div className="pt-1 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onExecuteSearch({ ...filters, rideType: 'local' })}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                >
                  Browse Local City Rides
                </button>
                <button
                  type="button"
                  onClick={onNavigatePublish}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Offer Empty Commute Seats
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
