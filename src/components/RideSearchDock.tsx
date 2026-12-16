import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Calendar,
  MapPin,
  Minus,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { MAHARASHTRA_HUBS } from '../data/maharashtraRoutes.ts';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { SearchFilters } from '../types/ruvyqo.ts';
import { formatJourneyDate } from '../utils/formatters.ts';

interface RideSearchDockProps {
  filters: SearchFilters;
  t: TranslationBundle;
  onUpdateFilters: (next: SearchFilters) => void;
  onSubmit: (next: SearchFilters) => void;
  variant?: 'hero' | 'compact';
  attachedToTabs?: boolean;
  idPrefix?: string;
}

export function RideSearchDock({
  filters,
  t,
  onUpdateFilters,
  onSubmit,
  variant = 'hero',
  attachedToTabs = false,
  idPrefix = 'dock',
}: RideSearchDockProps) {
  const [openMenu, setOpenMenu] = useState<'from' | 'to' | 'seats' | null>(null);
  const [swapSpin, setSwapSpin] = useState(false);
  const containerRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const filterHubs = (query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return MAHARASHTRA_HUBS.slice(0, 8);
    return MAHARASHTRA_HUBS.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.defaultPoints.some((pt) => pt.toLowerCase().includes(q)),
    ).slice(0, 7);
  };

  const handleSwap = () => {
    setSwapSpin((s) => !s);
    onUpdateFilters({
      ...filters,
      from: filters.to,
      to: filters.from,
    });
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setOpenMenu(null);
    onSubmit(filters);
  };

  const fromSuggestions = filterHubs(filters.from);
  const toSuggestions = filterHubs(filters.to);
  const dateDisplay = filters.date ? formatJourneyDate(filters.date) : t.dateAnyLabel;
  const passengerText = `${filters.seats} ${filters.seats === 1 ? t.passengerSingular : t.passengerPlural}`;
  const isHero = variant === 'hero';

  return (
    <form
      ref={containerRef}
      onSubmit={handleFormSubmit}
      className={`relative bg-white overflow-visible ${
        isHero
          ? `${
              attachedToTabs ? 'rounded-2xl md:rounded-tl-none md:rounded-tr-2xl md:rounded-b-2xl' : 'rounded-2xl'
            } p-3 sm:p-3.5 shadow-[0_20px_50px_-14px_rgba(9,19,38,0.52)] border border-slate-200/80 md:border-white/90`
          : 'rounded-2xl p-2.5 border border-slate-200 shadow-[0_4px_18px_-6px_rgba(16,29,53,0.08)]'
      }`}
    >
      <div
        className={`grid grid-cols-1 gap-2.5 items-stretch ${
          isHero
            ? 'lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_160px_140px_56px]'
            : 'lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_162px_148px_132px]'
        }`}
      >
        {/* From Field */}
        <div className="relative flex items-center gap-2.5 px-3.5 py-2.5 min-h-[54px] rounded-xl bg-[#F4F6FA] border border-slate-200/75 focus-within:border-[#13B8A6] focus-within:bg-white transition-colors">
          <MapPin className="w-4 h-4 text-[#101D35] stroke-[2.2] shrink-0" />
          <div className="flex-1 min-w-0">
            <label htmlFor={`${idPrefix}-from`} className="block text-[11px] font-medium text-slate-500 leading-tight">
              From
            </label>
            <input
              id={`${idPrefix}-from`}
              type="text"
              autoComplete="off"
              value={filters.from}
              onFocus={() => setOpenMenu('from')}
              onChange={(e) => {
                onUpdateFilters({ ...filters, from: e.target.value });
                setOpenMenu('from');
              }}
              placeholder={t.fromPlaceholder}
              className="w-full bg-transparent text-sm font-semibold text-[#101D35] placeholder:font-normal placeholder:text-slate-400 focus:outline-none truncate mt-0.5"
            />
          </div>
          {filters.from && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ ...filters, from: '' })}
              aria-label="Clear departure city"
              className="p-1 rounded-lg text-slate-400 hover:text-[#101D35] hover:bg-slate-200/60 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {openMenu === 'from' && fromSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 lg:w-80 top-[calc(100%+8px)] z-40 bg-white rounded-2xl border border-slate-200 shadow-[0_18px_42px_-12px_rgba(16,29,53,0.24)] py-1.5 overflow-hidden">
              {fromSuggestions.map((hub) => (
                <button
                  key={hub.name}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onUpdateFilters({ ...filters, from: hub.name });
                    setOpenMenu('to');
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-[#F4F6FA] flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101D35] truncate">{hub.name}</p>
                    <p className="text-xs text-slate-500 truncate">{hub.defaultPoints.slice(0, 2).join(', ')}</p>
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {hub.type === 'intercity' ? 'City' : 'Local'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Swap Trigger */}
        <div className="relative flex items-center justify-center h-0 lg:h-auto z-10 -my-1.5 lg:my-0 lg:-mx-1">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap departure and destination"
            className={`w-8 h-8 rounded-full bg-white border border-slate-200 text-[#0D8A7C] hover:bg-[#DFF8F4] hover:border-[#13B8A6] flex items-center justify-center transition-transform duration-200 shadow-xs absolute right-3 lg:static ${
              swapSpin ? 'rotate-180' : 'rotate-0'
            }`}
          >
            <ArrowLeftRight className="hidden lg:block w-3.5 h-3.5" />
            <ArrowUpDown className="lg:hidden w-3.5 h-3.5" />
          </button>
        </div>

        {/* To Field */}
        <div className="relative flex items-center gap-2.5 px-3.5 pr-12 lg:pr-3.5 py-2.5 min-h-[54px] rounded-xl bg-[#F4F6FA] border border-slate-200/75 focus-within:border-[#13B8A6] focus-within:bg-white transition-colors">
          <MapPin className="w-4 h-4 text-[#0D8A7C] stroke-[2.2] shrink-0" />
          <div className="flex-1 min-w-0">
            <label htmlFor={`${idPrefix}-to`} className="block text-[11px] font-medium text-slate-500 leading-tight">
              To
            </label>
            <input
              id={`${idPrefix}-to`}
              type="text"
              autoComplete="off"
              value={filters.to}
              onFocus={() => setOpenMenu('to')}
              onChange={(e) => {
                onUpdateFilters({ ...filters, to: e.target.value });
                setOpenMenu('to');
              }}
              placeholder={t.toPlaceholder}
              className="w-full bg-transparent text-sm font-semibold text-[#101D35] placeholder:font-normal placeholder:text-slate-400 focus:outline-none truncate mt-0.5"
            />
          </div>
          {filters.to && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ ...filters, to: '' })}
              aria-label="Clear destination city"
              className="p-1 rounded-lg text-slate-400 hover:text-[#101D35] hover:bg-slate-200/60 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {openMenu === 'to' && toSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 lg:w-80 top-[calc(100%+8px)] z-40 bg-white rounded-2xl border border-slate-200 shadow-[0_18px_42px_-12px_rgba(16,29,53,0.24)] py-1.5 overflow-hidden">
              {toSuggestions.map((hub) => (
                <button
                  key={hub.name}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onUpdateFilters({ ...filters, to: hub.name });
                    setOpenMenu(null);
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-[#F4F6FA] flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101D35] truncate">{hub.name}</p>
                    <p className="text-xs text-slate-500 truncate">{hub.defaultPoints.slice(0, 2).join(', ')}</p>
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {hub.type === 'intercity' ? 'City' : 'Local'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Date + Seats row on mobile, seamless columns on desktop */}
        <div className="grid grid-cols-2 lg:contents gap-2.5">
          {/* Date */}
          <div className="relative flex items-center gap-2.5 px-3.5 py-2.5 min-h-[54px] rounded-xl bg-[#F4F6FA] border border-slate-200/75 hover:border-slate-300 transition-colors">
            <Calendar className="w-4 h-4 text-[#101D35] shrink-0 pointer-events-none" />
            <div className="flex-1 min-w-0 pointer-events-none">
              <span className="block text-[11px] font-medium text-slate-500 leading-tight">Date</span>
              <span
                className={`block text-sm truncate mt-0.5 tabular-nums ${
                  filters.date ? 'font-semibold text-[#101D35]' : 'text-slate-500'
                }`}
              >
                {dateDisplay}
              </span>
            </div>
            <label htmlFor={`${idPrefix}-date`} className="sr-only">
              Travel date
            </label>
            <input
              id={`${idPrefix}-date`}
              type="date"
              value={filters.date}
              onFocus={() => setOpenMenu(null)}
              onChange={(e) => onUpdateFilters({ ...filters, date: e.target.value })}
              className="date-input-clean absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            {filters.date && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateFilters({ ...filters, date: '' });
                }}
                aria-label="Clear travel date"
                className="relative z-10 p-1 rounded-lg text-slate-400 hover:text-[#101D35] hover:bg-white shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Passengers Stepper */}
          <div className="relative flex items-center">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'seats' ? null : 'seats'))}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[54px] rounded-xl bg-[#F4F6FA] border border-slate-200/75 hover:border-slate-300 text-left transition-colors"
              aria-expanded={openMenu === 'seats'}
            >
              <Users className="w-4 h-4 text-[#101D35] shrink-0" />
              <div className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium text-slate-500 leading-tight">{t.seatsLabel}</span>
                <span className="block text-sm font-semibold text-[#101D35] truncate mt-0.5 tabular-nums">
                  {passengerText}
                </span>
              </div>
            </button>

            {openMenu === 'seats' && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-64 bg-white rounded-2xl border border-slate-200 shadow-[0_18px_42px_-12px_rgba(16,29,53,0.24)] p-4 flex items-center justify-between gap-4">
                <span className="text-sm font-semibold text-[#101D35]">{t.seatsLabel}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={filters.seats <= 1}
                    onClick={() => onUpdateFilters({ ...filters, seats: Math.max(1, filters.seats - 1) })}
                    aria-label="Decrease passengers"
                    className="w-9 h-9 rounded-xl border border-slate-200 text-[#101D35] hover:bg-[#DFF8F4] hover:border-[#13B8A6] disabled:opacity-35 disabled:hover:bg-transparent flex items-center justify-center transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-5 text-center text-base font-bold text-[#101D35] tabular-nums">
                    {filters.seats}
                  </span>
                  <button
                    type="button"
                    disabled={filters.seats >= 6}
                    onClick={() => onUpdateFilters({ ...filters, seats: Math.min(6, filters.seats + 1) })}
                    aria-label="Increase passengers"
                    className="w-9 h-9 rounded-xl border border-slate-200 text-[#101D35] hover:bg-[#DFF8F4] hover:border-[#13B8A6] disabled:opacity-35 disabled:hover:bg-transparent flex items-center justify-center transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Electric Teal Search Submit */}
        <button
          type="submit"
          aria-label={t.searchRides}
          className={`w-full min-h-[50px] lg:min-h-[54px] rounded-xl bg-[#13B8A6] hover:bg-[#19CBB7] active:scale-[0.99] text-[#091326] font-display font-extrabold text-sm flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            isHero ? 'px-5 lg:px-0' : 'px-5'
          }`}
        >
          <Search className="w-4 h-4 lg:w-5 lg:h-5 stroke-[2.6]" />
          <span className={isHero ? 'lg:hidden' : ''}>
            {isHero && t.searchRides === 'Search' ? 'Search Rides' : t.searchRides}
          </span>
        </button>
      </div>
    </form>
  );
}
