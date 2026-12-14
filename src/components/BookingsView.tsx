import { useState } from 'react';
import { Calendar, MessageSquare, Receipt, ShieldAlert, Star, XCircle } from 'lucide-react';
import type { Booking, UserProfile } from '../types/ruvyqo.ts';
import { cancelBookingByPassenger } from '../services/ruvyqoService.ts';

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
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4 max-w-2xl mx-auto">
        <Calendar className="w-10 h-10 text-[#0D9488] mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900">Your Ride Bookings</h1>
        <p className="text-sm text-slate-600">
          Sign in to track pending requests, view confirmed seats, chat with drivers, and download digital receipts.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-6 py-3 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
        >
          Sign In to View Bookings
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
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">My Bookings</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track seat reservations, communicate with drivers, and review digital receipts.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto max-w-full">
          {(['upcoming', 'pending', 'confirmed', 'completed', 'cancelled'] as BookingTab[]).map((tKey) => (
            <button
              key={tKey}
              type="button"
              onClick={() => setTab(tKey)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg capitalize whitespace-nowrap transition-colors ${
                tab === tKey ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tKey}
            </button>
          ))}
        </div>
      </div>

      {errMsg && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">{errMsg}</div>}

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">No {tab} bookings</p>
          <p className="text-sm text-slate-600">Search planned intercity or local rides across Maharashtra to book seats.</p>
          <button
            type="button"
            onClick={onBrowseRides}
            className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
          >
            Search Available Rides
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <article key={b.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    {b.bookingRef} · {b.journeyDate} · {b.departureTime} ·{' '}
                    <span className="capitalize font-sans font-semibold text-slate-900">{b.status}</span>
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {b.fromCity} → {b.toCity}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    {b.pickupPoint} to {b.dropPoint}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Driver: <span className="font-medium text-slate-900">{b.driverName}</span> ·{' '}
                    {b.seatsBooked} {b.bookingType} {b.seatsBooked === 1 ? 'seat' : 'seats'} · Payment:{' '}
                    <span className="capitalize font-medium text-slate-900">
                      {b.paymentStatus} ({b.paymentMethod})
                    </span>
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xl font-extrabold font-mono-tabular text-slate-900">₹{b.totalAmount}</p>
                  <p className="text-[11px] text-slate-500">incl. fee & GST</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(b, 'chat')}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Chat with Driver
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(b, 'receipt')}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Receipt & Payment
                  </button>
                  {b.status === 'completed' && !b.ratingSubmitted && (
                    <button
                      type="button"
                      onClick={() => onOpenBookingModal(b, 'rate')}
                      className="px-3.5 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] flex items-center gap-1.5"
                    >
                      <Star className="w-3.5 h-3.5" />
                      Rate Driver
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenBookingModal(b, 'report')}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 flex items-center gap-1.5"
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
                    className="px-3.5 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 flex items-center gap-1.5"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    {busyId === b.id ? 'Cancelling...' : 'Cancel Booking'}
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
