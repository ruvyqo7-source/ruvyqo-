import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  ArrowRight,
  Clock,
  Compass,
  Navigation,
  Star,
  X,
} from 'lucide-react';
import { MAHARASHTRA_HUBS } from '../data/maharashtraRoutes.ts';
import type { Ride } from '../types/ruvyqo.ts';
import { formatDuration, formatJourneyDate } from '../utils/formatters.ts';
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
  const baseMins = parseInt(hStr || '8', 10) * 60 + parseInt(mStr || '0', 10) + Math.round(minutesToAdd);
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
        subtitle: 'Scheduled highway / city stop',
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
  const durationLabel = formatDuration(ride.durationMinutes);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="fixed inset-0 z-50 bg-petrol-dark/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="route-preview-title"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-mist-border"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-mist-border px-6 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-petrol-muted tabular-nums">
                {formatJourneyDate(ride.journeyDate)} · {ride.distanceKm} km · {durationLabel}
              </p>
              <h2
                id="route-preview-title"
                className="font-display text-xl font-extrabold text-petrol tracking-tight truncate"
              >
                {ride.fromCity} → {ride.toCity}
              </h2>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center gap-0.5 p-0.5 bg-mist border border-mist-border rounded-full">
                <button
                  type="button"
                  onClick={() => setMapScope('corridor')}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    mapScope === 'corridor' ? 'bg-petrol text-white' : 'text-petrol-muted hover:text-petrol'
                  }`}
                >
                  Corridor focus
                </button>
                <button
                  type="button"
                  onClick={() => setMapScope('state')}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                    mapScope === 'state' ? 'bg-petrol text-white' : 'text-petrol-muted hover:text-petrol'
                  }`}
                >
                  Maharashtra map
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close route preview"
                className="min-h-[40px] min-w-[40px] rounded-full border border-mist-border flex items-center justify-center text-petrol-muted hover:text-petrol hover:bg-mist transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Visual Map Canvas */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-2xl border border-mist-border overflow-hidden bg-[#EEF2F7]">
                <div className="px-4 py-2.5 bg-white border-b border-mist-border flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-petrol flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-mobility" />
                    Route preview
                  </span>
                  <span className="text-petrol-muted">Click any stop to inspect ETA</span>
                </div>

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
                          stroke="rgba(16,29,53,0.06)"
                          strokeWidth="0.3"
                        />
                      </pattern>
                    </defs>
                    <rect width="100" height="100" fill="url(#preview-grid)" />

                    {mapScope === 'state' ? (
                      <>
                        <path
                          d="M 10 42 Q 16 28 32 24 L 62 20 Q 82 18 92 28 L 88 46 Q 68 58 52 72 L 38 90 Q 24 84 18 68 Z"
                          fill="rgba(255,255,255,0.85)"
                          stroke="rgba(16,29,53,0.14)"
                          strokeWidth="0.6"
                        />
                        {MAHARASHTRA_HUBS.filter((h) => h.type === 'intercity').map((hub) => (
                          <g key={hub.name}>
                            <circle cx={hub.x} cy={hub.y} r="1" fill="rgba(75,92,120,0.45)" />
                            <text
                              x={hub.x}
                              y={hub.y - 2.4}
                              textAnchor="middle"
                              fontSize="2.6"
                              fill="rgba(16,29,53,0.72)"
                              fontFamily="DM Sans, sans-serif"
                            >
                              {hub.name.split(' ')[0]}
                            </text>
                          </g>
                        ))}
                      </>
                    ) : (
                      <>
                        <path
                          d="M 0 85 Q 35 72 60 55 T 100 22 L 100 100 L 0 100 Z"
                          fill="rgba(255,255,255,0.5)"
                        />
                        <path
                          d="M 0 38 Q 30 28 55 18 T 100 8"
                          fill="none"
                          stroke="rgba(16,29,53,0.07)"
                          strokeWidth="0.5"
                          strokeDasharray="1.5 1.5"
                        />
                      </>
                    )}

                    <path
                      d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
                      fill="none"
                      stroke="rgba(19,184,166,0.24)"
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
                      fill="none"
                      stroke="#13B8A6"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${p1x} ${p1y} Q ${midX} ${midY} ${p2x} ${p2y}`}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="0.45"
                      strokeDasharray="1.8 1.8"
                    />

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
                              fill="rgba(19,184,166,0.24)"
                            />
                          )}
                          <circle
                            cx={wp.x}
                            cy={wp.y}
                            r={isEndpoint ? 2.8 : 2.1}
                            fill={
                              wp.role === 'origin'
                                ? '#101D35'
                                : wp.role === 'destination' || isActive
                                  ? '#13B8A6'
                                  : '#FFFFFF'
                            }
                            stroke={wp.role === 'stop' ? '#0D8A7C' : '#FFFFFF'}
                            strokeWidth="0.9"
                          />
                          {(mapScope === 'corridor' || isEndpoint || isActive) && (
                            <text
                              x={wp.x}
                              y={wp.y + (wp.index % 2 === 0 ? -4.2 : 6.2)}
                              textAnchor="middle"
                              fontSize={isEndpoint ? '3.2' : '2.7'}
                              fontWeight={isActive || isEndpoint ? '700' : '500'}
                              fill="#101D35"
                              fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
                            >
                              {wp.title.length > 18 ? `${wp.title.slice(0, 16)}…` : wp.title}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-sm border border-mist-border rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] text-petrol-muted tabular-nums">
                        {activeNode.role === 'origin'
                          ? 'Starting point'
                          : activeNode.role === 'destination'
                            ? 'Final drop'
                            : `Stop ${activeNode.index} of ${stops.length}`}{' '}
                        · ETA {activeNode.eta} · {activeNode.kmMark} km
                      </p>
                      <p className="text-sm font-bold text-petrol truncate">
                        {activeNode.title} — {activeNode.subtitle}
                      </p>
                    </div>
                    <Navigation className="w-4 h-4 text-mobility shrink-0" />
                  </div>
                </div>
              </div>

              {/* Driver & Vehicle Summary */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarImg
                    src={ride.driverPhoto}
                    name={ride.driverName}
                    sizeClass="w-11 h-11"
                    verified={Boolean(ride.driverVerified)}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-petrol truncate">{ride.driverName}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-petrol tabular-nums">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {(ride.driverRating ?? 4.8).toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-petrol-muted truncate">
                      {ride.vehicleLabel} · {ride.vehicleColor} {ride.vehicleType}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-display text-2xl font-extrabold text-petrol tabular-nums">
                    ₹{ride.contributionPerSeat}
                  </p>
                  <p className="text-[11px] text-petrol-muted">
                    {ride.availableSeats} {ride.availableSeats === 1 ? 'seat' : 'seats'} left
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Stop-by-Stop Vertical Timeline & CTA */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-5">
              <div className="rounded-2xl bg-mist p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-petrol">Itinerary & timings</h3>
                  <span className="text-xs font-medium text-petrol-muted tabular-nums flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {durationLabel}
                  </span>
                </div>

                <div className="space-y-0.5">
                  {waypoints.map((wp, idx) => {
                    const isSelected = wp.index === selectedWaypointIdx;
                    const isLast = idx === waypoints.length - 1;
                    return (
                      <button
                        key={wp.index}
                        type="button"
                        onClick={() => setSelectedWaypointIdx(wp.index)}
                        className={`w-full text-left px-3 py-2 rounded-xl flex items-stretch gap-3 transition-colors ${
                          isSelected ? 'bg-white shadow-xs' : 'hover:bg-white/60'
                        }`}
                      >
                        <span className="text-xs font-bold text-petrol tabular-nums w-11 pt-0.5 shrink-0">
                          {wp.eta}
                        </span>
                        <div className="flex flex-col items-center shrink-0">
                          <span
                            className={`mt-1 w-2.5 h-2.5 rounded-full border-2 shrink-0 ${
                              wp.role === 'origin'
                                ? 'border-petrol bg-white'
                                : wp.role === 'destination'
                                  ? 'border-petrol bg-mobility'
                                  : isSelected
                                    ? 'border-mobility bg-mobility'
                                    : 'border-petrol-muted bg-white'
                            }`}
                          />
                          {!isLast && <span className="w-[2px] bg-petrol/40 flex-1 min-h-[18px] mt-0.5" />}
                        </div>
                        <div className="flex-1 min-w-0 pb-1">
                          <p className="text-xs font-bold text-petrol truncate">{wp.title}</p>
                          <p className="text-[11px] text-petrol-muted truncate">{wp.subtitle}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {ride.flexiblePickup && (
                  <p className="text-xs text-mobility font-semibold pt-1">
                    Flexible pickup & drop supported along this route.
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onProceedToBooking(ride)}
                  className="w-full min-h-[48px] px-6 py-3 rounded-full bg-mobility hover:bg-mobility-hover text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Select seats & continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full min-h-[42px] px-4 py-2 rounded-full border border-mist-border text-xs font-bold text-petrol hover:bg-mist transition-colors"
                >
                  Back to rides
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
