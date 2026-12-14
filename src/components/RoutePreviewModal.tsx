import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  ArrowRight,
  Clock,
  Compass,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { MAHARASHTRA_HUBS } from '../data/maharashtraRoutes.ts';
import type { Ride } from '../types/ruvyqo.ts';
import { AvatarImg } from './AvatarImg.tsx';

interface RoutePreviewModalProps {
  ride: Ride;
  onClose: () => void;
  onProceedToBooking: (ride: Ride) => void;
}

interface WaypointNode {
  index: number;
  role: 'origin' | 'stop' | 'destination';
  title: string;
  subtitle: string;
  eta: string;
  kmMark: number;
  x: number;
  y: number;
}

function addMinutesToTime(timeStr: string, minutesToAdd: number): string {
  const [hStr, mStr] = timeStr.split(':');
  const baseMins = (parseInt(hStr || '8', 10) * 60 + parseInt(mStr || '0', 10)) + Math.round(minutesToAdd);
  const wrapped = ((baseMins % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function RoutePreviewModal({
  ride,
  onClose,
  onProceedToBooking,
}: RoutePreviewModalProps) {
  const [mapScope, setMapScope] = useState<'corridor' | 'state'>('corridor');
  const [selectedWaypointIdx, setSelectedWaypointIdx] = useState<number>(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const fromHub = MAHARASHTRA_HUBS.find((h) => h.name.toLowerCase() === ride.fromCity.toLowerCase()) || {
    x: 24,
    y: 58,
    name: ride.fromCity,
  };
  const toHub = MAHARASHTRA_HUBS.find((h) => h.name.toLowerCase() === ride.toCity.toLowerCase()) || {
    x: 72,
    y: 38,
    name: ride.toCity,
  };

  const dx = toHub.x - fromHub.x;
  const dy = toHub.y - fromHub.y;
  const isVeryShort = Math.hypot(dx, dy) < 8;

  // Compute SVG coordinates based on corridor zoom vs full Maharashtra overview
  const p1x = mapScope === 'corridor' ? 14 : isVeryShort ? 18 : fromHub.x;
  const p1y = mapScope === 'corridor' ? 68 : isVeryShort ? 62 : fromHub.y;
  const p2x = mapScope === 'corridor' ? 86 : isVeryShort ? 82 : toHub.x;
  const p2y = mapScope === 'corridor' ? 30 : isVeryShort ? 36 : toHub.y;

  const midX = (p1x + p2x) / 2;
  const midY = (p1y + p2y) / 2 - (mapScope === 'corridor' ? 14 : isVeryShort ? 10 : 8);

  const stops = ride.intermediateStops.slice(0, 6);
  const totalSegments = stops.length + 1;

  const waypoints: WaypointNode[] = [
    {
      index: 0,
      role: 'origin',
      title: ride.fromCity,
      subtitle: ride.pickupPoint,
      eta: ride.departureTime,
      kmMark: 0,
      x: p1x,
      y: p1y,
    },
    ...stops.map((stop, idx) => {
      const t = (idx + 1) / totalSegments;
      const sx = (1 - t) * (1 - t) * p1x + 2 * (1 - t) * t * midX + t * t * p2x;
      const sy = (1 - t) * (1 - t) * p1y + 2 * (1 - t) * t * midY + t * t * p2y;
      return {
        index: idx + 1,
        role: 'stop' as const,
        title: stop,
        subtitle: 'Scheduled highway / city halt',
        eta: addMinutesToTime(ride.departureTime, ride.durationMinutes * t),
        kmMark: Math.round(ride.distanceKm * t),
        x: sx,
        y: sy,
      };
    }),
    {
      index: stops.length + 1,
      role: 'destination',
      title: ride.toCity,
      subtitle: ride.dropPoint,
      eta: ride.estimatedArrival,
      kmMark: ride.distanceKm,
      x: p2x,
      y: p2y,
    },
  ];

  const activeNode = waypoints[selectedWaypointIdx] || waypoints[0];
  const hours = Math.floor(ride.durationMinutes / 60);
  const mins = ride.durationMinutes % 60;
  const durationLabel = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="route-preview-title"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-xl"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-mono-tabular">
                {ride.rideType === 'intercity' ? 'Intercity Route Preview' : 'Local City Corridor'} · {ride.journeyDate} · {ride.distanceKm} km ({durationLabel})
              </p>
              <h2 id="route-preview-title" className="text-xl font-bold text-slate-900 tracking-tight truncate">
                {ride.fromCity} → {ride.toCity}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setMapScope('corridor')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    mapScope === 'corridor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Corridor Focus
                </button>
                <button
                  type="button"
                  onClick={() => setMapScope('state')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    mapScope === 'state' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Maharashtra Map
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close route preview"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Visual Map Canvas */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-[#F1F5F9]">
                {/* Top map control bar */}
                <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#0D9488]" />
                    Interactive Route Preview
                  </span>
                  <span className="text-slate-500">Click any stop pin to inspect ETA</span>
                </div>

                {/* SVG Map */}
                <div className="relative h-72 sm:h-80 w-full">
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="w-full h-full select-none"
                    role="img"
                    aria-label={`Interactive route map from ${ride.fromCity} to ${ride.toCity}`}
                  >
                    <defs>
                      <pattern id="preview-grid" width="8" height="8" patternUnits="userSpaceOnUse">
                        <path
                          d="M 8 0 L 0 0 0 8"
                          fill="none"
                          stroke="rgba(15,23,42,0.05)"
                          strokeWidth="0.3"
                        />
                      </pattern>
                    </defs>
                    <rect width="100" height="100" fill="url(#preview-grid)" />

                    {mapScope === 'state' ? (
                      <>
                        {/* Maharashtra regional landmass silhouette */}
                        <path
                          d="M 10 42 Q 16 28 32 24 L 62 20 Q 82 18 92 28 L 88 46 Q 68 58 52 72 L 38 90 Q 24 84 18 68 Z"
                          fill="rgba(255,255,255,0.78)"
                          stroke="rgba(15,23,42,0.12)"
                          strokeWidth="0.6"
                        />
                        {MAHARASHTRA_HUBS.filter((h) => h.type === 'intercity').map((hub) => (
                          <g key={hub.name}>
                            <circle cx={hub.x} cy={hub.y} r="1" fill="rgba(100,116,139,0.45)" />
                            <text
                              x={hub.x}
                              y={hub.y - 2.4}
                              textAnchor="middle"
                              fontSize="2.6"
                              fill="rgba(71,85,105,0.7)"
                              fontFamily="DM Sans, sans-serif"
                            >
                              {hub.name.split(' ')[0]}
                            </text>
                          </g>
                        ))}
                      </>
                    ) : (
                      /* Corridor Focus subtle terrain contours */
                      <>
                        <path
                          d="M 0 85 Q 35 72 60 55 T 100 22 L 100 100 L 0 100 Z"
                          fill="rgba(255,255,255,0.45)"
                        />
                        <path
                          d="M 0 38 Q 30 28 55 18 T 100 8"
                          fill="none"
                          stroke="rgba(15,23,42,0.06)"
                          strokeWidth="0.5"
                          strokeDasharray="1.5 1.5"
                        />
                      </>
                    )}

                    {/* Outer glow trail */}
                    <path
                      d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
                      fill="none"
                      stroke="rgba(13,148,136,0.18)"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />

                    {/* Main corridor route path */}
                    <path
                      d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
                      fill="none"
                      stroke="#0D9488"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />

                    {/* Dashed centre highway line */}
                    <path
                      d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="0.45"
                      strokeDasharray="1.8 1.8"
                    />

                    {/* Interactive Waypoints */}
                    {waypoints.map((wp) => {
                      const isActive = wp.index === selectedWaypointIdx;
                      const isEndpoint = wp.role !== 'stop';
                      return (
                        <g
                          key={wp.index}
                          onClick={() => setSelectedWaypointIdx(wp.index)}
                          className="cursor-pointer"
                        >
                          {isActive && (
                            <circle
                              cx={wp.x}
                              cy={wp.y}
                              r={isEndpoint ? 5.2 : 4.2}
                              fill="rgba(13,148,136,0.18)"
                            />
                          )}
                          <circle
                            cx={wp.x}
                            cy={wp.y}
                            r={isEndpoint ? 2.8 : 2.1}
                            fill={
                              wp.role === 'origin'
                                ? '#0F172A'
                                : wp.role === 'destination'
                                  ? '#0D9488'
                                  : isActive
                                    ? '#0D9488'
                                    : '#FFFFFF'
                            }
                            stroke={wp.role === 'stop' ? '#0D9488' : '#FFFFFF'}
                            strokeWidth="0.9"
                          />
                          {(mapScope === 'corridor' || isEndpoint || isActive) && (
                            <text
                              x={wp.x}
                              y={wp.y + (wp.index % 2 === 0 ? -4.2 : 6.2)}
                              textAnchor="middle"
                              fontSize={isEndpoint ? '3.2' : '2.7'}
                              fontWeight={isActive || isEndpoint ? '700' : '500'}
                              fill="#0F172A"
                              fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
                            >
                              {wp.title.length > 18 ? `${wp.title.slice(0, 16)}…` : wp.title}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Active Waypoint Floating Inspection Strip */}
                  <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 font-mono-tabular">
                        {activeNode.role === 'origin'
                          ? 'Starting Point'
                          : activeNode.role === 'destination'
                            ? 'Final Drop Point'
                            : `Stop ${activeNode.index} of ${stops.length}`}{' '}
                        · ETA {activeNode.eta} · {activeNode.kmMark} km
                      </p>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {activeNode.title} — {activeNode.subtitle}
                      </p>
                    </div>
                    <Navigation className="w-4 h-4 text-[#0D9488] shrink-0" />
                  </div>
                </div>
              </div>

              {/* Driver & Vehicle Summary Card */}
              <div className="border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarImg src={ride.driverPhoto} name={ride.driverName} sizeClass="w-11 h-11" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-slate-900 truncate">{ride.driverName}</span>
                      {ride.driverVerified && <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-600 truncate flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                      <span className="font-mono-tabular font-semibold text-slate-800">
                        {(ride.driverRating ?? 4.8).toFixed(1)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {ride.vehicleLabel} ({ride.vehicleColor}, {ride.vehicleType})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xl font-extrabold font-mono-tabular text-slate-900">
                    ₹{ride.contributionPerSeat}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {ride.availableSeats} {ride.availableSeats === 1 ? 'seat' : 'seats'} available
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Interactive Stop-by-Stop Itinerary & CTA */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-5">
              <div className="border border-slate-200 rounded-2xl p-5 bg-[#F8FAFC] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Route Itinerary & Timings</h3>
                  <span className="text-xs font-mono-tabular text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {durationLabel}
                  </span>
                </div>

                <div className="space-y-1">
                  {waypoints.map((wp) => {
                    const isSelected = wp.index === selectedWaypointIdx;
                    return (
                      <button
                        key={wp.index}
                        type="button"
                        onClick={() => setSelectedWaypointIdx(wp.index)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-3 transition-colors ${
                          isSelected
                            ? 'bg-white border border-[#0D9488] shadow-xs'
                            : 'hover:bg-white/80 border border-transparent'
                        }`}
                      >
                        <div className="pt-1 flex flex-col items-center shrink-0">
                          <MapPin
                            className={`w-4 h-4 ${
                              wp.role === 'origin'
                                ? 'text-slate-900'
                                : wp.role === 'destination'
                                  ? 'text-[#0D9488]'
                                  : isSelected
                                    ? 'text-[#0D9488]'
                                    : 'text-slate-400'
                            }`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 truncate">{wp.title}</p>
                            <span className="text-xs font-mono-tabular font-semibold text-slate-700 shrink-0">
                              {wp.eta}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{wp.subtitle}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {ride.flexiblePickup && (
                  <p className="text-xs text-[#0D9488] font-medium pt-1">
                    Flexible pickup & drop supported along this corridor.
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onProceedToBooking(ride)}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  Select Seats & Continue to Booking
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Back to Search Results
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
