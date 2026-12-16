import { useState } from 'react';
import { Calendar, MessageSquare, Receipt, ShieldAlert, Star, XCircle } from 'lucide-react';
import type { Booking, UserProfile } from '../types/ruvyqo.ts';
import { cancelBookingByPassenger } from '../services/ruvyqoService.ts';
import { formatJourneyDate } from '../utils/formatters.ts';

interface BookingsViewProps {
  currentUser: UserProfile | null;
  bookings: Booking[];
  onRequireAuth: () => void;
  onRefresh: () => Promise<void>;
  onOpenBookingModal: (booking: Booking, tab: 'chat' | 'receipt' | 'rate' | 'report') => void;
  onBrowseRides: () => void;
}

type BookingTab = 'upcoming' | 'pending' | 'confirmed' | 'completed' | 'cancelled';

export function BookingsView({
  currentUser,
  bookings,
  onRequireAuth,
  onRefresh,
  onOpenBookingModal,
  onBrowseRides,
}: BookingsViewProps) {
  const [tab, setTab] = useState<BookingTab>('upcoming');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState('');

  if (!currentUser) {
    return (
      <div className="bg-white border border-mist-border rounded-2xl p-10 text-center space-y-4 max-w-2xl mx-auto">
        <Calendar className="w-10 h-10 text-mobility mx-auto" />
        <h1 className="font-display text-2xl font-extrabold text-petrol">Your ride bookings</h1>
        <p className="text-sm text-petrol-muted">
          Sign in to track pending requests, view confirmed seats, chat with drivers, and check digital receipts.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-6 py-3 rounded-full bg-mobility text-white text-sm font-bold hover:bg-mobility-hover transition-colors"
        >
          Sign in to view bookings
        </button>
      </div>
    );
  }

  const filtered = bookings.filter((b) => {
    if (tab === 'upcoming') return b.status === 'pending' || b.status === 'confirmed';
    if (tab === 'cancelled') return b.status === 'cancelled' || b.status === 'rejected';
    return b.status === tab;
  });

  const handleCancel = async (bookingId: string) => {
    setErrMsg('');
    setBusyId(bookingId);
    try {
      await cancelBookingByPassenger(bookingId);
      await onRefresh();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-mist-border rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-petrol tracking-tight">Your rides</h1>
          <p className="text-sm text-petrol-muted mt-0.5">
            Track seat reservations, message drivers, and access digital receipts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-mist border border-mist-border rounded-full overflow-x-auto max-w-full">
          {(['upcoming', 'pending', 'confirmed', 'completed', 'cancelled'] as BookingTab[]).map((tKey) => (
            <button
              key={tKey}
              type="button"
              onClick={() => setTab(tKey)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-full capitalize whitespace-nowrap transition-colors ${
                tab === tKey ? 'bg-petrol text-white' : 'text-petrol-muted hover:text-petrol'
              }`}
            >
              {tKey}
            </button>
          ))}
        </div>
      </div>

      {errMsg && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">{errMsg}</div>}

      {filtered.length === 0 ? (
        <div className="bg-white border border-mist-border rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-base font-bold text-petrol">No {tab} bookings</p>
          <p className="text-sm text-petrol-muted">
            Search planned intercity or local rides across Maharashtra to book seats.
          </p>
          <button
            type="button"
            onClick={onBrowseRides}
            className="px-6 py-2.5 rounded-full bg-mobility text-white text-xs font-bold hover:bg-mobility-hover transition-colors"
          >
            Find a ride
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <article key={b.id} className="bg-white border border-mist-border rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-petrol-muted tabular-nums">
                    <span className="font-semibold text-petrol">{formatJourneyDate(b.journeyDate)}</span> ·{' '}
                    {b.departureTime} · {b.bookingRef} ·{' '}
                    <span
                      className={`capitalize font-bold ${
                        b.status === 'confirmed' || b.status === 'completed'
                          ? 'text-mobility'
                          : b.status === 'pending'
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      {b.status}
                    </span>
                  </p>
                  <h2 className="font-display text-lg font-extrabold text-petrol mt-1">
                    {b.fromCity} → {b.toCity}
                  </h2>
                  <p className="text-xs text-petrol-muted mt-0.5">
                    {b.pickupPoint} → {b.dropPoint}
                  </p>
                  <p className="text-xs text-petrol-muted mt-1.5">
                    Driver: <span className="font-semibold text-petrol">{b.driverName}</span> · {b.seatsBooked}{' '}
                    {b.bookingType} {b.seatsBooked === 1 ? 'seat' : 'seats'} · Payment:{' '}
                    <span className="capitalize font-semibold text-petrol">
                      {b.paymentStatus} ({b.paymentMethod === 'PayAtRide' ? 'Pay at ride' : b.paymentMethod})
                    </span>
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-display text-2xl font-extrabold text-petrol tabular-nums">₹{b.totalAmount}</p>
                  <p className="text-[11px] text-petrol-muted">incl. fee & GST</p>
                </div>
              </div>

              <div className="pt-3.5 border-t border-mist-divider flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(b, 'chat')}
                    className="px-4 py-2 rounded-full border border-mist-border text-xs font-bold text-petrol hover:bg-mist flex items-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-mobility" />
                    Message driver
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(b, 'receipt')}
                    className="px-4 py-2 rounded-full border border-mist-border text-xs font-bold text-petrol hover:bg-mist flex items-center gap-1.5 transition-colors"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Receipt
                  </button>
                  {b.status === 'completed' && !b.ratingSubmitted && (
                    <button
                      type="button"
                      onClick={() => onOpenBookingModal(b, 'rate')}
                      className="px-4 py-2 rounded-full bg-mobility text-white text-xs font-bold hover:bg-mobility-hover flex items-center gap-1.5 transition-colors"
                    >
                      <Star className="w-3.5 h-3.5" />
                      Rate driver
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(b, 'report')}
                    className="px-4 py-2 rounded-full border border-mist-border text-xs font-semibold text-petrol-muted hover:text-petrol hover:bg-mist flex items-center gap-1.5 transition-colors"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Report
                  </button>
                </div>

                {(b.status === 'pending' || b.status === 'confirmed') && (
                  <button
                    type="button"
                    disabled={busyId === b.id}
                    onClick={() => handleCancel(b.id)}
                    className="px-4 py-2 rounded-full border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50 flex items-center gap-1.5 transition-colors"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    {busyId === b.id ? 'Cancelling...' : 'Cancel booking'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
