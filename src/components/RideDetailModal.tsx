import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react';
import type { BookingType, PaymentMethod, Review, Ride, UserProfile } from '../types/ruvyqo.ts';
import { calculateFareBreakdown, listDriverReviews } from '../services/ruvyqoService.ts';
import { formatDuration, formatJourneyDate } from '../utils/formatters.ts';
import { AvatarImg } from './AvatarImg.tsx';
import { RouteMapSvg } from './RouteMapSvg.tsx';

interface RideDetailModalProps {
  ride: Ride;
  currentUser: UserProfile | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onConfirmBooking: (options: {
    bookingType: BookingType;
    seatsRequested: number;
    paymentMethod: PaymentMethod;
    passengerNotes: string;
  }) => Promise<void>;
}

export function RideDetailModal({
  ride,
  currentUser,
  onClose,
  onRequireAuth,
  onConfirmBooking,
}: RideDetailModalProps) {
  const [bookingType, setBookingType] = useState<BookingType>('shared');
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [passengerNotes, setPassengerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (ride.isPreviewOnly) return;
    let active = true;
    listDriverReviews(ride.driverId)
      .then((res) => {
        if (active) setReviews(res);
      })
      .catch(() => {
        // Ignore review fetch errors silently in detail drawer
      });
    return () => {
      active = false;
    };
  }, [ride.driverId, ride.isPreviewOnly]);

  const isOwnRide = currentUser?.uid === ride.driverId;
  const maxSeats = Math.max(1, ride.availableSeats);
  const fare = calculateFareBreakdown(ride, bookingType, seatsRequested);

  const handleSubmit = async () => {
    setErrorMsg('');
    if (!currentUser) {
      onRequireAuth();
      return;
    }
    if (isOwnRide) {
      setErrorMsg('You cannot book seats on your own published ride.');
      return;
    }
    if (ride.isPreviewOnly) {
      setErrorMsg('This is a sample preview route. Publish a live ride or check back once live trips are posted.');
      return;
    }
    setSubmitting(true);
    try {
      await onConfirmBooking({
        bookingType,
        seatsRequested: fare.seatsBooked,
        paymentMethod,
        passengerNotes,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-petrol-dark/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ride-detail-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-mist-border rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl"
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-mist-border px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-petrol-muted">
              {formatJourneyDate(ride.journeyDate)} · {ride.rideType === 'intercity' ? 'Intercity carpool' : 'Local city commute'}
            </p>
            <h2
              id="ride-detail-title"
              className="font-display text-xl font-extrabold text-petrol tracking-tight truncate"
            >
              {ride.fromCity} → {ride.toCity}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ride details"
            className="min-h-[40px] min-w-[40px] rounded-full border border-mist-border flex items-center justify-center text-petrol-muted hover:text-petrol hover:bg-mist transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Timeline, Map, Driver & Preferences */}
          <div className="lg:col-span-7 space-y-6">
            {/* BlaBlaCar Vertical Route Timeline */}
            <div className="grid grid-cols-[56px_20px_minmax(0,1fr)] gap-x-3">
              <span className="font-display font-bold text-lg text-petrol tabular-nums leading-5">
                {ride.departureTime}
              </span>
              <div className="flex flex-col items-center">
                <span className="mt-1 w-3 h-3 rounded-full border-[2.5px] border-petrol bg-white shrink-0" />
                <span className="w-[2.5px] bg-petrol flex-1 min-h-[24px]" />
              </div>
              <div className="pb-4 min-w-0">
                <p className="font-display font-bold text-base text-petrol">{ride.fromCity}</p>
                <p className="text-xs text-petrol-muted mt-0.5">{ride.pickupPoint}</p>
              </div>

              <span className="text-xs text-petrol-muted tabular-nums">
                {formatDuration(ride.durationMinutes)}
              </span>
              <div className="flex flex-col items-center">
                <span className="w-[2.5px] bg-petrol flex-1 min-h-[16px]" />
              </div>
              <p className="text-xs text-petrol-muted pb-4">
                {ride.distanceKm} km
                {ride.intermediateStops.length > 0 ? ` · via ${ride.intermediateStops.join(', ')}` : ' · Direct route'}
              </p>

              <span className="font-display font-bold text-lg text-petrol tabular-nums leading-5">
                {ride.estimatedArrival}
              </span>
              <div className="flex flex-col items-center">
                <span className="w-[2.5px] bg-petrol h-1" />
                <span className="w-3 h-3 rounded-full border-[2.5px] border-petrol bg-mobility shrink-0" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-base text-petrol">{ride.toCity}</p>
                <p className="text-xs text-petrol-muted mt-0.5">{ride.dropPoint}</p>
              </div>
            </div>

            <RouteMapSvg
              fromCity={ride.fromCity}
              toCity={ride.toCity}
              intermediateStops={ride.intermediateStops}
              distanceKm={ride.distanceKm}
              durationMinutes={ride.durationMinutes}
            />

            {/* Driver & Vehicle */}
            <div className="border-t border-mist-border pt-5 flex items-start gap-4">
              <AvatarImg
                src={ride.driverPhoto}
                name={ride.driverName}
                sizeClass="w-12 h-12"
                verified={Boolean(ride.driverVerified)}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-base font-bold text-petrol">{ride.driverName}</h3>
                  {ride.driverVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-mobility">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified driver
                    </span>
                  )}
                </div>
                <p className="text-xs text-petrol-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span className="font-semibold text-petrol tabular-nums">
                    {(ride.driverRating ?? 4.8).toFixed(1)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {ride.vehicleLabel} ({ride.vehicleColor}, {ride.vehicleType})
                  </span>
                </p>
                {ride.instructions && (
                  <p className="text-sm text-petrol-muted mt-2.5 leading-relaxed">{ride.instructions}</p>
                )}
              </div>
            </div>

            {/* Ride Rules & Preferences */}
            <div className="border-t border-mist-border pt-5 space-y-3 text-xs">
              <p className="font-display font-bold text-petrol text-sm">Good to know</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-petrol-muted">
                <div>
                  <span>Luggage:</span>{' '}
                  <span className="text-petrol font-semibold">{ride.luggagePolicy || '1 medium bag'}</span>
                </div>
                <div>
                  <span>Music:</span>{' '}
                  <span className="text-petrol font-semibold">{ride.musicPolicy || 'Soft music'}</span>
                </div>
                <div>
                  <span>Smoking:</span>{' '}
                  <span className="text-petrol font-semibold">{ride.smokingPolicy || 'Non-smoking'}</span>
                </div>
                <div>
                  <span>Pickup:</span>{' '}
                  <span className="text-petrol font-semibold">
                    {ride.flexiblePickup ? 'Flexible along route' : 'Fixed point only'}
                  </span>
                </div>
              </div>
            </div>

            {/* Verified Passenger Reviews */}
            {reviews.length > 0 && (
              <div className="border-t border-mist-border pt-5 space-y-3">
                <p className="font-display font-bold text-petrol text-sm">Recent reviews</p>
                <div className="divide-y divide-mist-divider">
                  {reviews.slice(0, 3).map((rev) => (
                    <div key={rev.id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between text-petrol font-semibold">
                        <span>{rev.reviewerName}</span>
                        <span className="tabular-nums">{rev.rating}/5</span>
                      </div>
                      {rev.comment && <p className="text-petrol-muted mt-1">{rev.comment}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Seat / Private Booking & Payment Breakdown */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl p-5 bg-mist space-y-5">
              <div>
                <p className="text-xs font-semibold text-petrol-muted mb-2">Booking option</p>
                <div className="grid grid-cols-2 gap-1 p-1 bg-white border border-mist-border rounded-full">
                  <button
                    type="button"
                    onClick={() => setBookingType('shared')}
                    className={`py-2 px-3 text-xs font-bold rounded-full transition-colors whitespace-nowrap ${
                      bookingType === 'shared'
                        ? 'bg-petrol text-white'
                        : 'text-petrol-muted hover:text-petrol'
                    }`}
                  >
                    Shared seats
                  </button>
                  <button
                    type="button"
                    disabled={!ride.privateBookingEnabled}
                    onClick={() => setBookingType('private')}
                    className={`py-2 px-3 text-xs font-bold rounded-full transition-colors whitespace-nowrap ${
                      bookingType === 'private'
                        ? 'bg-petrol text-white'
                        : 'text-petrol-muted hover:text-petrol disabled:opacity-40 disabled:cursor-not-allowed'
                    }`}
                  >
                    Private car
                  </button>
                </div>
                {!ride.privateBookingEnabled && (
                  <p className="text-[11px] text-petrol-muted mt-1.5">
                    Shared seat booking only on this trip.
                  </p>
                )}
              </div>

              {bookingType === 'shared' ? (
                <div>
                  <label className="block text-xs font-semibold text-petrol mb-2">
                    Seats needed ({ride.availableSeats} available)
                  </label>
                  <div className="flex items-center gap-2">
                    {Array.from({ length: maxSeats }, (_, idx) => idx + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSeatsRequested(n)}
                        className={`flex-1 min-h-[42px] rounded-full text-sm font-bold tabular-nums border transition-colors ${
                          seatsRequested === n
                            ? 'bg-mobility text-white border-mobility'
                            : 'bg-white text-petrol border-mist-border hover:border-mobility'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-white text-xs text-petrol flex items-start gap-2.5">
                  <Users className="w-4 h-4 text-mobility shrink-0 mt-0.5" />
                  <span>
                    Reserves all <strong className="tabular-nums">{ride.availableSeats}</strong> remaining seats
                    exclusively for your group.
                  </span>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-petrol mb-2">Payment method</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['UPI', 'Card', 'NetBanking', 'PayAtRide'] as PaymentMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border text-left flex items-center gap-2 transition-colors ${
                        paymentMethod === method
                          ? 'bg-white border-mobility text-petrol ring-1 ring-mobility'
                          : 'bg-white border-mist-border text-petrol-muted hover:text-petrol'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5 text-mobility shrink-0" />
                      <span>{method === 'PayAtRide' ? 'Pay at ride' : method}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="booking-notes" className="block text-xs font-semibold text-petrol mb-1.5">
                  Note for driver (optional)
                </label>
                <input
                  id="booking-notes"
                  type="text"
                  maxLength={250}
                  value={passengerNotes}
                  onChange={(e) => setPassengerNotes(e.target.value)}
                  placeholder="e.g., Waiting near main gate with 1 backpack"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border bg-white text-sm text-petrol placeholder:text-petrol-muted/75 focus:outline-none focus:border-mobility"
                />
              </div>

              {/* Price Breakdown */}
              <div className="border-t border-mist-border pt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between text-petrol-muted">
                  <span>
                    Seat share ({fare.seatsBooked} {fare.seatsBooked === 1 ? 'seat' : 'seats'})
                  </span>
                  <span className="font-semibold text-petrol tabular-nums">₹{fare.contributionAmount}</span>
                </div>
                <div className="flex items-center justify-between text-petrol-muted">
                  <span>Platform fee (5%)</span>
                  <span className="font-semibold text-petrol tabular-nums">₹{fare.platformFee}</span>
                </div>
                <div className="flex items-center justify-between text-petrol-muted">
                  <span>GST on fee (18%)</span>
                  <span className="font-semibold text-petrol tabular-nums">₹{fare.gstAmount}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-bold text-petrol pt-2.5 border-t border-mist-border">
                  <span>Total</span>
                  <span className="font-display text-xl font-extrabold tabular-nums">₹{fare.totalAmount}</span>
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{errorMsg}</p>
              )}

              <button
                type="button"
                disabled={submitting || ride.availableSeats < 1}
                onClick={handleSubmit}
                className="w-full min-h-[48px] px-6 py-3 rounded-full bg-mobility hover:bg-mobility-hover disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting
                  ? 'Sending request...'
                  : currentUser
                    ? 'Request to book'
                    : 'Sign in to book'}
              </button>

              <p className="text-[11px] text-petrol-muted leading-relaxed">
                Your seats are confirmed once the driver accepts. Free cancellation before departure.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
