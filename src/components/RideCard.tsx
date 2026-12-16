import { motion } from 'motion/react';
import { ChevronRight, Star } from 'lucide-react';
import type { Ride } from '../types/ruvyqo.ts';
import { formatDuration, formatJourneyDate } from '../utils/formatters.ts';
import { AvatarImg } from './AvatarImg.tsx';

interface RideCardProps {
  ride: Ride;
  layout?: 'wide' | 'grid';
  onPreviewRoute: (ride: Ride) => void;
  onBookRide: (ride: Ride) => void;
  ctaLabel?: string;
}

export const rideCardVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.2,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
};

export function RideCard({
  ride,
  layout = 'wide',
  onPreviewRoute,
  onBookRide,
  ctaLabel = 'Select seats',
}: RideCardProps) {
  const durationLabel = formatDuration(ride.durationMinutes);
  const dateLabel = formatJourneyDate(ride.journeyDate);
  const stopsPreview =
    ride.intermediateStops.length > 0
      ? `via ${ride.intermediateStops.slice(0, layout === 'wide' ? 3 : 2).join(', ')}${
          ride.intermediateStops.length > (layout === 'wide' ? 3 : 2)
            ? ` +${ride.intermediateStops.length - (layout === 'wide' ? 3 : 2)}`
            : ''
        }`
      : `${ride.distanceKm} km direct`;

  const lowSeats = ride.availableSeats === 1;

  return (
    <motion.article
      variants={rideCardVariants}
      whileHover={{
        y: -2,
        transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] },
      }}
      whileTap={{ scale: 0.995 }}
      onClick={() => onPreviewRoute(ride)}
      className="group bg-white rounded-2xl border border-mist-border p-5 hover:border-[#13B8A6] hover:shadow-[0_10px_28px_-12px_rgba(16,29,53,0.18)] transition-[border-color,box-shadow] duration-150 cursor-pointer flex flex-col justify-between will-change-transform"
    >
      <div>
        {/* Quiet unboxed date & ride-type line */}
        <div className="flex items-center justify-between gap-3 text-xs text-petrol-muted mb-3">
          <span className="truncate">
            <span className="font-semibold text-petrol">{dateLabel}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{ride.rideType === 'intercity' ? 'Intercity' : 'Local city'}</span>
            {layout === 'wide' && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums">{ride.distanceKm} km</span>
              </>
            )}
          </span>
          {ride.privateBookingEnabled && (
            <span className="text-xs text-petrol-muted shrink-0 hidden sm:inline">Private option</span>
          )}
        </div>

        {/* Vertical Timeline Spine + Fare */}
        <div className="flex items-stretch justify-between gap-4">
          <div className="flex-1 min-w-0 grid grid-cols-[52px_18px_minmax(0,1fr)] gap-x-2.5">
            {/* Origin Row */}
            <span className="font-display font-bold text-[17px] leading-5 text-petrol tabular-nums">
              {ride.departureTime}
            </span>
            <div className="flex flex-col items-center">
              <span className="mt-[3px] w-3 h-3 rounded-full border-[2.5px] border-petrol bg-white shrink-0" />
              <span className="w-[2.5px] bg-petrol flex-1 min-h-[16px]" />
            </div>
            <div className="pb-2.5 min-w-0">
              <h3 className="font-display font-bold text-[16px] leading-5 text-petrol truncate">
                {ride.fromCity}
              </h3>
              <p className="text-xs text-petrol-muted truncate mt-0.5">{ride.pickupPoint}</p>
            </div>

            {/* Duration & Intermediate Stops Row */}
            <span className="text-[11px] font-medium text-petrol-muted tabular-nums py-0.5 leading-4">
              {durationLabel}
            </span>
            <div className="flex flex-col items-center">
              <span className="w-[2.5px] bg-petrol flex-1 min-h-[18px]" />
            </div>
            <p className="text-[11px] text-petrol-muted truncate pb-2.5 leading-4">{stopsPreview}</p>

            {/* Destination Row */}
            <span className="font-display font-bold text-[17px] leading-5 text-petrol tabular-nums">
              {ride.estimatedArrival}
            </span>
            <div className="flex flex-col items-center">
              <span className="w-[2.5px] bg-petrol h-[4px]" />
              <span className="w-3 h-3 rounded-full border-[2.5px] border-petrol bg-mobility shrink-0" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-[16px] leading-5 text-petrol truncate">
                {ride.toCity}
              </p>
              <p className="text-xs text-petrol-muted truncate mt-0.5">{ride.dropPoint}</p>
            </div>
          </div>

          {/* Right Fare & Seats Column */}
          <div className="text-right shrink-0 flex flex-col justify-between items-end pl-2">
            <div>
              <p className="font-display text-2xl sm:text-[1.65rem] font-extrabold text-petrol tabular-nums tracking-tight leading-none">
                ₹{ride.contributionPerSeat}
              </p>
              <p className="text-[11px] text-petrol-muted mt-1">per seat</p>
            </div>
            <p
              className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
                lowSeats ? 'text-amber-700' : 'text-mobility'
              }`}
            >
              {ride.availableSeats} {ride.availableSeats === 1 ? 'seat' : 'seats'} left
            </p>
          </div>
        </div>
      </div>

      {/* Driver & Vehicle Footer */}
      <div className="mt-4 pt-3.5 border-t border-mist-divider flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <AvatarImg
            src={ride.driverPhoto}
            name={ride.driverName}
            sizeClass="w-10 h-10"
            verified={Boolean(ride.driverVerified)}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold text-petrol truncate">{ride.driverName}</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-petrol tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                {(ride.driverRating ?? 4.8).toFixed(1)}
              </span>
            </div>
            <p className="text-xs text-petrol-muted truncate mt-0.5">
              {ride.vehicleLabel}
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              {ride.vehicleType}
              {layout === 'wide' && ride.flexiblePickup && (
                <>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>Flexible pickup</span>
                </>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onBookRide(ride);
          }}
          className="inline-flex items-center gap-0.5 text-xs sm:text-sm font-bold text-mobility hover:text-mobility-hover whitespace-nowrap shrink-0 py-1.5 pl-2 transition-colors"
        >
          <span>{ctaLabel}</span>
          <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.article>
  );
}
