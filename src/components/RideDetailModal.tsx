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
      setErrorMsg('This is a preview route. Sign in as admin to load live rides or publish a live ride from Driver Mode.');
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
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ride-detail-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              {ride.rideType === 'intercity' ? 'Intercity Carpool' : 'Local City Commute'} · {ride.journeyDate}
            </p>
            <h2 id="ride-detail-title" className="text-xl font-bold text-slate-900 tracking-tight">
              {ride.fromCity} to {ride.toCity}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ride details"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Route, Driver & Vehicle Info */}
          <div className="lg:col-span-7 space-y-6">
            <RouteMapSvg
              fromCity={ride.fromCity}
              toCity={ride.toCity}
              intermediateStops={ride.intermediateStops}
              distanceKm={ride.distanceKm}
              durationMinutes={ride.durationMinutes}
              pickupPoint={ride.pickupPoint}
              dropPoint={ride.dropPoint}
            />

            {/* Timing & Seats Summary */}
            <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Departure</p>
                <p className="text-lg font-semibold font-mono-tabular text-slate-900">{ride.departureTime}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Est. Arrival</p>
                <p className="text-lg font-semibold font-mono-tabular text-slate-900">{ride.estimatedArrival}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Seats Left</p>
                <p className="text-lg font-semibold font-mono-tabular text-[#0D9488]">
                  {ride.availableSeats} / {ride.totalSeats}
                </p>
              </div>
            </div>

            {/* Driver & Vehicle */}
            <div className="flex items-start gap-4">
              <AvatarImg src={ride.driverPhoto} name={ride.driverName} sizeClass="w-12 h-12" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-semibold text-slate-900">{ride.driverName}</h3>
                  {ride.driverVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified Driver
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span className="font-mono-tabular font-medium text-slate-800">
                    {(ride.driverRating ?? 4.8).toFixed(1)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {ride.vehicleLabel} ({ride.vehicleColor}, {ride.vehicleType})
                  </span>
                </p>
                {ride.instructions && (
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{ride.instructions}</p>
                )}
              </div>
            </div>

            {/* Ride Rules & Preferences */}
            <div className="border-t border-slate-200 pt-4 space-y-2 text-xs text-slate-600">
              <p className="font-semibold text-slate-900 text-sm">Ride Preferences & Conditions</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div>
                  <span className="text-slate-500">Luggage:</span>{' '}
                  <span className="text-slate-800 font-medium">{ride.luggagePolicy || '1 medium bag'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Music:</span>{' '}
                  <span className="text-slate-800 font-medium">{ride.musicPolicy || 'Soft music'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Smoking:</span>{' '}
                  <span className="text-slate-800 font-medium">{ride.smokingPolicy || 'Non-smoking'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Pickup Flexibility:</span>{' '}
                  <span className="text-slate-800 font-medium">
                    {ride.flexiblePickup ? 'Flexible along route' : 'Fixed point only'}
                  </span>
                </div>
              </div>
            </div>

            {/* Verified Passenger Reviews */}
            {reviews.length > 0 && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <p className="font-semibold text-slate-900 text-sm">Recent Reviews</p>
                <div className="space-y-2.5">
                  {reviews.slice(0, 3).map((rev) => (
                    <div key={rev.id} className="text-xs border-b border-slate-100 pb-2">
                      <div className="flex items-center justify-between text-slate-800 font-medium">
                        <span>{rev.reviewerName}</span>
                        <span className="font-mono-tabular">{rev.rating}/5</span>
                      </div>
                      {rev.comment && <p className="text-slate-600 mt-0.5">{rev.comment}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Seat / Private Booking & Payment Breakdown */}
          <div className="lg:col-span-5">
            <div className="border border-slate-200 rounded-2xl p-5 bg-[#F8FAFC] space-y-5">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">Booking Option</p>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setBookingType('shared')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      bookingType === 'shared'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Shared Seats
                  </button>
                  <button
                    type="button"
                    disabled={!ride.privateBookingEnabled}
                    onClick={() => setBookingType('private')}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      bookingType === 'private'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed'
                    }`}
                  >
                    Private Vehicle
                  </button>
                </div>
                {!ride.privateBookingEnabled && (
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Driver offers shared seat booking only on this trip.
                  </p>
                )}
              </div>

              {bookingType === 'shared' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-2">
                    Number of Seats (Individual or Group)
                  </label>
                  <div className="flex items-center gap-2">
                    {Array.from({ length: maxSeats }, (_, idx) => idx + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSeatsRequested(n)}
                        className={`flex-1 min-h-[42px] rounded-xl text-sm font-semibold font-mono-tabular border transition-colors ${
                          seatsRequested === n
                            ? 'bg-[#0D9488] text-white border-[#0D9488]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-[#0D9488] shrink-0" />
                  <span>
                    Reserves all <strong className="font-mono-tabular">{ride.availableSeats}</strong> remaining seats
                    exclusively for your group. No unrelated co-passengers will be added.
                  </span>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['UPI', 'Card', 'NetBanking', 'PayAtRide'] as PaymentMethod[]).map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 px-3 rounded-xl text-xs font-medium border text-left flex items-center gap-2 transition-colors ${
                        paymentMethod === method
                          ? 'bg-white border-[#0D9488] text-slate-900 ring-1 ring-[#0D9488]'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{method === 'PayAtRide' ? 'Pay at Ride' : method}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="booking-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Pickup Note for Driver (Optional)
                </label>
                <input
                  id="booking-notes"
                  type="text"
                  maxLength={250}
                  value={passengerNotes}
                  onChange={(e) => setPassengerNotes(e.target.value)}
                  placeholder="e.g., Waiting near main gate with 1 backpack"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0D9488]"
                />
              </div>

              {/* Price Breakdown */}
              <div className="border-t border-slate-200 pt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>
                    Driver Contribution ({fare.seatsBooked} {fare.seatsBooked === 1 ? 'seat' : 'seats'})
                  </span>
                  <span className="font-mono-tabular text-slate-900">₹{fare.contributionAmount}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>RUVYQO Platform Fee (5%)</span>
                  <span className="font-mono-tabular text-slate-900">₹{fare.platformFee}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>GST on Platform Fee (18%)</span>
                  <span className="font-mono-tabular text-slate-900">₹{fare.gstAmount}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total Payable</span>
                  <span className="font-mono-tabular text-base">₹{fare.totalAmount}</span>
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">{errorMsg}</p>
              )}

              <button
                type="button"
                disabled={submitting || ride.availableSeats < 1}
                onClick={handleSubmit}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting
                  ? 'Submitting Request...'
                  : currentUser
                    ? 'Submit Booking Request'
                    : 'Sign In to Request Seats'}
              </button>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Seats are confirmed once the driver approves your request. Free cancellation before departure; cancelled
                bookings release seats immediately.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
